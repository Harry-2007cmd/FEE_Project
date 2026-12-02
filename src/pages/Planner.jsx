import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { courses } from '../data/courses-data.js';
import { plannerMeals, plannerWorkouts } from '../data/planner-data.js';
import { AppShell } from '../components/AppShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApp } from '../context/AppContext.jsx';
import { startedCourses } from '../utils/courseState.js';
import { addDays, dateKey, formatDate, readPlanner, savePlanner, weekDays, weekStart } from '../utils/planner.js';

const emailFor = user => user?.email || localStorage.getItem('flexformUserEmail') || '';
const typeLabel = { workout: 'Workout', meal: 'Meal', course: 'Course' };
export default function Planner() {
  const { user } = useAuth(); const { notify } = useApp(); const email = emailFor(user); const today = useMemo(() => dateKey(), []);
  const [week, setWeek] = useState(() => weekStart(today)); const [selectedDay, setSelectedDay] = useState(today);
  const [planner, setPlanner] = useState(() => readPlanner(email)); const [type, setType] = useState('workout'); const [optionIndex, setOptionIndex] = useState('0');
  const days = useMemo(() => weekDays(week), [week]); const currentWeek = weekStart(today);
  const options = useMemo(() => {
    if (type === 'workout') return plannerWorkouts.map(item => ({ ...item }));
    if (type === 'meal') return plannerMeals.map(item => ({ ...item, minutes: 0 }));
    return courses.filter(course => startedCourses(email).has(course.title)).map(course => ({ title: course.title, minutes: Math.max(5, Math.round(course.minutes / course.lessons)) }));
  }, [type, email]);
  useEffect(() => { setPlanner(readPlanner(email)); }, [email]);
  useEffect(() => { setOptionIndex('0'); }, [type]);
  useEffect(() => { const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = '/legacy/planner.css'; document.head.appendChild(link); return () => link.remove(); }, []);
  if (!user) return <Navigate to={`/login?return=${encodeURIComponent('planner.html')}`} replace/>;
  const dayItems = planner[selectedDay] || []; const weekItems = days.flatMap(day => planner[day] || []); const total = weekItems.length; const completed = weekItems.filter(item => item.done).length;
  const save = next => { setPlanner(next); savePlanner(email, next); };
  const moveWeek = amount => { const next = addDays(week, amount); setWeek(next); setSelectedDay(next === currentWeek ? today : next); };
  const addItem = event => {
    event.preventDefault(); const itemOption = options[Number(optionIndex)]; if (!itemOption) return;
    const item = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}`, type, title: itemOption.title, minutes: itemOption.minutes || 0, done: false };
    save({ ...planner, [selectedDay]: [...(planner[selectedDay] || []), item] }); notify(`Added to ${formatDate(selectedDay,{weekday:'long'})}.`);
  };
  const toggle = id => { const list = (planner[selectedDay] || []).map(item => item.id === id ? { ...item, done: !item.done, doneAt: !item.done ? dateKey() : undefined } : item); const item = list.find(entry => entry.id === id); const next = { ...planner, [selectedDay]: list }; save(next); if (item?.done) notify('Nice. Marked as done.'); };
  const remove = id => { const list = (planner[selectedDay] || []).filter(item => item.id !== id); const next = { ...planner }; if (list.length) next[selectedDay] = list; else delete next[selectedDay]; save(next); notify('Removed from your plan.'); };

  return <AppShell active="My planner"><div className="page-intro"><p className="eyebrow">Plan it, then do it</p><h1>My weekly <em>planner.</em></h1><p className="lede">Tap a day, add what you’d like to do, and tick it off as you go.</p></div><div className="week-bar"><div className="week-nav"><button type="button" aria-label="Previous week" onClick={() => moveWeek(-7)}>←</button><span className="week-label" aria-live="polite">{formatDate(days[0],{month:'short',day:'numeric'})} – {formatDate(days[6],{month:'short',day:'numeric'})}</span><button type="button" aria-label="Next week" onClick={() => moveWeek(7)}>→</button>{week !== currentWeek && <button type="button" onClick={() => { setWeek(currentWeek); setSelectedDay(today); }}>This week</button>}</div><div className="week-summary"><span>{total ? `${completed} of ${total} done this week` : 'Nothing planned this week yet'}</span><div className="progress"><i style={{ width: `${total ? Math.round(completed/total*100) : 0}%` }}/></div></div></div><div className="day-tabs" role="group" aria-label="Days of the week">{days.map(day => { const items = planner[day] || []; const dayDone = items.filter(item => item.done).length; const isToday = day === today; return <button type="button" key={day} className={`day-tab${day === selectedDay ? ' selected' : ''}${isToday ? ' today' : ''}`} aria-pressed={day === selectedDay} aria-label={`${formatDate(day,{weekday:'long',month:'long',day:'numeric'})}, ${items.length ? `${dayDone} of ${items.length} done` : 'nothing planned'}`} aria-current={isToday ? 'date' : undefined} onClick={() => setSelectedDay(day)}><small>{formatDate(day,{weekday:'short'})}</small><b>{Number(day.slice(-2))}</b><span>{items.length ? `${dayDone}/${items.length}` : '–'}</span></button>; })}</div><div className="planner-grid"><section className="planner-card" aria-labelledby="dayHeading"><h2 id="dayHeading">{formatDate(selectedDay,{weekday:'long',month:'long',day:'numeric'})}{selectedDay === today ? ' · today' : ''}</h2><ul className="plan-list">{dayItems.length ? dayItems.map(item => <li key={item.id} className={`plan-item${item.done ? ' done' : ''}`}><label><input type="checkbox" checked={item.done} onChange={() => toggle(item.id)}/><span className="plan-title">{item.title}</span></label><span className="plan-meta"><span className={`plan-type ${item.type}`}>{typeLabel[item.type]}</span>{item.minutes ? <small>{item.minutes} min</small> : null}</span><button type="button" className="plan-remove" aria-label={`Remove ${item.title}`} onClick={() => remove(item.id)}>Remove</button></li>) : <li className="plan-empty">Nothing planned for this day. Add something below.</li>}</ul></section><section className="planner-card" aria-labelledby="addHeading"><h2 id="addHeading">Add to {formatDate(selectedDay,{weekday:'long'})}</h2><form className="add-form" onSubmit={addItem}><label>Type<select value={type} onChange={event => setType(event.target.value)}><option value="workout">Workout</option><option value="meal">Meal</option><option value="course">Course session</option></select></label><label>Choose one<select value={optionIndex} onChange={event => setOptionIndex(event.target.value)} disabled={!options.length}>{options.length ? options.map((item,index) => <option key={`${item.title}-${index}`} value={index}>{item.title}{item.minutes ? ` · ${item.minutes} min` : ''}</option>) : <option value="">No enrolled courses yet</option>}</select></label>{type === 'course' && !options.length && <p className="add-hint">Enrol in a course first, then plan it here. <Link to="/courses">Browse courses →</Link></p>}<button className="enrol-button" type="submit" disabled={!options.length}>Add to my plan</button></form></section></div></AppShell>;
}
