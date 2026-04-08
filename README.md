# Task Manager App

A full-stack collaborative task management application with real-time updates powered by Socket.IO, featuring workspaces, projects, and a drag-and-drop Kanban board.

![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?logo=typescript)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-black?logo=socket.io)
![MongoDB](https://img.shields.io/badge/MongoDB-8-47A248?logo=mongodb)

## Features

### Core Functionality
- **Kanban Board** - Drag-and-drop tasks between To Do, In Progress, and Done columns
- **Real-Time Collaboration** - See changes instantly across all connected clients
- **Multi-Workspace Support** - Organize projects into isolated workspaces
- **Team Collaboration** - Invite members, assign tasks, track activity
- **Task Comments** - Discuss tasks with real-time comment updates
- **Activity History** - Full audit trail of all task changes

### Technical Highlights
- **Optimistic UI Updates** - Instant feedback with background sync
- **JWT Authentication** - Secure access with refresh tokens
- **Rate Limiting** - Protection against abuse
- **Responsive Design** - Works on desktop, tablet, and mobile
- **Modern UI** - Clean gradient design with smooth animations

## Architecture

```
┌─────────────────┐     WebSocket      ┌──────────────────┐
│    React App    │◄──────────────────►│  Express + WS    │
│    (Vite)       │      REST API      │  Socket.IO       │
└─────────────────┘◄──────────────────►└────────┬─────────┘
                                                │
                           ┌────────────────────┼────────────────────┐
                           ▼                    ▼                    ▼
                    ┌─────────────┐      ┌─────────────┐      ┌─────────────┐
                    │   MongoDB   │      │    Redis    │      │    Redis    │
                    │  (Primary)  │      │  (Pub/Sub)  │      │   (Cache)   │
                    └─────────────┘      └─────────────┘      └─────────────┘
```

## Tech Stack

### Backend
- **Runtime**: Node.js 22
- **Framework**: Express 5
- **Real-Time**: Socket.IO 4.8 with Redis adapter
- **Database**: MongoDB 8 with Mongoose ODM
- **Cache**: Redis (ioredis)
- **Auth**: JWT with bcrypt password hashing
- **Validation**: Zod schemas
- **Security**: Helmet, CORS, rate limiting

### Frontend
- **Framework**: React 19
- **Build Tool**: Vite 7.3
- **Language**: TypeScript 5.9
- **Drag & Drop**: @dnd-kit
- **HTTP Client**: Axios with interceptors
- **Icons**: Lucide React

## Quick Start

### Prerequisites
- Node.js 22+
- Docker & Docker Compose (for MongoDB/Redis)

### 1. Clone & Install

```bash
git clone https://github.com/YOUR_USERNAME/task-manager-app.git
cd task-manager-app

# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install
```

### 2. Start Databases

```bash
cd backend
docker-compose up -d
```

### 3. Configure Environment

```bash
# Backend
cp backend/.env.example backend/.env

# Frontend (optional - defaults work for local dev)
cp frontend/.env.production.template frontend/.env
```

### 4. Start Development Servers

```bash
# Terminal 1: Backend
cd backend && npm run dev

# Terminal 2: Frontend
cd frontend && npm run dev
```

### 5. Open Application

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001
- **Health Check**: http://localhost:3001/health

## Project Structure

```
task-manager/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment & Redis config
│   │   ├── models/          # Mongoose schemas
│   │   ├── modules/         # Feature modules (auth, tasks, etc.)
│   │   ├── common/          # Shared utilities, errors, logger
│   │   └── server.ts        # Entry point
│   ├── docker-compose.yml   # MongoDB + Redis
│   └── Dockerfile           # Production build
│
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── contexts/        # Auth & Workspace contexts
│   │   ├── lib/             # API client, utilities
│   │   └── types/           # TypeScript definitions
│   └── vercel.json          # Vercel deployment config
│
├── render.yaml              # Render Blueprint deployment
├── .github/workflows/       # CI validation workflows
├── DEPLOY.md                # Deployment guide
└── README.md                # This file
```

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Create new account |
| POST | `/api/v1/auth/login` | Get access + refresh tokens |
| POST | `/api/v1/auth/refresh` | Refresh access token |
| POST | `/api/v1/auth/logout` | Invalidate refresh token |

### Workspaces
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/workspaces` | List user's workspaces |
| POST | `/api/v1/workspaces` | Create workspace |
| POST | `/api/v1/workspaces/:id/invite` | Invite member |
| DELETE | `/api/v1/workspaces/:id` | Delete workspace |

### Projects
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/:id/projects` | List projects |
| POST | `/api/v1/workspaces/:id/projects` | Create project |

### Tasks
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/projects/:id/tasks` | List tasks |
| POST | `/api/v1/projects/:id/tasks` | Create task |
| PATCH | `/api/v1/tasks/:id` | Update task |
| DELETE | `/api/v1/tasks/:id` | Delete task |
| POST | `/api/v1/tasks/:id/comments` | Add comment |

## WebSocket Events

### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `join-project` | `{ projectId }` | Join project room |
| `leave-project` | `{ projectId }` | Leave project room |

### Server → Client
| Event | Payload | Description |
|-------|---------|-------------|
| `task-created` | Task object | New task added |
| `task-updated` | Task object | Task modified |
| `task-deleted` | `{ taskId }` | Task removed |
| `comment-added` | Comment object | New comment |

## Deployment

See [DEPLOY.md](DEPLOY.md) for complete deployment instructions.

### Quick Deploy Options

| Component | Platform | Cost |
|-----------|----------|------|
| Backend | Render | Free |
| Frontend | Vercel | Free |
| Database | MongoDB Atlas | Free (M0) |
| Cache | Render Redis | Free |

## Environment Variables

### Backend
| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3001` |
| `NODE_ENV` | Environment | `development` |
| `MONGODB_URI` | MongoDB connection string | Required |
| `REDIS_URL` | Redis connection string | Required |
| `JWT_SECRET` | JWT signing secret (32+ chars) | Required |
| `JWT_REFRESH_SECRET` | Refresh token secret | Required |
| `CORS_ORIGIN` | Allowed frontend URL | `http://localhost:5173` |

### Frontend
| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API URL | `http://localhost:3001` |
| `VITE_WS_URL` | WebSocket URL | `http://localhost:3001` |

## Testing

```bash
# Backend tests
cd backend
if find src -type f \( -name '*.test.ts' -o -name '*.spec.ts' \) | grep -q .; then npm test; else echo "No backend tests yet"; fi

# Backend type check
cd backend && npm run lint

# Frontend type check
cd frontend && npm run lint

# Frontend production build
cd frontend && npm run build
```

## CI/CD

- GitHub Actions validates backend install, type-checking, tests, and build on changes under `task-manager-app/backend`.
- The backend test step is skipped automatically until test files are added under `task-manager-app/backend/src`.
- GitHub Actions validates frontend install, linting, and production build on changes under `task-manager-app/frontend`.
- Workflow file: `.github/workflows/ci.yml`

## License

MIT License - feel free to use this project for learning or as a starting point for your own task manager.

---

Built with passion using React, Node.js, and Socket.IO
