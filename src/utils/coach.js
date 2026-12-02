export const coachSlug = name => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const coachStorageKey = (email, kind) => `flexform:${email || 'guest'}:${kind}`;
export function readCoachSet(email, kind) { try { return new Set(JSON.parse(localStorage.getItem(coachStorageKey(email, kind)) || '[]')); } catch { return new Set(); } }
export function saveCoachSet(email, kind, set) { try { localStorage.setItem(coachStorageKey(email, kind), JSON.stringify([...set])); } catch {} }
