// Real Studio controls; only synthetic accounts and scripted writing responses.
import {pin,save} from '../../src/core/creative.js';
import {adaptation} from '../../src/core/adaptation.js';

export async function boundaries({f,store,kit,click,check,$,button,tick}, scenario) {
    const voice={version:1,id:'p_voice',category:'Voice',revision:1,name:'Song',text:'Kind'};
    const base={version:1,id:'p_base',type:'Character',revision:1,name:'Kit',refs:[pin(voice)]};
    const field=name=>$(`[aria-label="${name}"]`);
    async function change(name,value) {
        const el=field(name); check(el,'Missing '+name);
        el.value=value; el.dispatchEvent(new Event('input',{bubbles:true})); await tick();
    }
    let handle='fixture';
    const fetch=window.fetch;
    window.fetch=url=>url==='/api/users/me'?Promise.resolve(handle?Response.json({handle}):new Response(null,{status:503})):fetch(url);
    store.update(p=>({...p,creative:[voice,base,{...voice,revision:2,text:'New'}].reduce(save,p.creative)}));
    await tick();
    if (scenario==='mixed') {
        store.update(p=>({...p,characters:p.characters.map(c=>c.id!==kit.id?c:{...c,card:{...c.card,data:{...c.card.data,
            personality:'Proud cook',mes_example:'Blushes',scenario:'At the docks'}}})}));
        await tick();await click('Characters');await click($('.cs-character-tile'));await click('Character tools');await click('Decompose character…');
        const claims=['personality','mes_example','scenario'].map((key,i)=>({key,origin:i===1?'Demonstrated':'Explicit',
            category:i===2?'Situation':'Personality',destination:i===2?'Source edition':'Identity',quote:['Proud cook','Blushes','At the docks'][i],text:['Proud','Shy','Docks'][i]}));
        f.answer=()=>({claims});await click('Extract components');await click('Merge claim 2');
        await change('Claim 1','Shy when praised');await click('Split claim 1');await change('Claim 2','Author edit');
        const before=store.get().creativeReviews[0];
        check(before.rows[1].authored&&before.rows[1].evidence.length===2,'Lost mixed evidence');
        f.answer=()=>({claims:[{...claims[1],text:'Flustered'}]});await click('Re-extract passages for claim 1');
        const sent=JSON.parse(f.calls.at(-1).prompt[1].content).source;
        check(sent.map(x=>x.text).join('|')==='Proud cook|Blushes'&&store.get().creativeReviews[0]===before,'Wrong passages or early replacement');
        await click('Accept replacement');
        const rows=store.get().creativeReviews[0].rows;
        check(rows[0].text==='Flustered'&&rows[1].text==='Author edit'&&rows[2].destination==='Source edition','Replaced unrelated edits');
        await click('Save composition');
        check(!store.get().creativeReviews.length&&Object.values(store.get().creativeEvidence).some(x=>x.authored&&x.evidence.length===2),'Lost private approval evidence');
        return;
    }
    if (scenario==='extract'||scenario==='restart') {
        await click('Characters');await click($('.cs-character-tile'));await click('Character tools');await click('Decompose character…');
        f.answer=()=>({claims:[{key:'name',quote:kit.card.data.name,category:'Identity',origin:'Explicit',destination:'Identity',text:'Kit'}]});
        await click('Extract components');
        check(button('Save composition'),'Missing extraction review');
        if (scenario==='restart') {
            await click('Re-extract passages');check(button('Accept replacement'),'Missing replacement');
            await click('Restart extraction');await click('Replace review with new extraction');
            check(!button('Accept replacement')&&!button('Save composition').disabled,'Old replacement blocked a fresh review');
        } else {
            handle='other';await click('Save composition');
            check(store.get().creativeReviews.length===1&&$('.cs-creative [role=alert]')?.textContent.includes('Account'),'Cross-account extraction approval');
        }
        return;
    }
    if (scenario==='counts') {
        store.update(p=>({...p,creativeReviews:[adaptation(p,base.id,'Setting','Manual')],
            proposals:[{id:'p',title:'Unassigned concept',target:{type:'characters',id:null},status:'pending',after:{}}]}));
        await tick();await click('Characters');await click($('.cs-character-tile'));
        check(!$('.cs-insp-body').textContent.includes('Unassigned concept'),'Unowned proposal attached to selection');
        check($('.cs-inspector-toggle').textContent.includes('2'),'Missing mobile review count');
        await click('Studio tools');await click('Find');
        check(document.body.textContent.includes('2 pending'),'Missing palette review count');
        return;
    }
    await click('Advanced tools');await click('Creative Library');
    if (scenario==='navigate') {
        await change('Search library','absent');check(!$('.cs-def'),'Search ignored');await click('Clear filters');
        await change('Search library','Kit');await click($('[data-definition^="p_base:"]'));
        await click($('[data-definition^="p_voice:1:"]'));await click('Back');
        check(document.activeElement.matches('[data-definition^="p_voice:1:"]'),'Dependency focus lost');
        await click('Back to list');
        check(field('Search library').value==='Kit'&&document.activeElement.matches('[data-definition^="p_base:"]'),'List context lost');
        return;
    }
    if (scenario==='export') {
        await click('Account');await click('New component');await change('Name','Song');await change('Text','Keep private');
        await click('Save definition');await click('Export package');
        check(button('Download package'),'No Account preview');
        handle='other';await click('Download package');
        check(!f.downloads.length&&!button('Download package')&&$('.cs-creative [role=alert]')?.textContent.includes('Account changed'),'Downloaded another account’s package');
        return;
    }
    if (scenario==='account') {
        await click('Account');await click('New component');await change('Name','Draft');await change('Text','Keep me');
        handle=null;await click('Save definition');
        check(!field('Text')&&$('.cs-creative [role=alert]')?.textContent.includes('Account'),'Unverified draft not locked');
        handle='fixture';await click('Refresh and compare');
        check(field('Text')?.value==='Keep me','Connection failure erased draft');
        handle='other';window.dispatchEvent(new Event('focus'));await tick();
        check(!field('Text')&&!$('.cs-creative').textContent.includes('Keep me'),'Cross-account draft');
        return;
    }
    await click($('[data-definition^="p_base:"]'));
    if (scenario==='pins'||scenario==='damage') {
        if(scenario==='damage') {
            store.update(p=>({...p,creative:{...p.creative,heads:{...p.creative.heads,p_bad:'p_bad:1:00000000'}}}));await tick();
        }
        await click('Edit');check(field('Name'),'Damaged sibling prevented editing');
        const checked=$('.cs-creative form fieldset input:checked');
        check(checked?.parentElement.textContent.includes('p_voice v1'),'Old pin missing');
        if(scenario==='pins') {
            await click(checked);await click($('.cs-creative form fieldset input'));await click('Save definition');
            const lib=store.get().creative;
            check(lib.snapshots[lib.heads.p_base].refs.join()===lib.heads.p_voice,'Old pin cannot be replaced');
        }
        return;
    }
    await click('Create adaptation…');await change('Target','Studio');
    if(scenario==='manual') {
        await change('Mode','Manual');handle=null;await click('Save adaptation');
        check(button('Open saved adaptation')&&!f.calls.length&&!JSON.stringify(store.get().creativeEvidence).includes('Studio'),'Manual leaked target or failed offline');
        return;
    }
    if(scenario==='adapt')await change('Mode','Reviewed');
    f.answer=()=>({decisions:[{id:voice.id,category:voice.category,action:'Preserve',text:voice.text,reason:'Keep',conflict:''}]});
    await click('Analyze adaptation');
    if(scenario==='adapt') {
        check(button('Save adaptation')&&store.get().creativeReviews.length===1,'Missing reviewed adaptation');
        handle='other';await click('Save adaptation');
        check(store.get().creativeReviews.length===1&&$('.cs-creative [role=alert]')?.textContent.includes('Account'),'Cross-account adaptation approval');
    } else {
        check(scenario==='auto'&&button('Open saved adaptation')&&!store.get().creativeReviews.length&&store.get().characters.length===2,'Automatic did not save separately');
    }
}
