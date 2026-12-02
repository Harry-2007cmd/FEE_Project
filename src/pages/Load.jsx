import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/load.css';
export default function Load() {
  const navigate = useNavigate();
  useEffect(() => { try { sessionStorage.setItem('flexformSplashSeen','true'); } catch {} const timer = window.setTimeout(() => navigate('/',{replace:true}),1600); return () => window.clearTimeout(timer); },[navigate]);
  return <main className="load-screen"><section className="loader-card"><Link className="brand" to="/"><span className="brand-mark">⌁</span><b>flexform<span>.</span></b></Link><p className="load-eyebrow">A little room to begin</p><h1>Start your rhythm.</h1><p className="loader-tagline">A thoughtful space for movement, coaching, and habits that fit your life.</p><div className="loader-wrap"><span>Getting things ready</span><span className="loader-bar" aria-hidden="true"><i/></span></div></section></main>;
}
