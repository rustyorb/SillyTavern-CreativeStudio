// Full Studio shell, synthetic writing and isolated services only. Resize between calls to measure().
import {save,pin} from '../../src/core/creative.js';
import {adaptation} from '../../src/core/adaptation.js';
import {sourceRevision,extractRows,passages} from '../../src/core/extraction.js';

export async function creativeShell({store,kit,click,check,$,button,tick}) {
    const long='Tea'.repeat(150);
    const facts=['Voice','Personality'].map((category,i)=>({version:1,id:'p_'+i,revision:1,category,name:'Notes'+('a'.repeat(110)),text:long+i}));
    const root={version:1,id:'p_keeper',type:'Character',name:'Keeper'+('x'.repeat(100)),revision:1,refs:facts.map(pin)};
    store.update(p=>{
        const source={...kit,card:{...kit.card,data:{...kit.card.data,description:long}}};
        const q={...p,characters:[source,...p.characters.slice(1)],creative:[...facts,root].reduce(save,p.creative)};
        const plan=adaptation(q,root.id,'Setting','Reviewed');
        plan.target='Temple';
        plan.rows=plan.rows.map((r,i)=>({...r,action:'Adapt',reason:'Change setting',conflict:i?'Choose one setting':'',text:'Temple '+long}));
        const claims=facts.map(({category,text},i)=>({category,text,origin:'Explicit',key:'description',quote:long,destination:i?'Unassigned':'Identity'}));
        return {...q,creativeReviews:[plan,{kind:'extraction',owner:source.id,projectId:p.id,revision:sourceRevision(source),name:'Kit',rows:extractRows({claims},{source:passages(source.card)})}]};
    });
    await tick();
    const measure=()=>{
        const modal=$('.cs-modal'), main=modal??$('.cs-main'), editor=main.querySelector('.cs-creative');
        check(editor&&main.clientHeight>=innerHeight/2,'short editor: '+main.clientHeight);
        check(document.documentElement.scrollWidth<=innerWidth && main.scrollWidth<=main.clientWidth+1,`overflow ${main.scrollWidth}/${main.clientWidth}`);
        const areas=[...document.querySelectorAll('.cs-areas > button')];
        check(areas.length===5&&new Set(areas.map(x=>Math.round(x.getBoundingClientRect().top))).size===1,'one workshop row');
        check(main.textContent.includes('This project'),'scope');
        const grid=editor.querySelector('article .cs-creative-grid');
        if(editor.querySelector('[data-conflict]')){
            check([...grid.querySelectorAll('strong')].map(x=>x.textContent).join('/')==='Before/After','comparison order');
            check(editor.querySelector('[aria-label="Result 1"]').value==='Edited','lost decisions');
        }
        return main.clientHeight;
    };
    const reach=async name=>{
        const el=button(name,$('.cs-modal')?'.cs-modal .cs-creative button':'.cs-main .cs-creative button');
        el.scrollIntoView({block:'center'});await tick();
        const r=el.getBoundingClientRect();
        check(r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)),name+' unreachable');
    };
    window.fixture.measure=measure;
    const withMenu=async()=>{
        measure();
        await click($('.cs-areas .cs-flyout > button'));measure();
        const menu=$('.cs-advanced-nav').getBoundingClientRect();
        check(menu.left>=0&&menu.right<=innerWidth&&menu.bottom<=innerHeight+1,'tools clipped');
        document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await tick();
    };
    await click('Advanced tools');await click('Creative Library');await withMenu();
    await click($('[data-definition^="p_keeper:"]'));measure();
    await click('Generate card');await click($('.cs-modal details summary'));measure();await reach('Generate card');await reach('Cancel');await click('Cancel');
    await click('Review adaptation');
    const edit=$('[aria-label="Result 1"]');edit.value='Edited';edit.dispatchEvent(new Event('input',{bubbles:true}));await tick();
    await withMenu();
    for(const selector of ['.cs-library-toggle','.cs-inspector-toggle']){
        const toggle=$(selector);
        if(toggle.getAttribute('aria-expanded')==='true')await click(toggle);
        await click(toggle);check(toggle.getAttribute('aria-expanded')==='true','panel open');await click(toggle);measure();
    }
    const escape=async()=>{
        document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await tick();
    };
    if(innerWidth<=800){
        await click($('.cs-library-toggle'));
        const add=$('.cs-tree .cs-flyout > button');
        await click(add);await escape();
        check(document.activeElement===add&&!$('.cs-addmenu-menu')&&$('.cs-library-open'),'close only menu');
        await escape();
        check(document.activeElement===$('.cs-library-toggle')&&!$('.cs-library-open'),'drawer focus');
    }
    await reach('Confirm decision 2');await reach('Save adaptation');await reach('Discard');
    await click('Save adaptation');check(document.activeElement.matches('[data-conflict]'),'conflict focus');
    await click('Characters');await click($('.cs-character-tile'));await click('Character tools');await click('Review extraction');
    await withMenu();await reach('Save composition');await reach('Discard');
    await click('Save composition');check(document.activeElement.getAttribute('aria-label')==='Destination 2','destination focus');
    await click($('.cs-areas .cs-flyout > button'));await click('Creative Library');
    await click($('[data-definition^="p_keeper:"]'));await click('Review adaptation');measure();
    const prior=store.get().creativeReviews;
    await click('Restart adaptation');
    const target=$('[aria-label="Target"]');target.value='Market';target.dispatchEvent(new Event('input',{bubbles:true}));await tick();
    window.fixture.answer=()=>({decisions:[]});await click('Analyze adaptation');
    check($('.cs-ai-status .cs-err-text')&&store.get().creativeReviews===prior,'failed analysis replaced review');
    let finish;
    window.fixture.answer=()=>new Promise(resolve=>{finish=resolve;});await click('Analyze adaptation');
    check(finish&&$('.cs-ai-status[role=status]')&&$('.cs-creative-body').disabled,'missing progress');
    await click(button('Cancel','.cs-ai-status button'));finish({decisions:[]});await tick();
    check($('.cs-creative').textContent.includes('Cancelled')&&store.get().creativeReviews===prior,'cancelled analysis');
    await click('Resume review');measure();
    check(!window.fixture.unexpected.length&&!window.fixture.closed,'unexpected host request or dismissal');
}
