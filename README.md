# DevTrack — Bug & Issue Tracking System

A MERN-stack bug tracker for small software teams. Users can register, manage project workspaces, assign issues to project teammates, review activity and notifications, and view analytics.

## Tech stack
- MongoDB + Mongoose
- Express.js + Node.js
- React + Vite
- JWT authentication, bcrypt password hashing

## Features
- Register and login
- Protected API routes
- Create, view, edit, and delete issues
- Status: Open, In Progress, Resolved
- Priority: Low, Medium, High
- Search by title/description and filter by status/priority
- Owner/admin/member project roles with project-scoped access control
- Personal, created-by-me, and assigned-to-me issue views
- Dashboard counts, recent issues, and recent activity
- In-app assignment/status notifications and notification preferences
- Status, priority, and six-month issue trend analytics
- Profile, password, and account preference management
- Input validation and centralized API error handling

## Screenshots

### Dashboard
![DevTrack Dashboard](docs/screenshots/dashboard.png)

### All Issues
![DevTrack All Issues](docs/screenshots/issues.png)

### Create Issue
![DevTrack Create Issue form](docs/screenshots/createissue.png)

### Reports & Analytics
![DevTrack Reports and Analytics](docs/screenshots/reports.png)

## Project structure
```text
devtrack-bug-tracker/
  backend/
    src/
      config/       # MongoDB connection
      middleware/   # Authentication and error handling
      lib/          # Project access and activity helpers
      models/       # User, Issue, Project, and Activity schemas
      routes/       # Auth, issue, project, and workspace APIs
      server.js
    .env.example
    package.json
  frontend/
    vite.config.js
    src/
      components/
      context/
      pages/
      services/
      App.jsx
      main.jsx
      styles.css
    .env.example
    package.json
  README.md
```

## Requirements
- Node.js 18 or newer
- MongoDB running locally, or a MongoDB Atlas connection string

## Setup

### 1. Backend
Open a terminal in `backend`:
```bash
npm install
```
Copy `.env.example` to `.env` and set:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/devtrack
CLIENT_URL=http://localhost:5173
```
Set `JWT_SECRET` in `backend/.env` to a unique random value. Generate one with:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```
Do not use a fixed example key in a deployed application.
Start the backend:
```bash
npm run dev
```
The API runs at `http://localhost:5000`.

### 2. Frontend
Open a second terminal in `frontend`:
```bash
npm install
```
Copy `.env.example` to `.env`:
```env
VITE_API_URL=http://localhost:5000/api
```
Start React:
```bash
npm run dev
```
Open `http://localhost:5173`.

## First use
1. Register an account from the sign-up screen.
2. Log in.
3. Create a project and add existing registered teammates by email.
4. Create an issue in a project and optionally assign it to one of its members.
5. Search and filter issues, inspect activity, reports, and notifications, and update account settings.

## API overview
| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Current user |
| PATCH | `/api/auth/me` | Update profile, password, and preferences |
| GET/POST | `/api/projects` | List accessible projects / create a project |
| GET/PUT | `/api/projects/:id` | View or update an accessible project |
| PATCH | `/api/projects/:id/archive` | Archive or restore a project (owner only) |
| POST | `/api/projects/:id/members` | Add a registered user to a project |
| PATCH/DELETE | `/api/projects/:id/members/:userId` | Change a project role or remove a member |
| GET | `/api/team` | List members of accessible projects |
| GET | `/api/issues` | List accessible issues; supports `scope=mine|assigned` and `projectId` |
| POST | `/api/issues` | Create issue |
| GET | `/api/issues/:id` | Get one issue |
| PUT | `/api/issues/:id` | Update issue |
| DELETE | `/api/issues/:id` | Delete issue |
| GET | `/api/issues/stats/summary` | Dashboard statistics |
| GET | `/api/reports` | Status, priority, and monthly issue summaries |
| GET | `/api/activity` | Recent project and issue activity |
| GET | `/api/notifications` | Current user's assignment/status notifications |
| PUT | `/api/notifications/:id/read` | Mark a notification read |
| PUT | `/api/notifications/read-all` | Mark all notifications read |

All project, workspace, and issue endpoints require `Authorization: Bearer <token>`. Personal issues remain private to their creator. Project issues are visible only to project members. Owners control project archiving and role changes; admins can manage project details and add/remove members; only owners can grant admin roles. Members can create issues, edit their own issues, and update status on issues assigned to them.

## Testing checklist
- [ ] Register two users and create a project owned by the first user.
- [ ] Add the second user, verify project roles, and confirm an unrelated user cannot view the project.
- [ ] Create and assign a project issue; verify All Issues, My Issues, and Assigned to Me views.
- [ ] Confirm assignees can update status but cannot edit or delete another user's issue.
- [ ] Check dashboard metrics, reports, activity entries, and assignment/status notifications.
- [ ] Update profile/preferences and change a password with current-password verification.
- [ ] Confirm personal issues remain private and logged-out users cannot access protected APIs.

## Known limitations
- Project members must already have an account; email invitations are not sent.
- Notifications are in-app only. Comments and file uploads are not included.
- No automated test suite is included yet. Run the manual checklist above and add tests before production use.
- JWT is stored in localStorage for this assessment demo. A production system should consider secure, httpOnly cookie-based sessions and additional security hardening.

## Code0 development activity log

I used the Code0 VS Code extension for three development activities during this project.

| Activity | What I asked Code0 to help with | What I independently verified | Outcome |
|---|---|---|---|
| 1. Backend architecture review | Review the Express backend architecture, route organization, authentication, validation, and error handling. Identify potential improvements without modifying files. | Reviewed Code0's findings and checked Git status to confirm that no project files were modified during the review. | Identified improvements related to route organization, centralized error handling, and the need for automated tests. |
| 2. API error handling | Improve centralized error handling for validation errors, invalid IDs, duplicate database records, missing routes, and unexpected server errors. | Inspected the changes in `backend/src/middleware/errors.js` using Git diff and reviewed the updated logic. | Improved HTTP status handling, added MongoDB error handling, and prevented internal error details from being exposed in production responses. |
| 3. Protected route debugging | Investigate why an unknown API endpoint returned 401 instead of 404 and correct the authentication middleware placement. | Used `curl.exe` to verify that an unknown API endpoint returns 404 and that `/api/issues` without authentication returns 401. Also checked that the frontend All Issues page loaded. | Updated authentication middleware placement in workspace, issue, and project routes while preserving authentication on protected endpoints. Unknown API routes now reach the 404 handler. |