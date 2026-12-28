import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject, newCharacter, newLorebookArtifact, cardForSt } from '../src/core/project.js';
import { exportCard, importCardFile } from '../src/core/cardio.js';
import { blankPng, readCardChunks } from '../src/core/png.js';
import { buildBundle } from '../src/core/bundle.js';
import { save, pin } from '../src/core/creative.js';
import { pack } from '../src/core/creative-package.js';
import { adaptation } from '../src/core/adaptation.js';
import { registry } from '../src/ai/authoring-library.js';
import { exportPackage } from '../src/ai/authoring-packages.js';
import { applyCardToSt } from '../src/st/live.js';
import { toSillyTavernShape } from '../src/core/card.js';
import { unzipSync, zipSync, strFromU8 } from '../vendor/fflate.mjs';

const clean = value => assert.doesNotMatch(JSON.stringify(value), /PRIVATE_|creativeReviews|creativeEvidence|p_root:/);
test('native namesakes, their live payload and share packages exclude edition records', async t => {
    const p = createProject('Kitchen'), lb = newLorebookArtifact('Food');
    p.lorebooks.push(lb);
    const voice = {version:1,id:'p_voice',revision:1,category:'Voice',name:'Pride',text:'Speaks proudly'};
    const root = {version:1,id:'p_root',revision:1,type:'Character',name:'Kotone',refs:[pin(voice)]};
    p.creative = save(save(p.creative,voice),root);
    p.creativeEvidence[pin(voice)] = {reason:'PRIVATE_EVIDENCE'};
    p.creativeReviews = [{...adaptation(p,root.id,'Setting','Manual'),target:'PRIVATE_TARGET'}];
    const assetFiles = {}, image = blankPng();
    for (const role of ['Resident','Guardian','Teacher']) {
        const ch = newCharacter('Kotone'), path = `assets/emotion/${role}.png`;
        ch.edition = pin(root); ch.plan = {note:'PRIVATE_PLAN'};
        ch.card.data.description = role; ch.card.data.extensions.other = role;
        ch.card.data.assets = [{name:role,type:'emotion',uri:`embeded://${path}`,ext:'png'}];
        ch.links.lorebooks = [lb.id]; assetFiles[ch.id] = {[path]:image}; p.characters.push(ch);
    }
    const files = unzipSync(zipSync(buildBundle(p,{includeCharx:true,assetFiles}).files));
    for(const marker of ['EVIDENCE','TARGET','PLAN']) assert.ok(strFromU8(files['project.studio.json']).includes('PRIVATE_'+marker));
    for(const path of ['manifest.json','README.md','worlds/Food.json']) clean(strFromU8(files[path]));
    clean(exportPackage(registry(),['profile:studio-living']));
    assert.deepEqual(pack(p.creative,[pin(root)]),{version:1,roots:[pin(root)],items:[voice,root]});
    const payloads=[];
    t.mock.method(globalThis,'fetch',async (url,options)=>{
        if(url==='/api/characters/get')return Response.json(toSillyTavernShape(p.characters[0].card));
        assert.equal(url,'/api/characters/merge-attributes'); payloads.push(JSON.parse(options.body)); return Response.json({});
    });
    const old = globalThis.SillyTavern;
    t.after(()=>{globalThis.SillyTavern=old;});
    globalThis.SillyTavern={getContext:()=>({getRequestHeaders:()=>({}),characters:[]})};
    for(const [i,ch] of p.characters.entries()){
        const card=cardForSt(p,ch), role=card.data.description, name=`characters/Kotone${i?'-'+(i+1):''}`;
        clean(card); assert.equal(card.data.extensions.world,'Food');
        for(const format of ['json-v2','json-v3','json-st','png-st','png-v3','charx','bundle.png','bundle.charx']){
            const bytes=format.startsWith('bundle.')?files[name+format.slice(6)]:exportCard(format,{card,assetFiles:assetFiles[ch.id]}).bytes;
            const reopened=importCardFile(bytes,format);
            assert.equal(reopened.card.data.description,role); assert.equal(reopened.card.data.extensions.other,role);
            clean([reopened.card,reopened.topLevelExtras]);
            if(format.includes('png'))clean(readCardChunks(bytes));
            if(format.includes('charx'))assert.deepEqual(reopened.assetFiles,assetFiles[ch.id]);
        }
        assert.equal(payloads.length,i);
        await applyCardToSt(`fixture-${i}.png`,card);
        clean(payloads[i]);assert.equal(payloads[i].data.description,role);
    }
});
