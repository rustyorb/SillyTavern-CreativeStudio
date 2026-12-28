import { CHARACTER_FIELD_ORDER } from '../core/field-context.js';

export const fields = [...CHARACTER_FIELD_ORDER.map(([key]) => key), 'tags', 'nickname'];
export const stages = ['premise','blueprint','ideate','expand','rewrite-field','extend-field','greetings','critique','from-image','remix','adjust','lore','scenarios'];

export function requireValid(ok, label) {
    if (!ok) throw new Error(`Invalid ${label}`);
}
export function shape(value, keys) {
    requireValid(value && Object.getPrototypeOf(value) === Object.prototype, 'record');
    for (const key of Object.keys(value)) requireValid(keys.includes(key), `property: ${key}`);
}
export function text(value, label, required = false, max = 16000) {
    if (!required && value === undefined) return;
    requireValid(typeof value === 'string' && value.length <= max && (!required || value.trim()), `${label} (up to ${max} characters)`);
}
export function keyOf(value) {
    requireValid(typeof value === 'string' && /^[a-zA-Z][\w-]{0,79}$/.test(value) && !(value in Object.prototype), 'key');
    return value;
}
export function unique(items = [], key = x => x) {
    requireValid(Array.isArray(items) && items.length <= 256, 'list (up to 256 items)');
    requireValid(new Set(items.map(key)).size === items.length, 'list: Duplicate key');
    return items;
}
export function scope(item) {
    for (const s of unique(item.stages)) requireValid(stages.includes(s), 'stage');
    for (const f of unique(item.fields)) requireValid(fields.includes(f), 'field');
}
export function applies(item, stage, targets) {
    return (!item.stages?.length || item.stages.includes(stage)) && (!item.fields?.length || item.fields.some(f => targets.includes(f)));
}
