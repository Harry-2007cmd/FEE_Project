# flexform React

React and Vite application for the flexform fitness and coaching site. React Router supports clean routes and the original `.html` URLs, including their query parameters. The original mock data, CSS design system, localStorage keys, and authentication rules are retained.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Create and preview a production build with `npm run build` and `npm run preview`.

## Routes and features

Home, trainers, coach profiles, courses, course details, lessons, tools, planner, profile, pricing, login, and signup are React pages. Page interactions use React state, effects, contexts, and event handlers. Authentication retains the original Web Crypto hashing, email verification simulation, remember-me sessions, and login lockout. All user data remains in localStorage and scoped by user email.

## Project layout

- `src/pages/`: routed page components.
- `src/components/`: shared application shell and reusable UI.
- `src/context/`: auth, theme, and app state providers.
- `src/services/`: asynchronous mock coach/course operations; `auth.js` retains the authentication storage and verification rules as a React-imported service module.
- `src/utils/`: storage, calculations, planner, progress, and account helpers.
- Root `*-data.js` modules: original mock catalogues and content, imported by React pages.
- `public/legacy/`: original CSS files, retained to preserve the established design system.

This is a frontend-only application. Authentication, verification email, booking, and coach chat are simulated in the browser; no backend or external service is used. `requirements.txt` documents that no Python dependencies are needed.
