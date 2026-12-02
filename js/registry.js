// Module registry. Each module registers itself; the home screen lists them.
export const CATEGORIES = Object.freeze(['calm', 'focus']);
const modules = new Map();

export function registerModule(def) {
  const { id, name, category, icon = '', preview = '', ready = false, open, resetCount } = def ?? {};
  if (!id || typeof id !== 'string') throw new Error('Module needs an id');
  if (!name) throw new Error(`Module ${id} needs a name`);
  if (!CATEGORIES.includes(category)) throw new Error(`Module ${id}: category must be calm or focus`);
  if (modules.has(id)) throw new Error(`Module ${id} is registered twice`);
  modules.set(id, Object.freeze({ id, name, category, icon, preview, ready: Boolean(ready), open, resetCount }));
}

// Settings → Reset counters: asks every module that keeps a count to set it to 0.
// Returns how many modules were reset.
export function resetAllCounts() {
  let n = 0;
  for (const m of modules.values()) {
    if (typeof m.resetCount === 'function') { m.resetCount(); n += 1; }
  }
  return n;
}

export function listModules(filter = 'all') {
  const all = [...modules.values()];
  return filter === 'all' ? all : all.filter((m) => m.category === filter);
}

export function getModule(id) { return modules.get(id) ?? null; }

export function clearRegistry() { modules.clear(); } // for tests
