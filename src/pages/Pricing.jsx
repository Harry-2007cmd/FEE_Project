import { useEffect, useState } from 'react';
import { plans } from '../data/pricing-data.js';
import { AppShell } from '../components/AppShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApp } from '../context/AppContext.jsx';

const emailFor = user => user?.email || localStorage.getItem('flexformUserEmail') || '';
const planKey = email => `flexform:${email || 'guest'}:plan`;
const readPlan = email => { try { const id = localStorage.getItem(planKey(email)); return plans.some(plan => plan.id === id) ? id : 'free'; } catch { return 'free'; } };
export default function Pricing() {
  const { user } = useAuth(); const { notify } = useApp(); const email = emailFor(user);
  const [selected, setSelected] = useState(() => readPlan(email));
  useEffect(() => setSelected(readPlan(email)), [email]);
  useEffect(() => { const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = '/legacy/pricing.css'; document.head.appendChild(link); return () => link.remove(); }, []);
  const choose = plan => { try { localStorage.setItem(planKey(email), plan.id); } catch {} setSelected(plan.id); notify(`You’re on the ${plan.name} plan. (Demo — no payment taken.)`); };
  return <AppShell><div className="page-intro"><p className="eyebrow">Simple, honest pricing</p><h1>Pick your <em>plan.</em></h1><p className="lede">Start free and move up when it feels right. Cancel any time.</p></div><div className="plan-grid">{plans.map(plan => { const current = selected === plan.id; return <article key={plan.id} className={`plan-card${plan.featured ? ' featured' : ''}${current ? ' current' : ''}`} aria-labelledby={`plan-${plan.id}`}>{plan.featured && <span className="plan-badge">Most popular</span>}<h2 id={`plan-${plan.id}`}>{plan.name}</h2><p className="plan-tagline">{plan.tagline}</p><p className="plan-price"><b>{plan.price ? `$${plan.price}` : '$0'}</b><span>{plan.price ? '/ month' : 'forever'}</span></p><ul className="plan-features">{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul><button type="button" className="plan-button" disabled={current} onClick={() => choose(plan)}>{current ? '✓ Your plan' : `Choose ${plan.name}`}</button></article>; })}</div><p className="plan-note">Demo only — no payment is taken and plans are not enforced.</p></AppShell>;
}
