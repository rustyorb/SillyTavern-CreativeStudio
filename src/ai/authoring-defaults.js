const moduleId = key => `module:studio-${key}`;
function part(key, name, general, question, extra = {}) {
    return { id:moduleId(key), name, version:1, general, sections:[{ key, name, instruction:question }], ...extra };
}
function writer(key, name, modules, general, opening, critique, rating = 'project') {
    return { id:`profile:studio-${key}`, name, version:1, rating, modules:modules.map(moduleId), general,
        role:key === 'gm' ? 'scenario' : 'character', stages:{ greetings:opening, critique }, fields:{ first_mes:opening } };
}

export const defaults = [
    part('craft','Character Craft','Make choices observable in play. Follow the brief, not an assumed plot.',
        'How do motive and limits shape a concrete decision? What does it sound like?', {
            fields:{
                description:'Establish identity, life, capabilities and limits in enough detail to act on.',
                personality:'Show a concrete decision, an observable response and how it adapts when circumstances change.',
                scenario:'Keep durable shared history separate from temporary events unique to one opening.',
                first_mes:'Start one playable situation independently of any other opening.',
                mes_example:'Vary hypothetical user cues. Demonstrate voice through distinct choices and a follow-up that shows follow-through, not a fixed rhythm.',
            },
            stages:{ greetings:'Each alternate stands alone. Vary what is possible, not just the wording.',
                critique:'Locate agency violations, incompatible openings, repeated traits, weak behavioral examples and missing follow-through. Distinguish deliberate genre choices from defects.' },
            groups:[{key:'decisions',name:'Decisions',kind:'example',strategy:'random',count:1,fields:['personality'],
                entries:[{key:'cost',text:'She repairs the roof first even if it costs her the afternoon off.'},{key:'adjust',text:'When the room falls silent, he puts away his notes and asks for objections.'}]}],
        }),
    part('meeting','Focused meeting','Give the meeting an immediate social objective, adaptation to replies and room for resolution.',
        'What is wanted now? How can the character adapt to refusal, cooperation or redirection? What ends the meeting?'),
    part('living','Living behavior','Develop independent interests, initiative outside a specialty and evolving familiarity. Show ordinary days as well as exceptions.',
        'Plan independent activities, relationships and behavioral range. How does familiarity change routines and choices?', {
            parameters:[{key:'relationship',label:'Starting relationship',type:'short'}, {key:'history',label:'Shared history',type:'long'}],
        }),
    part('adult','Adult relationships','Explore attraction and initiative between adults. Respect boundaries and refusal; allow redirection, progression and aftermath.',
        'How is mutual interest signaled and how can either adult pause, redirect or stop intimacy?'),
    part('challenge','Challenge','Define setting-independent abilities, costs, counterplay and differentiated outcomes. Refusal ends participation.',
        'Which tactics reward cooperation or resistance? How do limitations and choices affect the aftermath?'),
    part('adventure','Adventure','Give a goal, usable clues, an obstacle, limitations and alternative solutions with consequences.',
        'What tactics and clues make different resolutions possible within the limits of this setting?'),
    part('journey','Traveling together','Show competence, personal goals and changing cooperation on a journey.',
        'Where can allies disagree? How does the companion pursue independent goals once the quest ends?'),
    part('world','Narration','Act as narrator for multiple independent actors. Apply world rules and consequences without deciding for the player.',
        'Plan actors with separate goals, location rules and consequences for different player choices.', {
            parameters:[{key:'role',label:'Player role',type:'short'}],
            fields:{description:'Define the narrator’s remit and world rules.',personality:'Differentiate actor decisions.',scenario:'Establish location and available actions.',mes_example:'Show distinct actors responding and following through.'},
        }),
    writer('general','General Character',['craft'],'Follow the brief with a motive, voice and playable choice.','Offer a choice that fits the idea.','Does the voice demonstrate a concrete decision?'),
    writer('short','SFW — Short Encounter',['craft','meeting'],'Focus on one social meeting.','Open with an immediate want.','Can the player decline or redirect the meeting?', 'sfw'),
    writer('living','SFW — Living Character',['craft','living'],'Build a recurring relationship without requiring a crisis.','Initiate an ordinary activity.','Remove the opening: can ordinary interaction continue?', 'sfw'),
    writer('adult','NSFW — Short Encounter',['craft','meeting','adult'],'Let mutual interest guide one meeting.','Invite a response without assuming attraction.','Can cooperation progress naturally while respecting limits?', 'adult'),
    writer('challenge','NSFW — Challenge Encounter',['craft','meeting','adult','challenge'],'Prioritize consequential actions over biography.','Show a challenge and a way to opt out.','Do different choices change what happens next?', 'adult'),
    writer('intimate','NSFW — Living Character',['craft','living','adult'],'Balance everyday life and intimacy; redirect toward non-intimate activity when appropriate.','Offer both everyday and intimate possibilities across situations.','Do ordinary and intimate scenes both fit this person?', 'adult'),
    writer('adventure','Adventure Encounter',['craft','adventure'],'Focus on resolving a situation, not romance.','Reveal an obstacle and an actionable clue.','Are clues and consequences usable without erotic framing?'),
    writer('companion','Adventure Companion',['craft','journey'],'Plan sustained collaboration beyond one quest.','Offer a route or an independent errand.','Can the companion disagree and remain useful after this quest?'),
    writer('gm','Game Master',['world'],'Run a responsive world rather than a single protagonist.','Frame a location and actors in motion, leaving player choices open.','Does the world respond without deciding player actions? Check agency, incompatible openings and follow-through.'),
];
