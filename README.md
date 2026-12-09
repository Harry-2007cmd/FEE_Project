# flexform.

A warm, editorial wellness and coaching website. Browse coaches, try short courses, use simple health tools and keep a personal profile.

This branch (`React`) is the **React port** of the original vanilla HTML/CSS/JS site. The goal is parity with the original: same behaviour, layout, copy, storage keys and theming. The untouched originals are kept in [`public/legacy/`](public/legacy) for reference (served at `/legacy/...`), and the original site is live at <https://fee-project-mu.vercel.app/>.

> **This is a frontend-only project.** There is no backend, database or real authentication. Everything that looks like data (coaches, courses, workout history, schedule) is **mock data** in the JavaScript files, and accounts, sign-in and email verification are **simulated in the browser** with `localStorage` (see [Authentication](#authentication-mock)).

---

## Table of contents

1. [Quick start](#quick-start)
2. [Tech stack](#tech-stack)
3. [Project structure](#project-structure)
4. [Routes and pages](#routes-and-pages)
5. [How it works](#how-it-works)
6. [Styling and CSS scoping](#styling-and-css-scoping)
7. [Mock data](#mock-data)
8. [localStorage keys](#localstorage-keys)
9. [Design system](#design-system)
10. [Responsive behaviour](#responsive-behaviour)
11. [Accessibility](#accessibility)
12. [Testing](#testing)
13. [Deployment](#deployment)
14. [Common tasks](#common-tasks)
15. [Known limitations](#known-limitations)

---

## Quick start

Requires Node.js 18 or newer.

```bash
npm install
npm run dev       # Vite dev server on http://localhost:5173
```

| Script               | What it does                                                        |
| -------------------- | ------------------------------------------------------------------- |
| `npm run dev`        | Start the dev server (also `npm start`)                             |
| `npm run build`      | Production build into `dist/`                                       |
| `npm run preview`    | Serve the production build locally                                  |
| `npm test`           | Run the Vitest suite once                                           |
| `npm run scope-css`  | Regenerate `src/styles/*.css` from `public/legacy/*.css`            |

Fonts load from Google Fonts, so the first load needs an internet connection. Without it, the browser falls back to system fonts. The app starts at `/`; visit `/load` for the splash screen.

---

## Tech stack

| Area      | Choice                                                                          |
| --------- | ------------------------------------------------------------------------------- |
| UI        | React 18 (function components and hooks), rendered in `StrictMode`              |
| Routing   | React Router v7 (`BrowserRouter`, nested routes with an `<Outlet/>` app shell)   |
| Build     | Vite 6 with `@vitejs/plugin-react`                                              |
| Styling   | Plain CSS with custom properties, no preprocessor or framework                  |
| Fonts     | Space Grotesk (headings) and DM Sans (body) from Google Fonts                   |
| State     | React context for auth, `localStorage` / `sessionStorage` for everything else   |
| Tests     | Vitest + jsdom + Testing Library                                                |
| Hosting   | Vercel (`vercel.json` rewrites every path to `index.html` for client routing)   |

---

## Project structure

```text
.
├── index.html               Vite entry; sets data-theme before first paint
├── vite.config.js           Vite + Vitest config (base "/")
├── vercel.json              SPA rewrite
├── scripts/scope-css.mjs    Generates the scoped page stylesheets
├── public/legacy/           Untouched original HTML/CSS/JS (reference only)
└── src/
    ├── main.jsx             Router, providers and the ordered stylesheet imports
    ├── context/
    │   └── AuthContext.jsx  useAuth(): user, loading, refresh(), logout()
    ├── pages/               One component per route
    │   ├── Load.jsx         Splash screen (/load)
    │   ├── Home.jsx         Today: guest or member view
    │   ├── Trainers.jsx     Find a coach
    │   ├── Coach.jsx        Coach profile
    │   ├── Courses.jsx      Course list
    │   ├── CourseDetail.jsx Course detail
    │   ├── Lesson.jsx       Lesson player
    │   ├── Planner.jsx      Weekly planner (members only)
    │   ├── Profile.jsx      My progress (members only)
    │   ├── Tools.jsx        Body check-in, recommender, goal, water, 1RM, macros, timer
    │   ├── Pricing.jsx      Plans
    │   ├── Login.jsx / Signup.jsx
    │   └── NotFound.jsx
    ├── components/
    │   ├── ProtectedRoute.jsx
    │   ├── layout/          AppShell, Sidebar, Topbar, MobileNav, Footer, Toast
    │   ├── home/            GuestHome, MemberHome
    │   └── trainers/        TrainerCard, ChatPanel, MatchDialog
    ├── data/                MOCK DATA (coaches, courses, lessons, plans, planner, notifications)
    ├── lib/                 Ported logic from the original scripts
    │   ├── auth.js          Simulated accounts, hashing, verification, lockout, sessions
    │   ├── auth-ui-utils.js Form helpers and the allow-listed return page
    │   ├── activity-store.js Per-user planner, lesson progress and weight log + stats
    │   ├── course-store.js  Per-user enrolled/started courses, price formatting
    │   ├── user-store.js    Mock per-email user records
    │   ├── mock-api.js      Promise-based getCourses() / getCoaches()
    │   ├── tools-math.js    Pure maths for the Tools page
    │   ├── theme.js         Light/dark theme
    │   ├── common.js        window.flexform data helpers
    │   ├── nav.js           Route -> page key and highlighted nav section
    │   ├── utils.js         escapeHtml and friends
    │   └── data-loader.js   Wires the legacy window.* globals (imported once in main.jsx)
    ├── styles/              Generated page stylesheets (see Styling) + styles.css (global)
    └── test/                Vitest setup and tests
```

---

## Routes and pages

| Route                | Page          | Access          |
| -------------------- | ------------- | --------------- |
| `/load`              | Splash        | Everyone        |
| `/`                  | Today         | Everyone (guest or member view) |
| `/trainers`          | Find a coach  | Everyone        |
| `/coach?id=<slug>`   | Coach profile | Everyone        |
| `/courses`           | Courses       | Everyone        |
| `/course?id=<slug>`  | Course detail | Everyone        |
| `/lesson?course=<id>&n=<number>` | Lesson player | Enrolled members |
| `/tools`             | Tools         | Everyone        |
| `/pricing`           | Plans         | Everyone        |
| `/planner`           | Weekly planner | Members (guests are redirected to login) |
| `/profile`           | My progress   | Members (guests are redirected to login) |
| `/login`, `/signup`  | Simulated sign in / sign up | Everyone (signed-in users are redirected away) |
| anything else        | Not found     | Everyone        |

Pages inside the app shell share the sidebar, top bar, bottom nav and footer (`AppShell`). `/load`, `/login` and `/signup` render on their own, as in the original.

### `/load` — splash
Shows a loader and redirects to `/` after about 1.6 seconds, setting `flexformSplashSeen` in `sessionStorage` so it shows once per browser tab session. The home page has its own loader for direct visits and skips it if the splash was already shown in this tab.

### `/` — Today
Two views, chosen by login state (only one is rendered):

- **Guest view:** hero, feature highlights, three coach previews and an FAQ.
- **Member view:** greeting with your first name, weekly rhythm, today's focus, a "mark flow complete" button, today's schedule, stats, a steps chart and upcoming sessions.

### `/trainers` — Find a coach
- Search by name or focus, filter chips (Strength, Performance, Mindful movement, Nutrition) and an availability dropdown (Any time, Available today, Available this week). Availability is mock data; "this week" includes coaches free today.
- **20 mock coaches** (5 per filter) rendered from `src/data/trainers-data.js`.
- **Book a session** and **Save (heart)** on each card. Both persist per user.
- **Chat with…** opens a mock chat panel (see [Mock coach chat](#mock-coach-chat)); the panel only exists while it is open.
- A **Find my match** dialog asks two questions (what you want to feel more of, and when you want to start), then sets the matching specialty filter and availability. If nobody in that specialty is free today, it falls back to "this week" and says so.

### `/courses` — Courses
- A free class banner. "Try the free class" starts the *Quiet cardio* course: it scrolls to the card and marks it started.
- Ten course cards from `src/data/courses-data.js`, each with level, lessons, minutes, price, a progress bar, a start/continue button and a **Details →** link (the title also links) to the detail page.

### `/course?id=<slug>` — Course detail
Shows the price and an **Enrol** button (mock: saves the course to the user's list, no payment; **Leave course** undoes it), *What you'll learn*, a *Timeline*, *Reviews* (sample), *Trainers involved* (names must match coaches in `trainers-data.js`) and *Good to know*. An unknown or missing `id` shows a "couldn't find that course" state. Prices are US dollars, formatted by `formatPrice` in `course-store.js`; `0` shows "Free".

### `/lesson?course=<id>&n=<number>` — Lesson player
Only for members enrolled in the course (otherwise it offers to enrol, and the lesson appears as soon as you do). Shows a **placeholder** video, the lesson title and summary, a **Mark lesson complete** toggle, previous/next links and the full lesson list with ticks and a progress bar. Completing lessons drives the progress bars on the course pages and counts towards streaks and minutes on My progress.

### `/coach?id=<slug>` — Coach profile
The slug comes from `coachSlug(name)` and ignores accents (for example `tomas-silva` for Tomás Silva). Shows bio, approach, sessions, sample reviews, courses the coach teaches (worked out from the course data) and credentials. **Book a session** and **Save** use the same per-user data as Find a coach; **Chat** opens `/trainers?chat=<name>`.

### `/pricing` — Plans
Three mock plans from `pricing-data.js` (Free / Plus $9 / Pro $19). **Choose** saves the plan for the user (`plan` key). Plans are not enforced anywhere. Linked from every page's footer.

### `/planner` — Weekly planner (members only)
A Monday–Sunday week with previous/next week. Tap a day, then add a workout, a meal or a session of an enrolled course from a list, tick items off or remove them.

### `/tools` — Tools
- **Body check-in:** BMI and a daily energy estimate from height, weight, age and sex (Mifflin-St Jeor: +5 male, −161 female).
- **What suits you?** A rule-based recommender from lifestyle and free time.
- **Weekly goal:** pick 1 to 6 movement moments.
- **Water intake, one-rep max, macro split and an interval/breathing timer.**

### `/profile` — My progress
Real progress tracking computed from the member's own activity (ticked-off planner items and completed lessons): move hours, day streak, completed count, active days and minutes over 30 days, weekly goal progress (from the goal saved in Tools), an activity-by-day chart, recent activity, and a **weight log** with a trend chart (25–300 kg, one entry per date, no future dates; the date field defaults to today). New members see zeros and empty states. Upcoming bookings are still static sample content. **Edit profile** opens an inline form to change name and email; cancelling resets the fields.

### `/login` / `/signup`
Simulated sign up and sign in with real-looking validation. **Sign up** checks your name, email and password (with a live rule checklist and strength meter), then asks you to verify your email with a 6-digit code that appears in an on-page **demo inbox**. **Sign in** needs an existing, verified account. A demo account is pre-created: `demo@flexform.com` / `Demo1234`. See [Authentication (mock)](#authentication-mock).

---

## How it works

### App shell
`AppShell` renders the sidebar (desktop), bottom navigation (small screens), top bar, footer and toast around an `<Outlet/>`. It also sets `document.body`'s `data-page` attribute from the route (`pageKeyFor` in `src/lib/nav.js`), which the stylesheets are scoped to. `navSectionFor` decides which nav entry is highlighted: course and lesson pages highlight **Courses**, the coach page highlights **Find a coach**, and **Today** is only active on `/`.

### Legacy `window.*` globals
The original site used global scripts. Where React components and stores still rely on those globals, `src/lib/data-loader.js` (imported once at the top of `main.jsx`) attaches them: `window.flexformAuth`, `flexformUsers`, `flexformActivity`, `flexformCourses`, `flexformApi`, `flexformTheme`, `flexformTools`, `window.flexform`, and the data sets (`courses`, `trainers`, `coachProfiles`, `plans`, `plannerWorkouts`, `plannerMeals`, `lessonsFor`, `coachSlug`).

### Authentication (mock)
Everything in `src/lib/auth.js` is **simulated**: it behaves like a real account system but lives entirely in the browser, so it is **not secure**. No email is ever sent, and anyone with dev tools can read or change the data.

**Sign up**
- Name: 2 to 60 characters (letters, spaces, apostrophes, dots, hyphens).
- Email: must look like an email; stored lowercase; must not already belong to a verified account.
- Password: 8 to 64 characters with an uppercase letter, a lowercase letter and a number; a short list of very common passwords is rejected. A strength meter and rule checklist update as you type, and the confirmation must match. Show/Hide buttons reveal the field.
- After sign up, an unverified account is created and a **6-digit code** is "emailed" to the demo inbox on the page. The code expires after 10 minutes, allows 5 wrong attempts, and can be resent after a 30-second cooldown. Refreshing the page resumes verification.
- Passwords are stored as salted PBKDF2-SHA-256 hashes (Web Crypto), never as plain text. If Web Crypto is unavailable a weak fallback hash is used.

**Sign in**
- Needs a verified account. Wrong email and wrong password give the same message ("Incorrect email or password.") so emails can't be probed.
- After 5 failed attempts for an email, sign-in is locked for 30 seconds with a live countdown.
- Signing in to an unverified account sends you back to the verification step with a fresh code.
- **Remember me** keeps you signed in for 30 days. Without it, you stay signed in only in that browser tab (`sessionStorage`); a new tab starts signed out.
- Visiting login or sign up while signed in redirects you away. After login you go to the allow-listed `return` page (or the home page).
- Logging out clears the session and the mirrored user keys, so a guest never sees a previous user's saved data.

**Using it from the rest of the site**
- React components read the signed-in user from `useAuth()` (`src/context/AuthContext.jsx`: `user`, `loading`, `refresh()`, `logout()`). The sidebar, bottom nav and top bar render guest or member UI from it declaratively.
- `src/lib/common.js` keeps the original `window.flexform` data helpers (`userKey`, `isLoggedIn`, `getStoredUserName`, `getUserInitials`, `getFirstName`) because the stores build their per-user keys with `window.flexform.userKey(...)`.
- `/profile` and `/planner` are wrapped in `ProtectedRoute`: guests are sent to `/login?return=<page>` and brought back after signing in. While the session is loading it renders nothing, so there is no flash of the login page.
- The `return` parameter accepts the route (`/profile`) or the original file name (`profile.html`), limited to an allow-list in `src/lib/auth-ui-utils.js`; anything else goes to `/`.
- On the profile page, **Edit profile** updates the account's name and email (an email already used by another account is rejected).

### Notifications
`#notificationButton` toggles `#notification` (the `show` class). Rendered by `Topbar.jsx` (React state), so it works on every shell page. Logged-in users see three sample notifications from `src/data/notifications-data.js`; guests see "You're all caught up." The panel closes on an outside click or Escape (focus returns to the bell), and the button exposes `aria-expanded`.

### Coach save and book
The Trainers page (and the coach profile) keep two sets of coach names, **saved** and **booked**, and writes them to `localStorage` per user (keyed by email, or `guest`). They survive searching, filtering and reloads. The heart toggles on and off; a booking stays as "✓ Request sent".

### Mock coach chat
Each coach in `src/data/trainers-data.js` has:

- `greeting`: the first message, written in that coach's personality (`{user}` is replaced with the user's first name).
- `prompts`: tappable questions, each with a scripted `answer` and `keywords`.
- `fallback`: the reply when a typed message matches no prompt.

Tapping a prompt posts the question and the coach's answer. Typed messages are matched against each prompt's `keywords`. **Nothing is sent anywhere**; replies are scripted and shown after a short delay.


---

## Styling and CSS scoping

The original site loaded one stylesheet per page, so selectors such as `.link-button` or `.upcoming` could mean different things on different pages. In a single-page app all CSS is on the page at once, so every page stylesheet is **scoped to `body[data-page="..."]`**:

- `public/legacy/*.css` are the untouched originals.
- `npm run scope-css` (`scripts/scope-css.mjs`) regenerates `src/styles/*.css` from them. **Do not edit the generated files by hand;** change the original in `public/legacy` (or the script) and regenerate.
- Each sheet is scoped to the pages whose original HTML loaded it, for example `courses.css` applies to `courses`, `course`, `coach`, `lesson` and `planner`, and `auth.css` to `login` and `signup`.
- `styles.css` (tokens, layout shell, buttons, nav, footer) is global and copied unchanged.
- `load.css` holds the splash screen styles (they were inline in the original `load.html`) and is scoped to `/load`.
- All stylesheets are imported once, in the original cascade order, in `main.jsx`.

---

## Mock data

All mock data is kept separate from UI logic where practical and is labelled as mock in the source.

| Data                                  | Location                          |
| ------------------------------------- | --------------------------------- |
| Coaches and chat content              | `src/data/trainers-data.js`       |
| Courses (10)                          | `src/data/courses-data.js`        |
| Lessons for each course               | `src/data/lessons-data.js`        |
| Coach bios, sessions, reviews         | `src/data/coach-profiles-data.js` |
| Plans                                 | `src/data/pricing-data.js`        |
| Planner workout and meal choices      | `src/data/planner-data.js`        |
| Notifications                         | `src/data/notifications-data.js`  |
| Today's schedule                      | `src/components/home/MemberHome.jsx` |
| Workout history                       | derived from the user's activity (`activity-store.js`) |

Coach names, ratings and availability are made up.

---

## localStorage keys

| Key                                    | Purpose                                                  |
| -------------------------------------- | -------------------------------------------------------- |
| `flexformAccounts`                     | JSON map of email to account (name, salt, password hash, verified flag) |
| `flexformSession`                      | Current session: email, remember flag, expiry            |
| `flexformInbox`                        | Demo-inbox emails (verification codes)                   |
| `flexformVerification`                 | Pending verification codes per email                     |
| `flexformLoginAttempts`                | Failed login counts and lock expiry per email            |
| `flexformLoggedIn`                     | Mirror of the session for the rest of the site (`"true"`) |
| `flexformUserName`                     | Display name                                             |
| `flexformUserEmail`                    | Email (stored lowercase), also used to scope saved/booked data |
| `flexformUsers`                        | JSON map of email to display name (mock user records)    |
| `flexform:<email or guest>:savedCoaches`  | JSON array of saved coach names                       |
| `flexform:<email or guest>:bookedCoaches` | JSON array of coaches with a booking request          |
| `flexform:<email or guest>:courseProgress` | JSON array of started course titles                  |
| `flexform:<email or guest>:weeklyGoal`    | The saved weekly goal (1 to 6)                        |
| `flexform:<email or guest>:planner`       | Planner items by date (`workout`, `meal`, `course`), each with done flag |
| `flexform:<email or guest>:lessonProgress` | Completed lessons per course, with completion date    |
| `flexform:<email or guest>:weightLog`     | Weight entries (one per date)                          |
| `flexform:<email or guest>:plan`          | Chosen plan id (`free`, `plus`, `pro`)                 |
| `flexformTheme`                           | `light` or `dark` if the visitor chose (otherwise the device setting is followed) |
| `flexformSplashSeen` (`sessionStorage`)   | Set once the splash has been shown in this tab         |
| `flexformTabSession` (`sessionStorage`)   | Set while signed in without "remember me"              |
| `flexformPendingEmail` (`sessionStorage`) | Email waiting on verification in this tab              |

All storage access is wrapped so that the site still works if storage is unavailable (for example in a private window), although state will not persist.

---

## Design system

Defined as CSS custom properties in `styles.css`.

| Token       | Value     | Use                    |
| ----------- | --------- | ---------------------- |
| `--ink`     | `#292825` | Text, dark surfaces    |
| `--cream`   | `#f7f3ec` | Page background        |
| `--paper`   | `#fffaf0` | Cards                  |
| `--line`    | `#ded9cd` | Borders                |
| `--stone`   | `#66625a` | Muted text (switches to `#aaa69d` on dark cards) |
| `--coral`   | `#ff665d` | Primary accent         |
| `--coral-text` | `#c9382f` | Small coral text and focus rings (AA contrast on cream) |
| `--sun`     | `#ffd33d` | Highlight accent       |
| `--mint`    | `#b9ddc6` | Success/accent         |
| `--lilac`   | `#d8cce8` | Accent                 |
| `--display` | Space Grotesk | Headings           |
| `--body`    | DM Sans   | Body text              |

Shared pieces (buttons, cards, pills, toast, sidebar, bottom nav, footer) live in `styles.css`. Page-specific styles go in that page's own stylesheet.

---

## Responsive behaviour

Breakpoints in `styles.css`:

- **Above 900px:** fixed sidebar, multi-column grids.
- **900px and below:** sidebar becomes a floating bottom navigation; grids collapse.
- **560px and below:** single-column layouts; the chat panel spans the screen width.

---

## Accessibility

- Semantic HTML, with `lang` set on the document.
- Interactive elements are native `<button>` and `<a>` elements, so they are keyboard-operable. All links, buttons, inputs and selects share a 2px coral `:focus-visible` outline (the darker `--coral-text` on light surfaces, lighter coral on dark ones).
- Chat messages are in an `aria-live` region; the chat close button and heart buttons have `aria-label`s, and hearts expose `aria-pressed`.
- Form controls are wrapped in labels.

A full accessibility audit has not been done. A text-contrast scan found these remaining items: the large coral headline accents (about 2.6:1, brand colour kept), the yellow stat numbers on beige tiles and the cream initials on the yellow avatar on the profile page, and the green "Available" labels on coach cards (about 3.8:1).

---

## Testing

```bash
npm test
```

Vitest runs in jsdom (`src/test/setup.js` provides storage and Web Crypto shims). The suite covers the data layer and auth validation, per-user storage key format, the allow-listed post-login return page, coach slugs (accents and uniqueness), nav helpers, and a guard on the generated stylesheets (balanced braces, no comments fused into selectors, every page sheet scoped to `body[data-page]`).

---

## Deployment

The app is a static build. On Vercel, `npm run build` produces `dist/`, and `vercel.json` rewrites every path to `/index.html` so deep links such as `/course?id=...` work. Keep `base: "/"` in `vite.config.js`; a relative base breaks deep links under `BrowserRouter`.

---

## Common tasks

**Add a coach**
1. Add an object to the `trainers` array in `src/data/trainers-data.js` with `name`, `role`, `specialty`, `initials`, `tone`, `rating`, `tags`, `greeting`, `prompts` and `fallback`.
2. Set `availability` to `"today"` or `"week"`.
3. `specialty` must match one of the filter chips (`Strength`, `Performance`, `Mindful movement`, `Nutrition`) to appear under it.
4. `tone` is one of `coral`, `sun`, `lilac`, `mint`.
5. Add a matching entry to `src/data/coach-profiles-data.js` (keyed by the coach's name) so the profile page works.

**Add a course**
Add an entry to `src/data/courses-data.js` (see the field list at the top of that file) and its lessons to `src/data/lessons-data.js`.

**Add a page**
1. Create the component in `src/pages/` and add a `<Route>` in `main.jsx` (inside the `AppShell` route to get the sidebar and top bar; wrap it in `ProtectedRoute` for members-only pages).
2. If it needs its own CSS, add the original to `public/legacy/`, list it in `MAP` in `scripts/scope-css.mjs` with the page key, run `npm run scope-css` and import the result in `main.jsx`.
3. Add the route to `SECTION` in `src/lib/nav.js` if it belongs under a nav entry.

**Reset local state**
Clear the site's `localStorage` in your browser's dev tools.

---

## Known limitations

- Plans on the pricing page are display-only; nothing is gated by plan.
- Lesson videos are placeholders.
- Some pages (Profile lists, parts of Tools) still build HTML strings and inject them with `dangerouslySetInnerHTML`, as the original did with `innerHTML`; user-supplied text is escaped.
- The headline coral accent words (for example "planner.") have about 2.6:1 contrast on the light theme; this is a pending design decision.

- **Authentication is simulated, not secure.** Accounts, hashes, codes and sessions are all in `localStorage`, and no email is sent. Do not enter real credentials. Anyone using dev tools can read or edit them.
- **Accounts are per browser.** An account created in one browser or profile does not exist in another. People who used the old flag-based login must sign up again (or use the demo account).
- **Changing your email on the profile page does not re-verify it.**
- **No password reset.** There is no "forgot password" flow yet.
- **The `return` parameter on `/login` is limited to an allow-list** of this site's pages (anything else goes to `/`). Keep that restriction if real auth is ever added.
- **No backend.** Booking, chat, goals and course progress are not sent anywhere; they live only in this browser's `localStorage`.
- **Changing your email** on the profile moves your saved and booked coaches, course progress and weekly goal to the new email, but other emails' data is untouched.
- **Mock data is fixed.** Stats, schedule and history are static.
- **Google Fonts** need a network connection.
- **Calorie and BMI figures are rough estimates**, not medical advice.
