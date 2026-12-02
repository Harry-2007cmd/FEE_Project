export const dateKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const parseDate = value => { const [year, month, day] = value.split('-').map(Number); return new Date(year, month - 1, day); };
export const addDays = (value, amount) => { const day = parseDate(value); day.setDate(day.getDate() + amount); return dateKey(day); };
export const weekStart = (value = dateKey()) => { const date = parseDate(value); return addDays(value, -((date.getDay() + 6) % 7)); };
export const weekDays = start => Array.from({ length: 7 }, (_, index) => addDays(start, index));
export const formatDate = (value, options) => parseDate(value).toLocaleDateString('en-US', options);
export const plannerKey = email => `flexform:${email || 'guest'}:planner`;
export const readPlanner = email => { try { return JSON.parse(localStorage.getItem(plannerKey(email)) || '{}'); } catch { return {}; } };
export const savePlanner = (email, items) => { try { localStorage.setItem(plannerKey(email), JSON.stringify(items)); } catch {} };
