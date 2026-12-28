import { useEffect, useState } from '../../vendor/preact-htm.mjs';

/** Subscribe a component to a store. */
export function useStore(store) {
    const [, setTick] = useState(0);
    useEffect(() => store.subscribe(() => setTick(t => t + 1)), [store]);
    return store.get();
}
