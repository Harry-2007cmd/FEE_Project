import { lessonsFor } from '../data/lessons-data.js';

export const dataKey = (email, kind) => `flexform:${email || 'guest'}:${kind}`;
export const startedCourses = email => { try { return new Set(JSON.parse(localStorage.getItem(dataKey(email, 'courseProgress')) || '[]')); } catch { return new Set(); } };
export const saveStartedCourses = (email, courses) => { try { localStorage.setItem(dataKey(email, 'courseProgress'), JSON.stringify([...courses])); } catch {} };
export const completedFor = (email, courseId) => { try { return JSON.parse(localStorage.getItem(dataKey(email, 'lessonProgress')) || '{}')[courseId] || {}; } catch { return {}; } };
export const lessonDone = (email, courseId, number) => Boolean(completedFor(email, courseId)[number]);
export function setLessonDone(email, courseId, number, done) {
  try {
    const all = JSON.parse(localStorage.getItem(dataKey(email, 'lessonProgress')) || '{}');
    const course = all[courseId] || {};
    if (done) { const now = new Date(); course[number] = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`; }
    else delete course[number];
    if (Object.keys(course).length) all[courseId] = course; else delete all[courseId];
    localStorage.setItem(dataKey(email, 'lessonProgress'), JSON.stringify(all));
  } catch {}
}
export { lessonsFor };
