# SyncSpace

Real-time collaborative workspace: whiteboard + Monaco code editor + Yjs sync + multi-user rooms.

## Stack
- **client/**: React 18 + Vite, Konva (canvas), Monaco (editor), Yjs, Zustand, TailwindCSS
- **server/**: Node 20 + Express + Socket.io + y-websocket + MongoDB + JWT
- **infra**: Docker Compose (mongo, server, client)

> This project runs **locally**, not in the Lovable preview.

## Quick start

```bash
cd syncspace
cp server/.env.example server/.env
cp client/.env.example client/.env
docker compose up --build
# client: http://localhost:5173
# server: http://localhost:4000
# mongo:  mongodb://localhost:27017
```

Or without Docker:
```bash
# terminal 1
cd server && npm install && npm run dev
# terminal 2
cd client && npm install && npm run dev
# mongo must be running on localhost:27017
```

## Layout
```
syncspace/
├── client/          # React app
│   └── src/
│       ├── components/  # Whiteboard, CodeEditor, Presence
│       ├── pages/       # Login, Dashboard, Workspace
│       ├── lib/         # api, socket, yjs clients
│       └── context/     # AuthContext
├── server/          # Express + Socket.io + y-websocket
│   └── src/
│       ├── routes/      # auth, rooms
│       ├── models/      # User, Room (Mongoose)
│       ├── socket/      # presence, cursors, yjs bridge
│       ├── middleware/  # jwt, rateLimit, validate
│       └── config/      # env, db, logger
└── docker-compose.yml
```

## Features scaffolded
- JWT auth (register/login), bcrypt hashing
- Room CRUD + membership
- Socket.io presence + live cursors per room
- Yjs WebSocket provider for CRDT sync (whiteboard shapes + editor doc share a room doc)
- Whiteboard: rectangle / circle / triangle / diamond / arrow / line / sticky note, select/resize/rotate, undo/redo, copy/paste, layer ordering
- Monaco editor with language switcher + formatter hook
- Rate limiting, helmet, zod validation, pino logger
- Dockerfiles for client + server, docker-compose with mongo

## What still needs work
- Code execution sandbox (stub route provided; wire to Judge0 or Piston)
- AI assistant (stub route; wire to OpenAI or Lovable AI Gateway)
- File explorer persistence
- E2E tests, CI/CD pipeline
