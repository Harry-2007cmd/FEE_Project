import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useApp } from '../context/AppContext.jsx';

const auth = () => window.flexformAuth;
const allowedReturns = { 'index.html': '/', 'trainers.html': '/trainers', 'courses.html': '/courses', 'tools.html': '/tools', 'profile.html': '/profile', 'planner.html': '/planner', 'pricing.html': '/pricing' };
const safeReturn = search => allowedReturns[new URLSearchParams(search).get('return')] || '/';
const wait = ms => new Promise(resolve => window.setTimeout(resolve, ms));
function AuthFrame({ children }) {
  useEffect(() => { const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = '/legacy/auth.css'; document.head.appendChild(link); return () => link.remove(); }, []);
  return <div className="app"><main id="pages"><section className="page active auth-page"><div className="auth-wrap"><Link className="brand" to="/"><span className="brand-mark">⌁</span><b>flexform<span>.</span></b></Link>{children}</div></section></main></div>;
}
function FieldError({ children }) { return <p className="field-error">{children || ''}</p>; }

export function Login() {
  const location = useLocation(); const navigate = useNavigate(); const { setUser } = useAuth();
  const [values, setValues] = useState({ email: '', password: '', remember: false }); const [errors, setErrors] = useState({}); const [formError, setFormError] = useState(''); const [busy, setBusy] = useState(false); const [showPassword, setShowPassword] = useState(false); const [lockedSeconds, setLockedSeconds] = useState(0);
  const returnTo = safeReturn(location.search);
  useEffect(() => {
    let active = true;
    auth().ready.then(() => { if (active && auth().isLoggedIn()) navigate(returnTo, { replace: true }); });
    return () => { active = false; };
  }, [navigate, returnTo]);
  useEffect(() => {
    const email = values.email;
    const tick = () => setLockedSeconds(auth().lockSeconds(email));
    tick(); const timer = window.setInterval(tick, 500); return () => window.clearInterval(timer);
  }, [values.email]);
  const update = event => { const { name, value, checked, type } = event.target; setValues(current => ({ ...current, [name]: type === 'checkbox' ? checked : value })); setErrors(current => ({ ...current, [name]: '' })); if (name === 'email') setFormError(''); };
  const submit = async event => {
    event.preventDefault(); setErrors({}); setFormError('');
    const locked = auth().lockSeconds(values.email);
    if (locked) { setLockedSeconds(locked); setFormError(`Too many failed attempts. Try again in ${locked}s.`); return; }
    setBusy(true); await wait(600);
    const result = await auth().login(values);
    setBusy(false);
    if (result.ok) { setUser({ name: result.account.name, email: result.account.email }); navigate(returnTo, { replace: true }); return; }
    if (result.needsVerification) { navigate('/signup?verify=1', { replace: true }); return; }
    if (result.errors) { setErrors(result.errors); return; }
    if (result.locked) setLockedSeconds(result.secondsLeft || auth().lockSeconds(values.email));
    setFormError(result.error); setValues(current => ({ ...current, password: '' }));
  };
  return <AuthFrame><p className="eyebrow">Welcome back</p><h1>Let’s pick up where you left off.</h1><p className="lede">Sign in to see your plan, upcoming sessions and little wins.</p><form className="auth-form" onSubmit={submit} noValidate><p className={`form-error${formError ? '' : ' hidden'}`} role="alert">{lockedSeconds ? `Too many failed attempts. Try again in ${lockedSeconds}s.` : formError}</p><div className="field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" autoComplete="username" placeholder="you@example.com" value={values.email} aria-invalid={Boolean(errors.email)} onChange={update} onBlur={() => values.email && setErrors(current => ({ ...current, email: auth().validateEmail(values.email) }))}/><FieldError>{errors.email}</FieldError></div><div className="field"><label htmlFor="password">Password</label><div className="password-field"><input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Your password" value={values.password} aria-invalid={Boolean(errors.password)} onChange={update}/><button className="toggle-password" type="button" onClick={() => setShowPassword(value => !value)} aria-pressed={showPassword} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button></div><FieldError>{errors.password}</FieldError></div><label className="check-row" htmlFor="remember"><input id="remember" name="remember" type="checkbox" checked={values.remember} onChange={update}/><span>Remember me for 30 days</span></label><button className="action-button" type="submit" disabled={busy || lockedSeconds > 0} aria-busy={busy}>{busy ? 'Signing in…' : 'Sign me in →'}</button></form><p className="auth-switch">New to flexform? <Link to="/signup">Create an account</Link></p><aside className="demo-hint" aria-label="Demo account"><p><b>Demo account</b> · demo@flexform.com / Demo1234</p><button className="link-button" type="button" onClick={() => { setValues(current => ({ ...current, email: auth().config.demo.email, password: auth().config.demo.password })); setErrors({}); setFormError(''); }}>Fill it in</button></aside></AuthFrame>;
}

