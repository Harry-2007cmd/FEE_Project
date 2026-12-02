import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { courses } from '../data/courses-data.js';
import { AppShell } from '../components/AppShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApp } from '../context/AppContext.jsx';
import { completedFor, lessonsFor, lessonDone, saveStartedCourses, setLessonDone, startedCourses } from '../utils/courseState.js';

const emailFor = user => user?.email || localStorage.getItem('flexformUserEmail') || '';
export default function Lesson() {
  const location = useLocation(); const { user } = useAuth(); const { notify } = useApp(); const email = emailFor(user);
  const params = new URLSearchParams(location.search); const course = courses.find(item => item.id === params.get('course'));
  const lessons = useMemo(() => course ? lessonsFor(course) : [], [course]);
  const rawNumber = params.get('n'); const lessonNumber = /^\d+$/.test(rawNumber || '') ? Number(rawNumber) : 1;
  const lesson = lessons[lessonNumber - 1]; const [enrolled, setEnrolled] = useState(() => course ? startedCourses(email).has(course.title) : false);
  const [done, setDone] = useState(() => course ? completedFor(email, course.id) : {});
  useEffect(() => { setEnrolled(course ? startedCourses(email).has(course.title) : false); setDone(course ? completedFor(email, course.id) : {}); }, [course, email]);
  useEffect(() => {
    const styles = ['course-detail.css', 'lesson.css'].map(name => { const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = `/legacy/${name}`; document.head.appendChild(link); return link; });
    return () => styles.forEach(link => link.remove());
  }, []);
  useEffect(() => { if (lesson && course) document.title = `${lesson.title} · ${course.title} · flexform.`; }, [course, lesson]);
  const completed = Object.keys(done).length; const percent = lessons.length ? Math.round(completed / lessons.length * 100) : 0;
  const isDone = Boolean(done[lessonNumber]); const previous = lessons[lessonNumber - 2]; const next = lessons[lessonNumber];
  function enroll() { if (!course) return; const started = startedCourses(email); started.add(course.title); saveStartedCourses(email, started); setEnrolled(true); notify(`You’re enrolled in ${course.title}. (Demo — no payment taken.)`); }
  function toggleComplete() { if (!course || !lesson) return; const complete = !lessonDone(email, course.id, lesson.number); setLessonDone(email, course.id, lesson.number, complete); const refreshed = completedFor(email, course.id); setDone(refreshed); const allDone = Object.keys(refreshed).length === lessons.length; notify(complete ? allDone ? `You finished ${course.title}. Well done!` : 'Lesson complete. Nice work.' : 'Marked as not complete.'); }

  let content;
  if (!course) content = <div className="detail-empty"><h1>We couldn’t find that course.</h1><p>The link may be incorrect.</p><Link className="dark-button" to="/courses">Browse all courses</Link></div>;
  else if (!lesson) content = <div className="detail-empty"><h1>We couldn’t find that lesson.</h1><p>The link may be incorrect.</p><Link className="dark-button" to="/courses">Browse all courses</Link></div>;
  else if (!enrolled) content = <div className="detail-empty"><h1>Enrol to watch {course.title}</h1><p>Lessons open once you’ve enrolled. It’s a demo, so no payment is taken.</p><button type="button" className="dark-button" onClick={enroll}>Enrol{course.price ? ` — $${course.price}` : ' for free'}</button><p><Link className="side-cta" to={`/course.html?id=${course.id}`}>View course details →</Link></p></div>;
  else content = <div className="lesson-layout"><div className="lesson-main"><div className="video-placeholder" role="img" aria-label={`Video placeholder for ${lesson.title}`}><span className="play-mark" aria-hidden="true">▶</span><small>Demo lesson · {lesson.minutes} min · video not included</small></div><p className="eyebrow">{course.title} · Lesson {lesson.number} of {lessons.length}</p><h1>{lesson.title}</h1><p className="lede">{lesson.summary}</p><div className="lesson-actions"><button type="button" className={`enrol-button lesson-complete${isDone ? ' is-done' : ''}`} aria-pressed={isDone} onClick={toggleComplete}>{isDone ? '✓ Completed — undo' : 'Mark lesson complete'}</button></div><nav className="lesson-pager" aria-label="Lesson navigation">{previous ? <Link to={`/lesson.html?course=${course.id}&n=${previous.number}`}>← {previous.title}</Link> : <span/>}{next ? <Link to={`/lesson.html?course=${course.id}&n=${next.number}`}>{next.title} →</Link> : <Link to={`/course.html?id=${course.id}`}>Back to course →</Link>}</nav></div><aside className="lesson-side" aria-labelledby="listHeading"><h2 id="listHeading">Lessons</h2><div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Course progress"><i style={{ width: `${percent}%` }}/></div><p className="lesson-count">{completed} of {lessons.length} complete · {percent}%</p><ol className="lesson-list">{lessons.map(item => <li key={item.number} className={`${item.number === lesson.number ? 'current' : ''}${done[item.number] ? ' is-done' : ''}`}><Link to={`/lesson.html?course=${course.id}&n=${item.number}`} aria-current={item.number === lesson.number ? 'page' : undefined}><span className="lesson-mark">{done[item.number] ? '✓' : item.number}</span><span className="lesson-name">{item.title}</span><small>{item.minutes} min</small><span className="sr-only">{done[item.number] ? 'Completed' : 'Not completed'}</span></Link></li>)}</ol></aside></div>;

  return <AppShell active="Courses">{course && <Link className="back-link" to={`/course.html?id=${course.id}`}>← {course.title}</Link>}{content}</AppShell>;
}
