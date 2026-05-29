# Scholar Frontend

This is a React + Vite frontend for the classroom backend API.

## Backend URL

The app uses `http://localhost:3000` by default so it works against a local backend right away.

To point it at a deployed backend later, set:

```bash
VITE_API_BASE_URL=https://your-backend-url
```

## Run Locally

```bash
npm install
npm run dev
```

## Included Flows

- Register and login with JWT storage
- Role-based navigation for student and teacher dashboards
- Classroom join and browse flows
- Teacher classroom creation and assignment upload
- 401 and 403 handling with redirect and not-allowed states
- Loading, empty, and error UI states for API-driven screens
