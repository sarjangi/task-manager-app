import http from 'http';
import { createApp } from './app.js';
import { connectDatabase, env } from './config/index.js';
import { setupSocketIO } from './websocket/socket.js';

async function startServer() {
  try {
    // Connect to MongoDB
    await connectDatabase();

    // Create Express app
    const app = createApp();

    // Create HTTP server
    const httpServer = http.createServer(app);

    // Set up Socket.IO
    const io = setupSocketIO(httpServer);

    // Make io available to routes (if needed)
    app.set('io', io);

    // Start server
    httpServer.listen(env.PORT, () => {
      console.log(`
🚀 Server running on port ${env.PORT}
📡 Environment: ${env.NODE_ENV}
🌐 Health check: http://localhost:${env.PORT}/health
      `);
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log('SIGTERM received, closing server gracefully');
      httpServer.close(() => {
        console.log('Server closed');
        process.exit(0);
      });
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