export function Signup() {
  const location = useLocation(); const navigate = useNavigate(); const { setUser } = useAuth(); const { notify } = useApp();
  const [values, setValues] = useState({ name: '', email: '', password: '', confirm: '' }); const [errors, setErrors] = useState({}); const [formError, setFormError] = useState(''); const [step, setStep] = useState('signup'); const [verifyEmail, setVerifyEmail] = useState(''); const [code, setCode] = useState(''); const [busy, setBusy] = useState(false); const [visible, setVisible] = useState({}); const [cooldown, setCooldown] = useState(0);
  const checks = useMemo(() => auth().passwordChecks(values.password), [values.password]); const strength = useMemo(() => auth().passwordStrength(values.password), [values.password]);
  const refreshInbox = () => { const inbox = auth().getInbox(verifyEmail).slice(0,3); return inbox; };
  const [mail, setMail] = useState([]);
  useEffect(() => {
    let active = true;
    auth().ready.then(() => {
      if (!active) return;
      if (auth().isLoggedIn()) { navigate('/', { replace: true }); return; }
      const pending = auth().pendingEmail(); const account = pending && auth().getAccount(pending);
      if (account && !account.verified) { setVerifyEmail(pending); setStep('verify'); setMail(auth().getInbox(pending).slice(0,3)); }
      else auth().clearPendingEmail();
    });
    return () => { active = false; };
  }, [navigate]);
  useEffect(() => { if (step !== 'verify' || !verifyEmail) return undefined; const update = () => setCooldown(auth().resendWaitSeconds(verifyEmail)); update(); const interval = window.setInterval(update,500); return () => window.clearInterval(interval); }, [step,verifyEmail]);
  useEffect(() => { const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = '/legacy/auth.css'; document.head.appendChild(link); return () => link.remove(); }, []);
  function update(event) { const { name, value } = event.target; setValues(current => ({ ...current, [name]: value })); setErrors(current => ({ ...current, [name]: '' })); setFormError(''); }
  async function createAccount(event) {
    event.preventDefault(); setErrors({}); setFormError(''); setBusy(true); await wait(700);
    const result = await auth().register(values); setBusy(false);
    if (!result.ok) { setErrors(result.errors); return; }
    setVerifyEmail(result.email); setMail(auth().getInbox(result.email).slice(0,3)); setCode(''); setStep('verify');
  }
  async function verify(event) {
    event.preventDefault(); setErrors({}); setFormError(''); setBusy(true); await wait(500);
    const result = auth().verifyCode(verifyEmail, code); setBusy(false);
    if (!result.ok) { setErrors({ code: result.error }); return; }
    auth().signInVerified(verifyEmail, false); const current = auth().currentUser(); setUser(current); navigate('/', { replace: true });
  }
  function resend() {
    const result = auth().sendVerificationCode(verifyEmail);
    if (!result.ok) { setFormError(result.error); return; }
    setErrors({}); setFormError(''); setCode(''); setMail(refreshInbox()); notify('A new verification code was sent to your demo inbox.');
  }
  function changeEmail() { auth().clearPendingEmail(); setStep('signup'); setVerifyEmail(''); setCode(''); }
  const togglePassword = name => setVisible(current => ({ ...current, [name]: !current[name] }));
  return <AuthFrame>{step === 'signup' ? <><p className="eyebrow">Start with one good choice</p><h1>Make room for feeling good.</h1><p className="lede">Your coaches, courses and progress — all in one calm place.</p><form className="auth-form" onSubmit={createAccount} noValidate><p className={`form-error${formError ? '' : ' hidden'}`} role="alert">{formError}</p><div className="field"><label htmlFor="name">Your name</label><input id="name" name="name" autoComplete="name" placeholder="Alex Lee" maxLength={60} value={values.name} aria-invalid={Boolean(errors.name)} onChange={update} onBlur={() => values.name && setErrors(current => ({ ...current, name: auth().validateName(values.name) }))}/><FieldError>{errors.name}</FieldError></div><div className="field"><label htmlFor="signup-email">Email address</label><input id="signup-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={values.email} aria-invalid={Boolean(errors.email)} onChange={update} onBlur={() => values.email && setErrors(current => ({ ...current, email: auth().validateEmail(values.email) }))}/><FieldError>{errors.email}</FieldError></div><div className="field"><label htmlFor="signup-password">Password</label><div className="password-field"><input id="signup-password" name="password" type={visible.password ? 'text' : 'password'} autoComplete="new-password" placeholder="Create a password" value={values.password} aria-invalid={Boolean(errors.password)} onChange={update}/><button className="toggle-password" type="button" onClick={() => togglePassword('password')}>{visible.password ? 'Hide' : 'Show'}</button></div><div className="strength" data-score={strength.score} aria-live="polite"><div className="strength-bars"><i/><i/><i/><i/></div><span className="strength-label">{strength.label ? `Strength: ${strength.label}` : ''}</span></div><ul className="password-rules">{[['length','At least 8 characters'],['upper','One uppercase letter'],['lower','One lowercase letter'],['number','One number']].map(([rule,label]) => <li key={rule} className={checks[rule] ? 'met' : ''}>{label}</li>)}</ul><FieldError>{errors.password}</FieldError></div><div className="field"><label htmlFor="confirm">Confirm password</label><div className="password-field"><input id="confirm" name="confirm" type={visible.confirm ? 'text' : 'password'} autoComplete="new-password" placeholder="Repeat your password" value={values.confirm} aria-invalid={Boolean(errors.confirm)} onChange={update}/><button className="toggle-password" type="button" onClick={() => togglePassword('confirm')}>{visible.confirm ? 'Hide' : 'Show'}</button></div><FieldError>{errors.confirm}</FieldError></div><button className="action-button" type="submit" disabled={busy} aria-busy={busy}>{busy ? 'Creating your space…' : 'Create my space →'}</button></form><p className="auth-switch">Already have a space? <Link to="/login">Sign in</Link></p></> : <><p className="eyebrow">Check your inbox</p><h1>Verify your email.</h1><p className="lede">We sent a 6-digit code to <b>{verifyEmail}</b>. It expires in 10 minutes.</p><form className="auth-form" onSubmit={verify} noValidate><p className={`form-error${formError ? '' : ' hidden'}`} role="alert">{formError}</p><div className="field"><label htmlFor="code">Verification code</label><input id="code" name="code" className="code-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" value={code} aria-invalid={Boolean(errors.code)} onChange={event => { setCode(event.target.value.replace(/\D/g,'').slice(0,6)); setErrors({}); }}/><FieldError>{errors.code}</FieldError></div><button className="action-button" type="submit" disabled={busy} aria-busy={busy}>{busy ? 'Verifying…' : 'Verify and continue →'}</button></form><p className="auth-switch verify-actions"><button className="link-button" type="button" disabled={cooldown > 0} onClick={resend}>{cooldown > 0 ? `Resend code (${cooldown}s)` : 'Resend code'}</button><span aria-hidden="true">·</span><button className="link-button" type="button" onClick={changeEmail}>Use a different email</button></p><aside className="demo-inbox" aria-labelledby="inboxTitle"><h2 id="inboxTitle">Demo inbox</h2><p className="demo-inbox-note">No real email is sent. This box stands in for your email app.</p><ul className="demo-inbox-list">{mail.map((item,index) => <li className="mail" key={`${item.sentAt}-${index}`}><p className="mail-meta">{item.from} · {new Date(item.sentAt).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}</p><p className="mail-subject">{item.subject}</p><p className="mail-body">{item.body.includes(item.code) ? <>{item.body.split(item.code)[0]}<strong className="mail-code">{item.code}</strong>{item.body.split(item.code).slice(1).join(item.code)}</> : item.body}</p></li>)}</ul></aside></>}</AuthFrame>;
}
