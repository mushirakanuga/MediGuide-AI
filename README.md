# MediGuide AI

**AI-Powered Medical Report Explainer & Health Assistant**

A postgraduate college project that helps patients understand their medical reports using AI explanations.

---

## Tech Stack

| Layer      | Technology                                      |
|------------|-------------------------------------------------|
| Frontend   | React 18 + Vite, React Router, Axios, Lucide React |
| Backend    | Node.js, Express.js, dotenv, CORS               |
| Database   | MongoDB Atlas (added in a future step)          |
| AI         | Google Gemini API (added in a future step)      |
| Deployment | Vercel (frontend), Render (backend)             |

---

## Folder Structure

```
mediguide-ai/
├── client/          # React + Vite frontend
└── server/          # Express.js backend
```

---

## Getting Started (Development)

### Prerequisites
- Node.js v18 or later
- npm v9 or later
- Git

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd mediguide-ai
```

### 2. Start the backend
```bash
cd server
cp .env.example .env     # fill in your values
npm install
npm run dev
```
The server runs on http://localhost:5000 by default.
Health check: GET http://localhost:5000/api/health

### 3. Start the frontend
```bash
cd client
npm install
npm run dev
```
The frontend runs on http://localhost:5173 by default.

---

## Environment Variables

Copy `server/.env.example` to `server/.env` and fill in the values.
**Never commit the `.env` file.**

---

## Development Progress

- [x] Step 1 — Project setup (frontend scaffold + minimal backend)
- [ ] Step 2 — Frontend layout and routing
- [ ] Step 3 — Authentication (JWT + bcrypt)
- [ ] Step 4 — MongoDB integration
- [ ] Step 5 — Report upload (Multer)
- [ ] Step 6 — Gemini AI integration
- [ ] Step 7 — Deployment
