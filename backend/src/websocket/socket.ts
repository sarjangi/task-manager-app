import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { createAdapter } from '@socket.io/redis-adapter';
import { createRedisClient, env } from '../config/index.js';

interface OnlineUser {
  odId: string;
  odName: string;
  socketId: string;
  joinedAt: Date;
}

// Track online users per project
const projectUsers = new Map<string, Map<string, OnlineUser>>();

function getOnlineUsers(projectId: string): OnlineUser[] {
  const users = projectUsers.get(projectId);
  return users ? Array.from(users.values()) : [];
}

function broadcastOnlineUsers(io: SocketIOServer, projectId: string) {
  const room = `project:${projectId}`;
  const users = getOnlineUsers(projectId);
  io.to(room).emit('users:online', { users });
}

export function setupSocketIO(httpServer: HTTPServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN,
      credentials: true,
    },
    pingInterval: env.SOCKET_IO_PING_INTERVAL,
    pingTimeout: env.SOCKET_IO_PING_TIMEOUT,
  });

  // Set up Redis adapter for scaling
  const pubClient = createRedisClient();
  const subClient = pubClient.duplicate();
  
  io.adapter(createAdapter(pubClient, subClient));

  // Connection handler
  io.on('connection', (socket: Socket) => {
    console.log(`✅ Client connected: ${socket.id}`);
    
    // Store user data on the socket
    let currentProjectId: string | null = null;
    let currentUser: { id: string; name: string } | null = null;

    // Handle client joining a project room with user info
    socket.on('join-project', (data: { projectId: string; userId?: string; userName?: string }) => {
      const room = `project:${data.projectId}`;
      
      // Leave previous project if any
      if (currentProjectId && currentProjectId !== data.projectId) {
        socket.leave(`project:${currentProjectId}`);
        if (currentUser) {
          const prevUsers = projectUsers.get(currentProjectId);
          if (prevUsers) {
            prevUsers.delete(socket.id);
            broadcastOnlineUsers(io, currentProjectId);
          }
        }
      }
      
      socket.join(room);
      currentProjectId = data.projectId;
      
      // Track user presence if user info provided
      if (data.userId && data.userName) {
        currentUser = { id: data.userId, name: data.userName };
        
        if (!projectUsers.has(data.projectId)) {
          projectUsers.set(data.projectId, new Map());
        }
        
        const users = projectUsers.get(data.projectId)!;
        users.set(socket.id, {
          odId: data.userId,
          odName: data.userName,
          socketId: socket.id,
          joinedAt: new Date(),
        });
        
        // Broadcast updated user list to all in room
        broadcastOnlineUsers(io, data.projectId);
        
        // Notify others that user joined
        socket.to(room).emit('user:joined', {
          userId: data.userId,
          userName: data.userName,
        });
      }
      
      console.log(`👥 Client ${socket.id} joined room: ${room}`);
      socket.emit('joined-project', { projectId: data.projectId });
    });

    // Handle client leaving a project room
    socket.on('leave-project', (data: { projectId: string }) => {
      const room = `project:${data.projectId}`;
      socket.leave(room);
      
      // Remove from presence tracking
      const users = projectUsers.get(data.projectId);
      if (users && currentUser) {
        users.delete(socket.id);
        broadcastOnlineUsers(io, data.projectId);
        
        // Notify others that user left
        socket.to(room).emit('user:left', {
          userId: currentUser.id,
          userName: currentUser.name,
        });
      }
      
      currentProjectId = null;
      currentUser = null;
      console.log(`👋 Client ${socket.id} left room: ${room}`);
    });

    // Handle typing indicator
    socket.on('user:typing', (data: { taskId: string }) => {
      if (currentProjectId && currentUser) {
        socket.to(`project:${currentProjectId}`).emit('user:typing', {
          userId: currentUser.id,
          userName: currentUser.name,
          taskId: data.taskId,
        });
      }
    });

    socket.on('user:stopped-typing', (data: { taskId: string }) => {
      if (currentProjectId && currentUser) {
        socket.to(`project:${currentProjectId}`).emit('user:stopped-typing', {
          userId: currentUser.id,
          taskId: data.taskId,
        });
      }
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      console.log(`❌ Client disconnected: ${socket.id} (${reason})`);
      
      // Clean up presence on disconnect
      if (currentProjectId) {
        const users = projectUsers.get(currentProjectId);
        if (users) {
          users.delete(socket.id);
          broadcastOnlineUsers(io, currentProjectId);
          
          // Notify others that user left
          if (currentUser) {
            io.to(`project:${currentProjectId}`).emit('user:left', {
              userId: currentUser.id,
              userName: currentUser.name,
            });
          }
        }
      }
    });

    // Basic ping-pong for testing
    socket.on('ping', () => {
      socket.emit('pong', { timestamp: Date.now() });
    });
  });

  console.log('✅ Socket.IO server initialized');
  
  return io;
}
