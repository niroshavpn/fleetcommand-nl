# FleetCommand

Natural-language Command & Control (C2) simulator for drone and ground fleets.

```
React/TS (Vite, Leaflet) --WS/REST--> Node/TS (Express, ws) --HTTP--> Python (FastAPI NL parser)
```

- **frontend/** live map, telemetry panel, command bar, mission log
- **backend/** simulates vehicle movement, streams telemetry over WebSocket, exposes `POST /api/command`
- **nlp-service/** turns text like `send drones 1 and 2 to the north ridge` into structured actions (rule-based; swap in an LLM call in `parse()`)

## Run (3 terminals)
```
cd nlp-service && pip install -r requirements.txt && uvicorn main:app --port 8000
cd backend && npm install && npm run dev        # :4000
cd frontend && npm install && npm run dev       # :5173
```
Try: `send drones 1 and 2 to north ridge`, `all ground units go to depot`, `return drone 3 to base`, `hold all`.

## Design notes
- Telemetry is pushed at 1 Hz; the client keeps only the latest snapshot per vehicle.
- The NL service is separate so the parser can be replaced without touching the API.
- Next steps: tests, Docker Compose, auth, mission replay.
