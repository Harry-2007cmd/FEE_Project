import { useEffect } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { NotFound } from './pages/NotFound.jsx';
import Tools from './pages/Tools.jsx';
import Trainers from './pages/Trainers.jsx';
import Courses from './pages/Courses.jsx';
import CourseDetails from './pages/CourseDetails.jsx';
import Lesson from './pages/Lesson.jsx';
import Pricing from './pages/Pricing.jsx';
import Planner from './pages/Planner.jsx';
import { Login, Signup } from './pages/AuthPages.jsx';
import CoachDetails from './pages/CoachDetails.jsx';
import Home from './pages/Home.jsx';
import Profile from './pages/Profile.jsx';
import Load from './pages/Load.jsx';

const pages = {
  '/': ['index.html', 'home'], '/index.html': ['index.html', 'home'], '/trainers': ['trainers.html', 'trainers'], '/trainers.html': ['trainers.html', 'trainers'],
  '/coaches': ['trainers.html', 'trainers'], '/coach': ['coach.html', 'coach'], '/coach.html': ['coach.html', 'coach'],
  '/courses': ['courses.html', 'courses'], '/courses.html': ['courses.html', 'courses'], '/course': ['course.html', 'course'], '/course.html': ['course.html', 'course'],
  '/lesson': ['lesson.html', 'lesson'], '/lesson.html': ['lesson.html', 'lesson'], '/tools': ['tools.html', 'tools'], '/tools.html': ['tools.html', 'tools'],
  '/planner': ['planner.html', 'planner'], '/planner.html': ['planner.html', 'planner'], '/profile': ['profile.html', 'profile'], '/profile.html': ['profile.html', 'profile'],
  '/pricing': ['pricing.html', 'pricing'], '/pricing.html': ['pricing.html', 'pricing'], '/login': ['login.html', 'login'], '/login.html': ['login.html', 'login'],
  '/signup': ['signup.html', 'signup'], '/signup.html': ['signup.html', 'signup'], '/load': ['load.html', 'load'], '/load.html': ['load.html', 'load'],
};
const routePath = path => path.replace(/\/$/, '') || '/';

function Shell({ children }) {
  const navigate = useNavigate();
  useEffect(() => {
    const handle = event => {
      const anchor = event.target.closest?.('a[href]');
      if (!anchor || anchor.target || anchor.hasAttribute('download')) return;
      let url; try { url = new URL(anchor.href, location.href); } catch { return; }
      if (url.origin !== location.origin || !pages[routePath(url.pathname)]) return;
      event.preventDefault(); navigate(`${url.pathname}${url.search}${url.hash}`);
    };
    document.addEventListener('click', handle);
    return () => document.removeEventListener('click', handle);
  }, [navigate]);
  return children;
}

function PageRoute() {
  const location = useLocation(); const route = routePath(location.pathname); const mapping = pages[route];
  if (!mapping) return <NotFound />;
  const [, page] = mapping;
  if (page === 'tools') return <Tools />;
  if (page === 'trainers') return <Trainers />;
  if (page === 'courses') return <Courses />;
  if (page === 'course') return <CourseDetails />;
  if (page === 'lesson') return <Lesson />;
  if (page === 'pricing') return <Pricing />;
  if (page === 'planner') return <Planner />;
  if (page === 'login') return <Login />;
  if (page === 'signup') return <Signup />;
  if (page === 'coach') return <CoachDetails />;
  if (page === 'home') return <Home />;
  if (page === 'profile') return <Profile />;
  if (page === 'load') return <Load />;
  return <NotFound />;
}

export default function App() {
  return <Shell><Routes><Route path="*" element={<PageRoute />} /><Route path="/404" element={<NotFound />} /><Route path="/start" element={<Navigate to="/" replace />} /></Routes></Shell>;
}
