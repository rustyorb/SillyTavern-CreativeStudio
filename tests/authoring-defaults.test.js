import { test } from 'node:test';
import assert from 'node:assert/strict';

import { registry } from '../src/ai/authoring-library.js';
import { prepareTask } from '../src/ai/tasks.js';
import { resolveAuthoring } from '../src/ai/authoring-context.js';
const profiles = [...registry().values()].filter(d => d.id.startsWith('profile:'));
test('shipped writers resolve without mandatory answers or game dependencies', () => {
    assert.deepEqual(profiles.map(p => p.name), ['General Character','SFW — Short Encounter','SFW — Living Character',
        'NSFW — Short Encounter','NSFW — Challenge Encounter','NSFW — Living Character','Adventure Encounter','Adventure Companion','Game Master']);
    for (const p of profiles) {
        const ctx = resolveAuthoring(registry(), {id:p.id}, 'adult');
        assert.equal(ctx.parts.length,p.modules.length+1);
        assert.ok(ctx.sections.length);
        assert.deepEqual(ctx.values,{});
        assert.doesNotMatch(JSON.stringify(ctx.parts),/dungeons|pathfinder|5e rules|https?:/i);
    }
});
test('same shrine keeper brief, different plans, decisions, field jobs and critiques', () => {
    const probes = [
        [/brief/, /motive/, /concrete decision/, /voice demonstrate/],
        [/immediate social/, /adapt/, /resolution/, /decline/],
        [/independent interests/, /familiarity/, /outside.*specialty/, /ordinary interaction/],
        [/attraction/, /initiative/, /aftermath/, /cooperation/],
        [/counterplay/, /tactics/, /outcomes/, /choices change/],
        [/everyday/, /intimacy/, /redirect/, /ordinary and intimate/],
        [/obstacle/, /limitations/, /alternative/, /clues/],
        [/journey/, /cooperation/, /personal goals/, /after this quest/],
        [/narrator/, /actors/, /consequences/, /player/],
    ];
    profiles.forEach((p,i) => {
        const ctx = resolveAuthoring(registry(),{id:p.id},'adult');
        const requests = ['project.premise','character.ideate','character.expand','character.critique'].map(id => {
            const idea='adult shrine keeper';
            const req=prepareTask(id,{writer:ctx,idea,premise:idea,blueprint:id==='character.ideate',card:{data:{name:idea}}});
            return req.system+' '+req.user;
        });
        requests.forEach((r,j) => assert.match(r,probes[i][j],p.name+': '+r));
        if (i !== 4) assert.doesNotMatch(requests.join(' '),/counterplay|compulsory contest/i);
        if (i === 2) assert.match(requests[2], /shared history.*temporary/);
        if (i < 3) assert.doesNotMatch(requests.join(' '),/force a crisis|must.*secret/i);
        if ([3,4,5].includes(i)) assert.match(requests[2], /boundaries.*refusal/);
    });
});

test('shrine keeper: only requested specializations reach the effective messages and output schema',()=>{
    const special={id:'module:abilities',name:'Abilities',version:1,general:'Explain the cost of each gift.',
        sections:[{key:'cost',name:'Limits',instruction:'What costs a day of rest?'}],
        fields:{description:'List known gifts.'},stages:{critique:'Check each cost.'},
        groups:[{kind:'example',key:'sample',name:'Gift',strategy:'always',fields:['description'],entries:[{key:'a',text:'Frost at sunrise'}]}]};
    const zero={id:'profile:zero',version:1,name:'Independent',fields:{description:'Use terse headings.'}};
    const mixed={...profiles[2],id:'profile:mixed',name:'Keeper',modules:[...profiles[2].modules,special.id],general:'Prefer quiet interactions.'};
    const map=registry([special,zero,mixed]);
    const idea='An adult shrine keeper';
    for (const p of [...profiles,zero,mixed]) {
        const writer=resolveAuthoring(map,{id:p.id},'adult');
        const request=(task,extra={})=>{
            const req=prepareTask(task,{writer,idea,premise:idea,card:{data:{name:idea}},...extra});
            assert.ok(req.user.includes(idea),`${p.name} ${task}`);
            return JSON.stringify([req.system,req.user,req.schema]);
        };
        const plan=request('character.ideate',{blueprint:true});
        const draft=request('character.expand',{only:['description']});
        const openings=request('character.greetings',{contextFields:['name']});
        const review=request('character.critique');
        const all=[request('project.premise'),plan,draft,openings,review].join(' ');
        assert.doesNotMatch(openings,/Frost at sunrise|List known gifts|Use terse headings|hypothetical user cues/);
        assert.doesNotMatch(draft,/hypothetical user cues|temporary events unique|opening independently/);
        if (p===zero) {
            assert.match(draft,/Use terse headings/);
            assert.doesNotMatch(all,/Module —|observable|motive|crisis|secret|independent interests|tactics|follow-through|sections/);
        } else assert.ok(openings.includes(p.stages.greetings),p.name);
        if (p!==mixed) {
            assert.doesNotMatch(all,/cost of each gift|Frost at sunrise|day of rest|Check each cost/);
        } else {
            assert.match(plan,/independent interests.*cost of each gift.*day of rest.*Prefer quiet interactions/);
            assert.match(draft,/List known gifts.*Frost at sunrise/);
            assert.match(review,/Check each cost/);
        }
        if (!p.modules?.includes('module:studio-adult')) assert.doesNotMatch(all,/mutual interest|Adult relationships|counterplay/);
        if (p.role!=='scenario') assert.doesNotMatch(all,/multiple independent actors/);
    }
});
