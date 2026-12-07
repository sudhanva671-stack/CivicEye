# CivicEye — Smart Cities & Sustainability OS

**CivicEye** is a full-stack Smart Cities & Sustainability platform that unifies AI-assisted citizen civic reporting, duplicate complaint prevention, live Open-Meteo environmental telemetry, IoT webhook ingestion, and an executive municipal command center.

## Core Architecture

- **Frontend (`frontend/civiceye(frontend)`)**: React 19, Vite, Tailwind CSS, Framer Motion, Three.js (GLSL Fresnel 3D Digital Twin + 12-Blade Optical Iris preloader), Recharts, Google Maps, `Ctrl+K` Command Palette, AI City Copilot, and embedded 1080p HyperFrames Launch Film (`/civiceye-demo.mp4`).
- **Backend (`backend`)**: FastAPI, SQLAlchemy, Supabase PostgreSQL, Google OAuth + JWT auth, WebSockets (`/api/v1/sustainability/ws/live`), `scikit-learn` TF-IDF + GPS duplicate detection, Gemini Vision AI photo auto-triage, Open-Meteo Air Quality integration, IoT webhook ingestion (`/api/v1/sustainability/iot-ingest`), and ESG CSV export.
- **Demo Video (`demo-video`)**: 30.5-second 1080p @ 30fps HyperFrames launch film (`demo-video/out.mp4`) with neural AI voiceover and ambient soundtrack.

## 5 Sustainability Pillars
1. **Waste Management** — IoT bin fill telemetry + AI pickup routing
2. **Water Conservation** — Pipeline pressure & leak risk monitoring
3. **Traffic Control** — Green-Wave corridor & reroute advisories
4. **Pollution Reduction** — Live Open-Meteo AQI, PM2.5 & NO₂ telemetry
5. **Sustainable Living** — Citizen Eco-Score & green leaderboard

## Local Setup

### Backend
```bash
cd backend
.venv\Scripts\activate
uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
cd "frontend/civiceye(frontend)"
npm install
npm run dev
```

### Run Backend Tests
```bash
cd backend
.venv\Scripts\pytest -v
```
