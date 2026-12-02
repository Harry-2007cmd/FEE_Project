import { courses } from '../data/courses-data.js';
import { lessonsFor } from '../data/lessons-data.js';
import { addDays, dateKey, weekDays, weekStart } from './planner.js';
import { dataKey } from './courseState.js';

const read = (email, kind, fallback) => { try { return JSON.parse(localStorage.getItem(dataKey(email,kind)) || JSON.stringify(fallback)); } catch { return fallback; } };
export function getCompletions(email) {
  const result = [];
  const planner = read(email,'planner',{});
  Object.entries(planner).forEach(([day,items]) => items.filter(item => item.done).forEach(item => result.push({ day: item.doneAt || day, title: item.title, kind: item.type, minutes: item.minutes || 0 })));
  const progress = read(email,'lessonProgress',{});
  Object.entries(progress).forEach(([courseId,lessons]) => Object.entries(lessons).forEach(([number,day]) => {
    const course = courses.find(item => item.id === courseId); const lesson = course && lessonsFor(course)[Number(number)-1];
    result.push({ day, title: lesson ? `${course.title}: ${lesson.title}` : 'Lesson', kind: 'lesson', minutes: lesson?.minutes || 0 });
  }));
  return result.sort((a,b) => b.day.localeCompare(a.day));
}
export const getWeights = email => read(email,'weightLog',[]).slice().sort((a,b) => a.date.localeCompare(b.date));
export function saveWeight(email,date,kg) { const entries = getWeights(email).filter(item => item.date !== date); entries.push({ date, kg }); try { localStorage.setItem(dataKey(email,'weightLog'),JSON.stringify(entries)); } catch {} }
export function removeWeight(email,date) { try { localStorage.setItem(dataKey(email,'weightLog'),JSON.stringify(getWeights(email).filter(item => item.date !== date))); } catch {} }
export function getStreak(items) { const days = new Set(items.map(item => item.day)); let cursor = dateKey(); if (!days.has(cursor)) cursor = addDays(cursor,-1); let count = 0; while (days.has(cursor)) { count++; cursor = addDays(cursor,-1); } return count; }
export { addDays, dateKey, weekDays, weekStart };
