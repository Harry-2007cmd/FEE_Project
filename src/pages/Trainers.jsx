import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { trainers } from '../data/trainers-data.js';
import { AppShell } from '../components/AppShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApp } from '../context/AppContext.jsx';
import { bookCoach, getCoaches } from '../services/mockApi.js';
import { coachSlug, readCoachSet, saveCoachSet } from '../utils/coach.js';

const PAGE_SIZE = 8;
const specialties = ['All coaches', 'Strength', 'Performance', 'Mindful movement', 'Nutrition'];
const userKeyEmail = user => user?.email || localStorage.getItem('flexformUserEmail') || '';
const delay = ms => new Promise(resolve => window.setTimeout(resolve, ms));

export default function Trainers() {
  const { user } = useAuth(); const { notify } = useApp(); const location = useLocation();
  const [coachList, setCoachList] = useState([]); const [loading, setLoading] = useState(true); const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState(''); const [specialty, setSpecialty] = useState('All coaches'); const [availability, setAvailability] = useState('any'); const [page, setPage] = useState(1);
  const [saved, setSaved] = useState(() => readCoachSet(userKeyEmail(user), 'savedCoaches')); const [booked, setBooked] = useState(() => readCoachSet(userKeyEmail(user), 'bookedCoaches'));
  const [booking, setBooking] = useState(''); const [chat, setChat] = useState(null); const [chatInput, setChatInput] = useState(''); const [match, setMatch] = useState({ goal: '', time: '' });
  const dialogRef = useRef(null); const chatBottom = useRef(null);

  const load = useCallback(async () => {
    setLoading(true); setLoadError('');
    try { setCoachList(await getCoaches()); }
    catch (error) { setLoadError(error.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const email = userKeyEmail(user); setSaved(readCoachSet(email, 'savedCoaches')); setBooked(readCoachSet(email, 'bookedCoaches')); }, [user?.email]);
  useEffect(() => { chatBottom.current?.scrollIntoView({ block: 'nearest' }); }, [chat?.messages]);
  useEffect(() => {
    const requested = new URLSearchParams(location.search).get('chat');
    if (requested && coachList.some(coach => coach.name === requested)) openChat(requested);
  }, [location.search, coachList]);

  const filtered = useMemo(() => coachList.filter(coach =>
    (specialty === 'All coaches' || coach.specialty === specialty) &&
    (availability === 'any' || availability === 'week' || coach.availability === 'today') &&
    (coach.name.toLowerCase().includes(search.toLowerCase()) || coach.role.toLowerCase().includes(search.toLowerCase()))
  ), [coachList, specialty, availability, search]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageCoaches = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);

  function openChat(name) {
    const coach = coachList.find(item => item.name === name); if (!coach) return;
    setChat(current => current?.coach.name === coach.name ? current : { coach, messages: [{ text: coach.greeting.replace('{user}', (user?.name || localStorage.getItem('flexformUserName') || 'Friend').split(/\s+/)[0]), fromUser: false }] });
    setChatInput('');
  }
  const replyFor = (coach, text) => {
    const lower = text.toLowerCase(); const prompt = coach.prompts.find(item => item.keywords.some(keyword => lower.includes(keyword)));
    return prompt ? prompt.answer : coach.fallback;
  };
  async function sendMessage(text, answer) {
    if (!chat || !text.trim()) return;
    const coach = chat.coach;
    setChat(current => ({ ...current, messages: [...current.messages, { text, fromUser: true }] }));
    await delay(700);
    setChat(current => current?.coach.name === coach.name ? { ...current, messages: [...current.messages, { text: answer, fromUser: false }] } : current);
  }
  function applyMatch(event) {
    event.preventDefault();
    const { goal, time } = match;
    const matches = coachList.filter(coach => coach.specialty === goal && (time === 'week' || coach.availability === 'today')).length;
    const nextAvailability = time === 'today' && matches === 0 ? 'week' : time;
    setSearch(''); setAvailability(nextAvailability); setSpecialty(goal); setPage(1); dialogRef.current?.close();
    notify(time === 'today' && matches === 0 ? `No ${goal.toLowerCase()} coach is free today. Showing coaches free this week.` : `${matches} ${goal.toLowerCase()} coaches match you.`);
  }
  function toggleSaved(name) {
    const next = new Set(saved); next.has(name) ? next.delete(name) : next.add(name);
    setSaved(next); saveCoachSet(userKeyEmail(user), 'savedCoaches', next); notify(next.has(name) ? 'Saved to your coaches' : 'Removed from your coaches');
  }
  async function requestBooking(name) {
    if (booked.has(name) || booking) return;
    setBooking(name);
    try { await bookCoach(name); const next = new Set(booked).add(name); setBooked(next); saveCoachSet(userKeyEmail(user), 'bookedCoaches', next); notify(`Session request sent to ${name}`); }
    catch (error) { notify(`${error.message} Please try again.`); }
    finally { setBooking(''); }
  }

  useEffect(() => {
    const stylesheet = document.createElement('link'); stylesheet.rel = 'stylesheet'; stylesheet.href = '/legacy/trainers.css'; stylesheet.dataset.reactPage = 'trainers'; document.head.appendChild(stylesheet);
    return () => stylesheet.remove();
  }, []);

  return <AppShell active="Find a coach"><div className="page-intro split"><div><p className="eyebrow">The right support changes everything</p><h1>Find your <em>person.</em></h1><p className="lede">Vetted coaches who meet you where you are, then help you go further.</p></div><div className="rhythm-pill">♧ <b>20 coaches</b> in the flexform circle</div></div>
    <div className="filter-box"><input type="search" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} placeholder="⌕  Search by name or focus..."/><div className="filters">{specialties.map(item => <button key={item} className={`filter${specialty === item ? ' active' : ''}`} onClick={() => { setSpecialty(item); setPage(1); }}>{item}</button>)}</div><select value={availability} onChange={event => { setAvailability(event.target.value); setPage(1); }}><option value="any">Any time</option><option value="today">Available today</option><option value="week">Available this week</option></select><small>{loading ? 'Loading coaches…' : loadError ? 'Coaches could not be loaded' : `${filtered.length} ${filtered.length === 1 ? 'coach matches' : 'coaches match'} your search${totalPages > 1 ? ` · showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, filtered.length)}` : ''}`}</small></div>
    {loading ? <div className="cream-card" role="status"><h2>Loading coaches…</h2></div> : loadError ? <div className="cream-card" role="alert"><h2>{loadError}</h2><button className="sun-button" onClick={load}>Try again</button></div> : <div className="trainer-grid">{pageCoaches.length ? pageCoaches.map(coach => <article className="trainer-card" key={coach.name}><div className="card-top"><span className={`avatar ${coach.tone}`}>{coach.initials}</span><button type="button" className="icon-button save" onClick={() => toggleSaved(coach.name)} aria-pressed={saved.has(coach.name)} aria-label={`Save ${coach.name}`} style={saved.has(coach.name) ? { color: 'var(--coral)' } : undefined}>{saved.has(coach.name) ? '♥' : '♡'}</button></div><h3>{coach.name}</h3><p>{coach.role}</p><div className="tags">{coach.tags.map(tag => <span key={tag}>{tag}</span>)}</div><Link className="profile-link" to={`/coach.html?id=${coachSlug(coach.name)}`} aria-label={`View ${coach.name}’s profile`}>View profile →</Link><div className="rating">★ {coach.rating} <span>● {coach.availability === 'today' ? 'Available today' : 'Available this week'}</span></div><button className={`book-button${booked.has(coach.name) ? ' booked' : ''}`} disabled={booking === coach.name} onClick={() => requestBooking(coach.name)}>{booking === coach.name ? 'Sending…' : booked.has(coach.name) ? '✓ Request sent' : 'Book a session'}</button><button className="outline-button chat-button" onClick={() => openChat(coach.name)}>Chat with {coach.name.split(' ')[0]}</button></article>) : <div className="cream-card"><h2>No one by that name yet.</h2><button className="sun-button" onClick={() => { setSearch(''); setAvailability('any'); setSpecialty('All coaches'); }}>Reset filters</button></div>}</div>}
    {!loading && !loadError && totalPages > 1 && <nav className="pagination" aria-label="Coach pages"><button className="page-button" disabled={page === 1} onClick={() => setPage(page - 1)}>←</button>{Array.from({ length: totalPages }, (_, index) => index + 1).map(value => <button key={value} className={`page-button${page === value ? ' active' : ''}`} aria-current={page === value ? 'page' : undefined} onClick={() => setPage(value)}>{value}</button>)}<button className="page-button" disabled={page === totalPages} onClick={() => setPage(page + 1)}>→</button></nav>}
    <div className="match-banner"><div><p className="eyebrow sun-text">Not sure where to start?</p><h2>Take the guesswork out of your first step.</h2><p>Tell us what you want to feel more of. We’ll point you to a coach who gets it.</p><button className="sun-button" onClick={() => { setMatch({ goal: '', time: '' }); dialogRef.current?.showModal(); }}>Find my match →</button></div><div className="abstract-photo"><span>MOVE IN YOUR OWN WAY</span></div></div>
    <dialog ref={dialogRef} className="match-dialog" onClick={event => { if (event.target === dialogRef.current) dialogRef.current.close(); }}><form onSubmit={applyMatch}><h2>Find your match</h2><p className="match-sub">Two quick questions and we'll filter the coaches for you.</p><fieldset><legend>What do you want to feel more of?</legend>{[['Strength','Stronger'],['Performance','Faster & fitter'],['Mindful movement','Calmer & more flexible'],['Nutrition','Better about food']].map(([value,label]) => <label key={value}><input type="radio" name="goal" value={value} required checked={match.goal === value} onChange={() => setMatch(current => ({ ...current, goal: value }))}/><span>{label}</span></label>)}</fieldset><fieldset><legend>When would you like to start?</legend>{[['today','Today'],['week','This week']].map(([value,label]) => <label key={value}><input type="radio" name="time" value={value} required checked={match.time === value} onChange={() => setMatch(current => ({ ...current, time: value }))}/><span>{label}</span></label>)}</fieldset><div className="match-actions"><button type="button" className="outline-button" onClick={() => dialogRef.current?.close()}>Cancel</button><button type="submit" className="sun-button">Show my coaches →</button></div></form></dialog>
    {chat && <section className="chat" aria-label={`Chat with ${chat.coach.name}`}><div className="chat-head"><span className={`avatar ${chat.coach.tone}`}>{chat.coach.initials}</span><div><b>{chat.coach.name}</b><small>Usually replies in 10 min</small></div><button type="button" onClick={() => setChat(null)} aria-label="Close chat">×</button></div><div className="chat-body" aria-live="polite">{chat.messages.map((message,index) => <p key={`${index}-${message.fromUser}`} className={message.fromUser ? 'from-user' : ''}>{message.text}</p>)}<div ref={chatBottom}/></div><div className="chat-prompts" aria-label="Suggested questions">{chat.coach.prompts.map((prompt,index) => <button key={prompt.question} className="chat-prompt" onClick={() => sendMessage(prompt.question,prompt.answer)}>{prompt.question}</button>)}</div><form onSubmit={event => { event.preventDefault(); const text = chatInput.trim(); if (text) { setChatInput(''); sendMessage(text,replyFor(chat.coach,text)); } }}><input value={chatInput} onChange={event => setChatInput(event.target.value)} placeholder="Write a note..."/><button aria-label="Send message">→</button></form></section>}
  </AppShell>;
}
