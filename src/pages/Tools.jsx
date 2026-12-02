import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { buildTimerPhases, calculateBaseline, calculateMacros, estimateOneRepMax, estimateWaterMl, recommendActivity } from '../utils/calculations.js';

const defaults = { height: '170', weight: '68', age: '31', sex: 'male', lifestyle: 'sedentary', freeTime: '10', waterWeight: '68', waterMinutes: '30', rmWeight: '60', rmReps: '8', macroCalories: '2000', macroGoal: 'balanced', timerMode: 'interval', timerPattern: 'box', timerWork: '40', timerRest: '20', timerRounds: '6' };
const numeric = value => value === '' ? NaN : Number(value);
const inRange = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const goalKey = email => `flexform:${email || 'guest'}:weeklyGoal`;

function Field({ label, children }) { return <label>{label}{children}</label>; }
function Result({ children, error = false }) { return <div className={`extra-result${error ? ' is-error' : ''}`} aria-live="polite">{children}</div>; }

export default function Tools() {
  const { user } = useAuth();
  const [values, setValues] = useState(defaults);
  const [baseline, setBaseline] = useState(null); const [recommendation, setRecommendation] = useState(null);
  const [water, setWater] = useState(null); const [oneRep, setOneRep] = useState(null); const [macros, setMacros] = useState(null);
  const [goal, setGoal] = useState('3'); const [savedGoal, setSavedGoal] = useState('');
  const [timer, setTimer] = useState({ status: 'idle', phases: [], index: 0, remaining: 0, error: '' });
  const [announce, setAnnounce] = useState(''); const interval = useRef(null);
  const userName = user?.name || localStorage.getItem('flexformUserName') || 'Friend';

  useEffect(() => {
    const stylesheet = document.createElement('link'); stylesheet.rel = 'stylesheet'; stylesheet.href = '/legacy/tools.css'; stylesheet.dataset.reactPage = 'tools'; document.head.appendChild(stylesheet);
    return () => stylesheet.remove();
  }, []);
  useEffect(() => {
    const stored = localStorage.getItem(goalKey(user?.email));
    if (stored && /^[1-6]$/.test(stored)) { setGoal(stored); setSavedGoal(stored); }
    else { setGoal('3'); setSavedGoal(''); }
  }, [user?.email]);
  useEffect(() => {
    if (timer.status !== 'running') return undefined;
    interval.current = window.setInterval(() => setTimer(current => {
      if (current.status !== 'running') return current;
      if (current.remaining > 1) return { ...current, remaining: current.remaining - 1 };
      const next = current.index + 1;
      if (next >= current.phases.length) { setAnnounce('Session finished.'); return { ...current, status: 'done', remaining: 0 }; }
      setAnnounce(current.phases[next].label);
      return { ...current, index: next, remaining: current.phases[next].seconds };
    }), 1000);
    return () => window.clearInterval(interval.current);
  }, [timer.status]);
  useEffect(() => () => window.clearInterval(interval.current), []);

  const update = event => setValues(current => ({ ...current, [event.target.name]: event.target.value }));
  const activePhase = timer.phases[timer.index];
  const lastRound = timer.phases.at(-1)?.round || 0;
  const timeText = useMemo(() => `${String(Math.floor(timer.remaining / 60)).padStart(2, '0')}:${String(timer.remaining % 60).padStart(2, '0')}`, [timer.remaining]);
  const resetTimer = () => { window.clearInterval(interval.current); setTimer({ status: 'idle', phases: [], index: 0, remaining: 0, error: '' }); setAnnounce(''); };

  const startTimer = () => {
    if (timer.status === 'running') { window.clearInterval(interval.current); setTimer(current => ({ ...current, status: 'paused' })); return; }
    if (timer.status === 'paused') { setTimer(current => ({ ...current, status: 'running' })); return; }
    const rounds = numeric(values.timerRounds); const work = numeric(values.timerWork); const rest = numeric(values.timerRest); const breathing = values.timerMode === 'breathing';
    if (!Number.isInteger(rounds) || !inRange(rounds, 1, 30)) { setTimer(current => ({ ...current, error: `Enter whole ${breathing ? 'cycles' : 'rounds'} between 1 and 30.` })); return; }
    if (!breathing && (!Number.isInteger(work) || !inRange(work, 5, 600))) { setTimer(current => ({ ...current, error: 'Work time must be a whole number from 5 to 600 seconds.' })); return; }
    if (!breathing && (!Number.isInteger(rest) || !inRange(rest, 0, 600))) { setTimer(current => ({ ...current, error: 'Rest time must be a whole number from 0 to 600 seconds.' })); return; }
    const phases = buildTimerPhases({ mode: values.timerMode, rounds, work, rest, pattern: values.timerPattern });
    setAnnounce(phases[0].label); setTimer({ status: 'running', phases, index: 0, remaining: phases[0].seconds, error: '' });
  };

  return <AppShell active="Tools"><div className="page-intro"><p className="eyebrow">Small data, better decisions</p><h1>Your everyday <em>tools.</em></h1><p className="lede">Useful estimates and gentle targets — never a scorecard.</p></div>
    <div className="tools-grid">
      <article className="dark-card tool-card"><p className="eyebrow sun-text">A useful baseline</p><h2>Body check-in</h2><div className="inputs">
        <Field label="Height (In cm)"><input name="height" type="number" value={values.height} onChange={update}/></Field><Field label="Weight (In kg)"><input name="weight" type="number" value={values.weight} onChange={update}/></Field><Field label="Age (In years)"><input name="age" type="number" value={values.age} onChange={update}/></Field><Field label="Sex"><select name="sex" value={values.sex} onChange={update}><option value="male">Male</option><option value="female">Female</option></select></Field>
      </div><button className="sun-button" onClick={() => setBaseline(calculateBaseline(values))}>Calculate my baseline →</button>{baseline && <div className={`results${baseline.error ? ' is-error' : ''}`} role="status">{baseline.error ? <div><small>ERROR</small><b>{baseline.error}</b></div> : <><div><small>ESTIMATED BMI</small><b>{baseline.bmi.toFixed(1)}</b></div><div><small>DAILY ENERGY GUIDE</small><b>{baseline.calories.toLocaleString()}</b></div></>}</div>}</article>
      <article className="cream-card recommendation-card"><p className="eyebrow">A gentle nudge</p><h2>What suits you?</h2><p className="lede">Tell us a bit about your lifestyle and how much free time you typically have, and we’ll recommend an exercise or course that fits.</p><div className="recommendation-form"><Field label="Lifestyle"><select name="lifestyle" value={values.lifestyle} onChange={update}><option value="sedentary">Sedentary (desk-based)</option><option value="light">Lightly active</option><option value="active">Active</option><option value="very">Very active</option></select></Field><Field label="Free time per day"><select name="freeTime" value={values.freeTime} onChange={update}><option value="10">~10 minutes</option><option value="20">~20 minutes</option><option value="30">~30 minutes</option><option value="45">30+ minutes</option></select></Field><button className="outline-button" onClick={() => setRecommendation(recommendActivity(values.lifestyle, Number(values.freeTime)))}>Suggest for me</button>{recommendation && <div aria-live="polite"><strong>Hi {userName.split(/\s+/)[0]},</strong><div style={{ marginTop: 8 }}><b>{recommendation.title}</b><div style={{ color: 'var(--stone)', marginTop: 6 }}>{recommendation.reason}</div></div><div style={{ marginTop: 10 }}><Link to="/courses">View similar courses →</Link></div></div>}</div></article>
      <article className="cream-card goal-card"><p className="eyebrow">A weekly promise</p><h2>Set your goal.</h2><p>How many intentional movement moments would feel good this week?</p><div className="goal-buttons">{[1,2,3,4,5,6].map(value => <button type="button" key={value} className={Number(goal) === value ? 'selected' : ''} onClick={() => setGoal(String(value))}>{value}</button>)}</div><div className="goal-note"><b>{goal} moments</b> is your intention.<small>One good choice every 2 days.</small></div><button className="outline-button" onClick={() => { localStorage.setItem(goalKey(user?.email), goal); setSavedGoal(goal); }}> {savedGoal === goal ? 'Weekly goal saved' : 'Save my weekly goal'}</button></article>
    </div>
    <div className="section-heading more-tools-heading"><div><p className="eyebrow">A few more helpers</p><h2>More tools.</h2></div></div>
    <div className="extra-tools">
      <article className="cream-card extra-card"><p className="eyebrow">Stay topped up</p><h3>Water intake</h3><div className="extra-inputs"><Field label="Weight (kg)"><input name="waterWeight" type="number" value={values.waterWeight} onChange={update}/></Field><Field label="Exercise (min/day)"><input name="waterMinutes" type="number" value={values.waterMinutes} onChange={update}/></Field></div><button className="outline-button" onClick={() => { const weight = numeric(values.waterWeight), minutes = numeric(values.waterMinutes); setWater(!inRange(weight,25,300) ? { error: 'Enter a weight between 25 and 300 kg.' } : !inRange(minutes,0,300) ? { error: 'Enter exercise minutes between 0 and 300.' } : { ml: estimateWaterMl(weight,minutes) }); }}>Estimate my water</button>{water && <Result error={!!water.error}>{water.error || <><div><small>Daily target</small><b>{(water.ml / 1000).toFixed(1)} L</b></div><div><small>In glasses (250 ml)</small><b>{Math.round(water.ml / 250)}</b></div></>}</Result>}</article>
      <article className="cream-card extra-card"><p className="eyebrow">Know your strength</p><h3>One-rep max</h3><div className="extra-inputs"><Field label="Weight lifted (kg)"><input name="rmWeight" type="number" value={values.rmWeight} onChange={update}/></Field><Field label="Reps done (1–12)"><input name="rmReps" type="number" value={values.rmReps} onChange={update}/></Field></div><button className="outline-button" onClick={() => { const weight = numeric(values.rmWeight), reps = numeric(values.rmReps); setOneRep(!inRange(weight,1,500) ? { error: 'Enter a weight between 1 and 500 kg.' } : !Number.isInteger(reps) || !inRange(reps,1,12) ? { error: 'Enter whole reps between 1 and 12.' } : { max: estimateOneRepMax(weight,reps) }); }}>Estimate my max</button>{oneRep && <Result error={!!oneRep.error}>{oneRep.error || <><div><small>Estimated one-rep max</small><b>{Math.round(oneRep.max)} kg</b></div><ul className="percent-list">{[60,70,80,90].map(p => <li key={p}><span>{p}%</span><b>{Math.round(oneRep.max*p/100)} kg</b></li>)}</ul></>}</Result>}</article>
      <article className="cream-card extra-card"><p className="eyebrow">Balance your plate</p><h3>Macro split</h3><div className="extra-inputs"><Field label="Daily calories"><input name="macroCalories" type="number" value={values.macroCalories} onChange={update}/></Field><Field label="Goal"><select name="macroGoal" value={values.macroGoal} onChange={update}><option value="balanced">Balanced</option><option value="lose">Lose fat</option><option value="build">Build muscle</option></select></Field></div><button className="outline-button" onClick={() => { const calories = numeric(values.macroCalories); setMacros(!inRange(calories,1000,6000) ? { error: 'Enter calories between 1,000 and 6,000.' } : calculateMacros(calories,values.macroGoal)); }}>Split my macros</button>{macros && <Result error={!!macros.error}>{macros.error || <>{[['Protein',macros.protein,macros.split.protein],['Carbs',macros.carbs,macros.split.carbs],['Fat',macros.fat,macros.split.fat]].map(([label,grams,pct]) => <div key={label}><small>{label}</small><b>{grams} g <i>{Math.round(pct*100)}%</i></b></div>)}</>}</Result>}</article>
      <article className="dark-card extra-card timer-card"><p className="eyebrow sun-text">Keep the rhythm</p><h3>Session timer</h3><div className="extra-inputs"><Field label="Type"><select name="timerMode" value={values.timerMode} onChange={event => { update(event); resetTimer(); }}><option value="interval">Workout intervals</option><option value="breathing">Breathing</option></select></Field>{values.timerMode === 'breathing' && <Field label="Pattern"><select name="timerPattern" value={values.timerPattern} onChange={event => { update(event); resetTimer(); }}><option value="box">Box (4-4-4-4)</option><option value="478">Relax (4-7-8)</option><option value="calm">Calm (4-6)</option></select></Field>}{values.timerMode === 'interval' && <><Field label="Work (sec)"><input name="timerWork" type="number" value={values.timerWork} onChange={update}/></Field><Field label="Rest (sec)"><input name="timerRest" type="number" value={values.timerRest} onChange={update}/></Field></>}<Field label={values.timerMode === 'breathing' ? 'Cycles' : 'Rounds'}><input name="timerRounds" type="number" value={values.timerRounds} onChange={update}/></Field></div>{timer.error && <p className="timer-error form-error" role="alert">{timer.error}</p>}<div className="timer-face" role="timer" aria-label="Session timer"><b>{timer.status === 'idle' ? 'Ready' : timer.status === 'done' ? 'Done — well done!' : activePhase?.label}</b><span>{timeText}</span><small>{activePhase ? `${values.timerMode === 'breathing' ? 'Cycle' : 'Round'} ${activePhase.round} of ${lastRound}` : ''}</small></div><div className="timer-actions"><button className="sun-button" onClick={startTimer}>{timer.status === 'running' ? 'Pause' : timer.status === 'paused' ? 'Resume' : 'Start'}</button><button className="timer-reset" onClick={resetTimer}>Reset</button></div><p className="sr-only" aria-live="polite">{announce}</p></article>
    </div>
    <div className="note"><span>ⓘ</span><div><b>A note from your coach</b><p>Estimates are helpful for noticing patterns, but they can’t describe the whole you. Use these numbers to start a conversation — not to make a judgement.</p></div><Link to="/trainers">Talk it through →</Link></div>
  </AppShell>;
}
