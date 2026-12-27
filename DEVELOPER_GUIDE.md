# CampusOrbit Developer Guide

Welcome! This guide is written for the next batch of student developers taking over **CampusOrbit (Amrita Sai Study Hub)**. It explains how the codebase works in plain English so you can safely add features or fix bugs without reading every file first.

---

## 1. How a Request Flows Through the App

1. A student clicks something in a React page under `frontend/src/pages/`.
2. The page calls a method on `api` in `frontend/src/lib/api.js` (for example, `api.notes.list({ department: "CSE" })`).
3. `api.js` sends a `fetch()` request to `/api/...` with the student's `Authorization: Bearer <token>` header.
4. In development, Vite forwards `/api/*` to the Express server running on `http://localhost:5000`.
5. `backend/src/server.js` runs middleware in order:
   - Security headers & CORS
   - Response compression & JSON body parsing
   - Rate limiters (API, login, signup, auth)
   - Public cache headers (for read-only endpoints like `/api/news` and `/api/career/categories`)
6. Express passes the request to the matching router in `backend/src/routes/`.
7. Protected routes run `requireAuth` (and `requireAdmin` or `requireLibraryAdmin` when needed) from `backend/src/middleware/authMiddleware.js`.
8. The route talks to Supabase via helpers in `backend/src/services/` and returns JSON `{ success: true, ... }` or `{ success: false, error: "..." }`.

---

## 2. The Three User Roles (Important!)

This project has **three separate roles** — do not mix them up:

| Role | Where they log in | How their token works | Allowed routes |
|---|---|---|---|
| **Student** | `/login` (`POST /api/auth/login`) | Supabase Auth JWT (verified via `supabase.auth.getUser()` and cached briefly in `authCache`) | Student portal pages and APIs |
| **Main Admin** | `/admin` (`POST /api/auth/admin-login`) | Custom HMAC-signed JWT (`typ: "admin_db"`) verified against `ADMIN_JWT_SECRET` | All `/admin/*` pages, `requireAdmin` routes, and library admin routes |
| **Library Admin** | `/library-admin` (`POST /api/auth/library-admin-login`) | Custom HMAC-signed JWT (`typ: "library_admin_db"`) | Only `/library-admin` and `requireLibraryAdmin` routes (cannot pass `requireAdmin`) |

> **Why are `admin` and `library_admin` separate?** So librarians can manage college books and student book requests without getting access to student deletion, user accounts, or site-wide admin controls.

Public signup and Google OAuth are intentionally disabled in `backend/src/routes/auth.js`. Admins create or import student accounts from the Admin Panel.

---

## 3. Where to Find Each Feature

| Feature | Frontend Page(s) | Backend Route | Key Service / Store |
|---|---|---|---|
| **Auth & Roles** | `LoginPage.jsx`, `AuthContext.jsx`, `RequireAuth.jsx` | `routes/auth.js` | `middleware/authMiddleware.js`, `utils/adminAuth.js`, `utils/collegeEmail.js` |
| **Notes & Exam Papers** | `BrowsePage.jsx`, `UploadPage.jsx`, `NoteDetailPage.jsx`, `BrowseExamPapersPage.jsx` | `routes/notes.js`, `routes/examPapers.js`, `routes/upload.js` | `services/supabaseStorage.js` |
| **Question Banks** | `AdminQuestionBankPage.jsx` | `routes/questionBanks.js` | Supabase `question_banks` table |
| **Courses** | `CoursesPage.jsx`, `CourseViewerPage.jsx`, `AdminCoursesPage.jsx` | `routes/courses.js` | `services/db/coursesStore.js`, `services/courseModuleGenerator.js` |
| **Career & Roadmaps** | `CareerGuidancePage.jsx`, `RoadmapDetailPage.jsx`, `AdminRoadmapsPage.jsx` | `routes/career.js` (also mounted at `/api/roadmaps`) | `services/db/roadmapsStore.js`, `services/roadmapAnalyzer.js` |
| **AI Resume & Mock Interview** | `ResumeBuilderPage.jsx`, `ResumeAnalyzerPage.jsx`, `MockInterviewPage.jsx`, `MockInterviewSessionPage.jsx` | `routes/career.js` | `services/resumeAnalyzerService.js`, `services/mockInterviewService.js` |
| **Library Management** | `LibraryPage.jsx`, `AmritaSaiLibraryPage.jsx`, `LibraryAdminPage.jsx`, `AdminCollegeBooksPage.jsx` | `routes/library.js` (+ `routes/library/*`) | `services/db/libraryStore.js` |
| **Mock Lab Viva** | `MockVivaPage.jsx`, `AdminMockVivaPage.jsx` | `routes/viva.js` | `services/vivaQuestionsStore.js`, `backend/data/viva_*.json` |
| **Campus Live Updates** | `AdminCampusUpdatesPage.jsx` | `routes/campusUpdates.js` | Supabase campus updates table |
| **Student Perks & Jobs** | `StudentPerksPage.jsx`, `TechJobsPage.jsx` | `routes/studentPerks.js`, `routes/career.js` | `services/db/libraryStore.js`, `services/jobMatcherService.js` |
| **Tech News** | `TechNewsPage.jsx` | `routes/news.js` | `rss-parser` + in-memory cache |
| **Visual Represent** | `VisualRepresentPage.jsx`, `AdminVisualRepresentPage.jsx` | `routes/visualRepresent.js` | `services/visualRepresentStore.js` |
| **Admin Panel** | `AdminPanelPage.jsx`, `pages/admin/*`, `AdminStudentDetailPage.jsx` | `routes/admin.js` | `services/adminStudentService.js`, `services/adminTrackingService.js` |

