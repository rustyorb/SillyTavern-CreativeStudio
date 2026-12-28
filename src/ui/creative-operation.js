import {html,useState,useRef,useEffect} from './kit.js';
import {action,identify} from './creative-controls.js';
import {useAiTask,AiStatus} from './ai.js';
import {check} from '../core/creative.js';

// Include the identity checks either side of the writing gateway in cancellation.
export function useCreativeOperation({store,env}) {
    const ai=useAiTask(store), active=useRef(null), live=useRef(true);
    const [busy,working]=useState(false),[error,fail]=useState('');
    useEffect(()=>()=>{live.current=false;active.current=null;},[]);
    function cancel(){active.current=null;ai.cancel();working(false);fail('Cancelled. Your previous decisions are unchanged.');}
    async function run(fn,online=true){
        if(active.current)return;
        const token=active.current={}, revision=env.generation();
        const valid=()=>live.current&&active.current===token;
        const guard=()=>check(valid()&&env.generation()===revision,'Project or choices changed. Review and retry.');
        working(true);fail('');ai.clearError();
        try{
            const owner=online?await identify():null;
            guard();check(!online||owner,'Account unavailable. Retry when connected.');
            if (online) {
                check(env.creativeOwner,'Account unavailable when Studio started. Reload before continuing.');
                check(owner===env.creativeOwner,'Account changed. Reload Studio before continuing.');
            }
            async function send(id,args){
                guard();
                const result=await ai.run(id,args);
                guard();
                if(!result)return null;
                check(await identify()===owner,'Account changed. Reopen Studio.');guard();
                return result.value;
            }
            await fn(send,guard);
        }catch(e){if(valid())fail(e.message);}
        finally{if(valid()){active.current=null;working(false);}}
    }
    function reveal(message,field){
        fail(message);
        requestAnimationFrame(()=>{
            const el=document.querySelector(field);
            el?.scrollIntoView({block:'center'});el?.focus();
        });
    }
    const status=html`<${AiStatus} ai=${{...ai,cancel}}/>
        ${busy&&!ai.busy&&html`<div role="status">Checking account… ${action('Cancel',cancel)}</div>`}
        ${error&&html`<p role="alert">${error}</p>`}`;
    return {busy,run,reveal,status};
}
