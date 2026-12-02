import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApp } from '../context/AppContext.jsx';
import { getCourses } from '../services/mockApi.js';

const userEmail = user => user?.email || localStorage.getItem('flexformUserEmail') || '';
const startedKey = email => `flexform:${email || 'guest'}:courseProgress`;
const readSet = email => { try { return new Set(JSON.parse(localStorage.getItem(startedKey(email)) || '[]')); } catch { return new Set(); } };
const doneCount = (email, id) => { try { const progress = JSON.parse(localStorage.getItem(`flexform:${email || 'guest'}:lessonProgress`) || '{}'); return Object.keys(progress[id] || {}).length; } catch { return 0; } };
const money = price => price ? `$${price}` : 'Free';

export default function Courses() {
  const { user } = useAuth(); const { notify } = useApp();
  const [items, setItems] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [started, setStarted] = useState(() => readSet(userEmail(user)));
  const email = userEmail(user);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setItems(await getCourses()); }
    catch (exception) { setError(exception.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setStarted(readSet(email)); }, [email]);
  useEffect(() => {
    const stylesheet = document.createElement('link'); stylesheet.rel = 'stylesheet'; stylesheet.href = '/legacy/courses.css'; stylesheet.dataset.reactPage = 'courses'; document.head.appendChild(stylesheet);
    return () => stylesheet.remove();
  }, []);
  const startCourse = title => {
    const next = new Set(started).add(title); setStarted(next); try { localStorage.setItem(startedKey(email), JSON.stringify([...next])); } catch {}
    notify('Nice work. Your course progress is saved.');
  };

  return <AppShell active="Courses"><div className="page-intro split"><div><p className="eyebrow">A little structure goes a long way</p><h1>Your <em>library.</em></h1><p className="lede">Short, thoughtful programs for the days you have — not the days you wish you had.</p></div><div className="rhythm-pill">▶ <b>1 free class</b> included</div></div><div className="free-class"><div><p className="eyebrow">Start here · no commitment</p><h2>A free class to find your <em>pace.</em></h2><p>Press play on a 12-minute full-body reset. No equipment, no perfect form required.</p><button className="dark-button" onClick={() => { const target = document.querySelector('[data-course="Quiet cardio"]'); target?.scrollIntoView({ behavior: 'smooth', block: 'center' }); startCourse('Quiet cardio'); }}>Try the free class ▶</button></div><div className="abstract-photo"><span>12:04</span></div></div><div className="section-heading"><div><p className="eyebrow">Built for real life</p><h2>Move at your pace.</h2></div></div>
    {loading ? <div className="cream-card" role="status"><h2>Loading courses…</h2></div> : error ? <div className="cream-card" role="alert"><h2>{error}</h2><button className="sun-button" onClick={load}>Try again</button></div> : <div className="course-grid">{items.map(course => { const completed = doneCount(email, course.id); const progress = Math.round(completed / course.lessons * 100); const isStarted = started.has(course.title); return <article className="course-card" key={course.id} data-course={course.title}><small>{course.subtitle}</small><h3><Link to={`/course.html?id=${course.id}`}>{course.title}</Link></h3><p>{course.description}</p><small className="course-meta">{course.level} · {course.lessons} lessons · {course.minutes} min · {money(course.price)}</small><div className="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={progress} aria-label={`${course.title} progress`}><i style={{ width: `${progress}%` }}/></div><small className="course-meta">{completed} of {course.lessons} lessons done</small><div className="course-actions"><button onClick={() => startCourse(course.title)} style={isStarted ? { background: 'var(--coral)', color: 'var(--on-accent)' } : undefined}>{isStarted ? '✓ Progress saved' : 'Start course →'}</button><Link className="course-details-link" to={`/course.html?id=${course.id}`} aria-label={`View details for ${course.title}`}>Details →</Link></div></article>; })}</div>}
  </AppShell>;
}
