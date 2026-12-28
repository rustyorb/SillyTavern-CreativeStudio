import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

test('core is independent of host and UI; background host modules do not import editors', () => {
    const src = new URL('../src/', import.meta.url);
    for (const layer of ['core', 'st']) {
        const dir = new URL(`${layer}/`, src);
        for (const path of readdirSync(dir, { recursive: true }).filter(p => /\.m?js$/.test(p))) {
            const file = new URL(path, dir);
            for (const [, spec] of readFileSync(file, 'utf8').matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.[^'"]+)['"]/g)) {
                const target = new URL(spec, file).href;
                assert.ok(!target.startsWith(`${src}ui/`) && !(layer === 'core' && target.startsWith(`${src}st/`)), `${layer}/${path} → ${spec}`);
            }
        }
    }
});
