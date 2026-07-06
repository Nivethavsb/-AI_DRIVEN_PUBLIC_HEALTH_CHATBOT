# HealthGuide Frontend

React + Vite frontend for the HealthGuide public-health chatbot.

## Run

```powershell
npm.cmd install
npm.cmd run dev
```

Open:

```text
http://127.0.0.1:5173
```

The frontend calls the backend at `http://127.0.0.1:8000` by default. To override it, create `frontend/.env`:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```
