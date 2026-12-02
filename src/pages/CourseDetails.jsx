import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AppShell } from '../components/AppShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApp } from '../context/AppContext.jsx';
import { getCoaches, getCourses } from '../services/mockApi.js';
import { completedFor, lessonsFor, saveStartedCourses, startedCourses } from '../utils/courseState.js';

const toneFor = index => ['sun', 'lilac', 'mint', 'pink'][index % 4];
export default function CourseDetails() {
  const location = useLocation(); const { user } = useAuth(); const { notify } = useApp();
  const id = new URLSearchParams(location.search).get('id'); const email = user?.email || localStorage.getItem('flexformUserEmail') || '';
  const [course, setCourse] = useState(null); const [coaches, setCoaches] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [enrolled, setEnrolled] = useState(() => false); const [done, setDone] = useState({});
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [courseList, coachList] = await Promise.all([getCourses(), getCoaches()]);
      const index = courseList.findIndex(item => item.id === id);
      if (index < 0) { setCourse(null); setError('We couldn’t find that course.'); return; }
      const selected = { ...courseList[index], index }; setCourse(selected); setCoaches(coachList);
      document.title = `${selected.title} · flexform.`;
    } catch (exception) { setError(exception.message); }
    finally { setLoading(false); }
  }, [id]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!course) return;
    setEnrolled(startedCourses(email).has(course.title)); setDone(completedFor(email, course.id));
  }, [course, email]);
  useEffect(() => {
    const stylesheet = document.createElement('link'); stylesheet.rel = 'stylesheet'; stylesheet.href = '/legacy/course-detail.css'; stylesheet.dataset.reactPage = 'course-detail'; document.head.appendChild(stylesheet);
    return () => stylesheet.remove();
  }, []);
  const lessons = useMemo(() => course ? lessonsFor(course) : [], [course]);
  const percent = lessons.length ? Math.round(Object.keys(done).length / lessons.length * 100) : 0;

  function updateEnrollment(next) {
    if (!course) return;
    const list = startedCourses(email);
    if (next) list.add(course.title); else list.delete(course.title);
    saveStartedCourses(email, list); setEnrolled(next); setDone(completedFor(email, course.id));
    notify(next ? `You’re enrolled in ${course.title}. (Demo — no payment taken.)` : `You left ${course.title}.`);
  }

  return <AppShell active="Courses">{loading ? <div className="detail-empty" role="status"><h1>Loading course…</h1></div> : error ? <div className="detail-empty" role="alert"><h1>{error}</h1><button className="dark-button" onClick={load}>Try again</button><p><Link to="/courses">Browse all courses</Link></p></div> : course && <><Link className="back-link" to="/courses">← All courses</Link><header className="detail-hero" data-tone={toneFor(course.index)}><div><p className="eyebrow">{course.subtitle}</p><h1>{course.title}</h1><p className="lede">{course.description}</p><ul className="detail-chips" aria-label="Course facts"><li>{course.level}</li><li>{course.weeks} {course.weeks === 1 ? 'week' : 'weeks'}</li><li>{course.lessons} lessons</li><li>{course.minutes} min total</li><li><span aria-hidden="true">★</span> {course.rating} ({course.reviews.length} reviews)</li></ul></div><aside className="enrol-card" aria-label="Enrol"><p className="price">{course.price ? `$${course.price}` : 'Free'}</p><button type="button" className="enrol-button" disabled={enrolled} onClick={() => updateEnrollment(true)}>{enrolled ? '✓ Enrolled' : course.price ? `Enrol — $${course.price}` : 'Start for free'}</button><button type="button" className={`link-button${enrolled ? '' : ' hidden'}`} onClick={() => updateEnrollment(false)}>Leave course</button>{enrolled && <><div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Course progress"><i style={{ width: `${percent}%` }}/></div><p className="enrol-progress">{Object.keys(done).length} of {lessons.length} lessons · {percent}%</p><Link className="enrol-link" to={`/lesson.html?course=${course.id}&n=${lessons.find(item => !done[item.number])?.number || 1}`}>{Object.keys(done).length === 0 ? 'Start lessons' : Object.keys(done).length === lessons.length ? 'Review lessons' : 'Continue lessons'} →</Link></>}<p className="enrol-note">Demo only — no payment is taken.</p></aside></header>
    <div className="detail-grid"><div className="detail-main"><section className="detail-section"><h2>What you’ll learn</h2><ul className="learn-list">{course.learn.map(item => <li key={item}>{item}</li>)}</ul></section><section className="detail-section"><h2>Timeline</h2><ol className="timeline">{course.timeline.map(step => <li key={`${step.when}-${step.title}`}><small>{step.when}</small><b>{step.title}</b><p>{step.detail}</p></li>)}</ol></section><section className="detail-section"><h2>Lessons</h2><ol className="syllabus">{lessons.map(lesson => <li key={lesson.number}>{enrolled ? <Link to={`/lesson.html?course=${course.id}&n=${lesson.number}`}><span className={`lesson-mark${done[lesson.number] ? ' done' : ''}`}>{done[lesson.number] ? '✓' : lesson.number}</span><span className="syllabus-title">{lesson.title}</span><small>{lesson.minutes} min</small></Link> : <div className="syllabus-locked"><span className="lesson-mark">🔒</span><span className="syllabus-title">{lesson.title}</span><small>{lesson.minutes} min</small></div>}</li>)}</ol>{!enrolled && <p className="sample-note">Enrol to unlock the lessons.</p>}</section><section className="detail-section"><h2>Reviews</h2><p className="sample-note">Sample reviews for this demo.</p><ul className="review-list">{course.reviews.map(review => <li className="review" key={review.name}><div className="review-head"><b>{review.name}</b><span className="stars" role="img" aria-label={`${review.rating} out of 5 stars`}>{'★'.repeat(review.rating)}{'☆'.repeat(5-review.rating)}</span></div><p>{review.text}</p></li>)}</ul></section></div><div className="detail-side"><section className="detail-section"><h2>Trainers involved</h2><ul className="detail-trainers">{course.trainers.map(name => { const coach = coaches.find(item => item.name === name); return coach ? <li className="detail-trainer" key={name}><span className="detail-avatar" data-tone={coach.tone}>{coach.initials}</span><div><b>{coach.name}</b><small>{coach.role}</small></div></li> : null; })}</ul><Link className="side-cta" to="/trainers">Meet all coaches →</Link></section><section className="detail-section"><h2>Good to know</h2><dl className="good-list"><dt>Who it’s for</dt><dd>{course.forWho}</dd><dt>What you need</dt><dd>{course.equipment}</dd><dt>Format</dt><dd>{course.format}</dd></dl></section></div></div></> }</AppShell>;
}
