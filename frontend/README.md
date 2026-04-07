# Real-Time Task Manager - Frontend

React + TypeScript + Socket.IO frontend for the Real-Time Task Manager.

## Features

- 📋 **Kanban Board** with 3 columns (To Do, In Progress, Done)
- 🔄 **Real-time updates** via Socket.IO
- 🎯 **Drag-and-drop** tasks between columns
- ✨ **Optimistic UI updates** for instant feedback
- 🎨 **Beautiful gradient UI** with smooth animations
- 📱 **Responsive design** for mobile and desktop

## Tech Stack

- **React 19** - UI library
- **TypeScript 5.9** - Type safety
- **Vite 7.3** - Fast build tool
- **Socket.IO Client 4.8** - Real-time WebSocket communication
- **Axios 1.7** - HTTP client with interceptors
- **date-fns 4.1** - Date formatting

## Prerequisites

- Node.js 22+
- Backend server running on http://localhost:3001
- MongoDB and Redis running (via Docker)

## Installation

```bash
# Install dependencies
npm install
```

## Configuration

The `.env` file contains:

```env
VITE_API_URL=http://localhost:3001/api/v1
VITE_WS_URL=http://localhost:3001
VITE_DEV_TOKEN=<your-jwt-token>
VITE_PROJECT_ID=<your-project-id>
```

**Note:** The `.env` file is pre-configured with test data from the backend setup script. The JWT token expires after 24 hours.

## Development

```bash
# Start dev server on http://localhost:5174
npm run dev
```

The dev server will:
- Automatically proxy API requests to http://localhost:3001/api/v1
- Pass through WebSocket connections to http://localhost:3001
- Hot reload on file changes

## Build

```bash
# Type-check and build for production
npm run build

# Preview production build
npm run preview
```

## Project Structure

```
src/
├── components/        # React components
│   ├── TaskBoard.tsx    # Main Kanban board
│   ├── TaskColumn.tsx   # Column container
│   ├── TaskCard.tsx     # Individual task card
│   └── NewTaskForm.tsx  # Create task modal
├── lib/              # Utilities
│   └── api.ts          # Axios API client
├── types/            # TypeScript types
│   └── index.ts        # Task, User, Status types
├── App.tsx           # Main app with Socket.IO
├── main.tsx          # React entry point
└── index.css         # Global styles
```

## API Client

The `api.ts` file provides a typed API client:

```typescript
import { taskApi } from './lib/api';

// Get all tasks for a project
const tasks = await taskApi.getTasks(projectId);

// Create a new task
const task = await taskApi.createTask({
  project_id: projectId,
  title: 'New task',
  status: 'todo',
  priority: 'medium'
});

// Update a task
await taskApi.updateTask(taskId, { status: 'done' });

// Delete a task
await taskApi.deleteTask(taskId);
```

## Socket.IO Events

The frontend listens for these real-time events:

- `task:created` - New task added
- `task:updated` - Task modified
- `task:deleted` - Task removed
- `tasks:reordered` - Task order changed

## Testing

1. **Start the backend server:**
   ```bash
   cd ../backend
   npm run dev
   ```

2. **Start the frontend:**
   ```bash
   npm run dev
   ```

3. **Open http://localhost:5174** in your browser

4. **Test features:**
   - ✅ Verify connection status shows "🟢 Connected"
   - ✅ See existing tasks from backend
   - ✅ Create new task via "+ New Task" button
   - ✅ Drag task between columns
   - ✅ Edit task title (click to edit)
   - ✅ Change priority (click priority badge)
   - ✅ Delete task (🗑️ icon)

5. **Test real-time updates:**
   - Open two browser tabs
   - Create/update/delete task in one tab
   - See instant updates in the other tab

## Troubleshooting

**Connection shows "Disconnected":**
- Ensure backend server is running on port 3001
- Check browser console for WebSocket errors
- Verify MongoDB and Redis containers are running

**401 Unauthorized errors:**
- JWT token in `.env` may have expired (24h lifetime)
- Run `npm run setup-test-data` in backend to regenerate

**Tasks not loading:**
- Check network tab for API errors
- Verify `VITE_PROJECT_ID` in `.env` matches your backend data
- Check backend logs for errors

**Drag-and-drop not working:**
- Native HTML5 drag-and-drop is used (no external library needed)
- Ensure tasks have `draggable` attribute
- Check for JavaScript errors in console

## Production Considerations

For production deployment:

1. **Build optimized bundle:**
   ```bash
   npm run build
   ```

2. **Deploy to Vercel/Netlify:**
   - Connect GitHub repository
   - Set environment variables
   - Configure API URL for production backend

3. **Update CORS in backend:**
   ```typescript
   // backend/src/app.ts
   cors({
     origin: 'https://your-frontend-domain.com',
     credentials: true
   })
   ```

4. **Implement proper authentication:**
   - Add login page
   - Store JWT in httpOnly cookie or localStorage
   - Add token refresh logic

## License

MIT