---

## 4. Core Backend Patterns

### Error Handling (`backend/src/utils/errorHandler.js`)
Never return raw stack traces or database internals to the browser. Always use:
- `logPrivateError(context, error, req)` — Writes structured JSON details to server logs.
- `sendGenericError(res, error, { context, status, req, message })` — Logs privately and sends a safe user-facing JSON error.

### Database Re-Exports (`backend/src/services/dbStore.js`)
`dbStore.js` is a single entry point ("barrel file") that re-exports functions from `services/db/coursesStore.js`, `roadmapsStore.js`, `libraryStore.js`, and `studentsStore.js`. Keep imports pointing to `dbStore.js` when you don't want to couple routes to individual files.

### Supabase Clients (`backend/src/services/supabase.js`)
- `supabase` — Default anon client (respects Row-Level Security).
- `getSupabaseClient(token)` — Scoped client acting as the logged-in user (passes RLS checks like `auth.uid() = user_id`).
- `getSupabaseAdminClient()` — Service-role client (bypasses RLS; returns `null` if `SUPABASE_SERVICE_ROLE_KEY` is missing). **Only use on verified admin/server routes.**

---

## 5. Core Frontend Patterns

- **Providers & Routing (`frontend/src/App.jsx`)**: Wraps the app in `ErrorBoundary` → `ThemeProvider` → `QueryClientProvider` → `AuthProvider` → `BrowserRouter` → `AppShell`. All non-initial pages use `React.lazy()` so the first load stays fast.
- **Layout Shell (`frontend/src/components/AppShell.jsx`)**: Automatically hides the navbar/sidebar on login pages, admin panels, unknown routes, document viewers, video player, and active mock interview sessions.
- **API Client (`frontend/src/lib/api.js`)**: Single source of truth for all HTTP calls. Automatically attaches the stored JWT token and converts HTTP failures into `ApiError` instances with friendly messages.
- **Auth State (`frontend/src/contexts/AuthContext.jsx`)**: Loads the session from `localStorage` immediately so reloads don't flicker, then refreshes in the background via `/api/auth/session`.

---

## 6. How to Add a New Feature Safely

1. **Database**: Add a SQL file under `backend/supabase/` and run it in Supabase SQL Editor.
2. **Backend route**: Create `backend/src/routes/<feature>.js`, use `requireAuth` (and `requireAdmin` if needed), and handle errors with `sendGenericError`.
3. **Register route**: Mount it in `backend/src/server.js` under `/api/<feature>`.
4. **Frontend API**: Add methods to `frontend/src/lib/api.js` using the shared `request()` and `buildQueryString()` helpers.
5. **Frontend page**: Create a lazy-loaded page in `frontend/src/pages/` and register it in `frontend/src/App.jsx` (and `frontend/src/routes/routeMeta.js` so `AppShell` recognizes it as a known route).

---

## 7. Quick Troubleshooting

- **"Missing Supabase configuration" on backend start**: Check that `backend/.env` exists and has `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
- **"Admin login is currently unavailable"**: Set `SUPABASE_SERVICE_ROLE_KEY` in `backend/.env`.
- **Frontend shows a blank navbar/sidebar on a new page**: Add the route path to `KNOWN_ROUTES` in `frontend/src/routes/routeMeta.js`.
- **Old data appears after changing DB**: React Query caches responses for 5 minutes (`staleTime` in `App.jsx`). Refresh or invalidate the query key after mutations.
