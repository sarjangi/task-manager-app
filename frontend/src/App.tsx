import { useEffect, useState, lazy, Suspense } from 'react';
import { io, Socket } from 'socket.io-client';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { WorkspaceProvider, useWorkspace } from './contexts/WorkspaceContext';
import { ToastProvider } from './contexts/ToastContext';
import { ToastContainer } from './components/Toast';
import UserAvatar from './components/UserAvatar';
import WorkspaceSelector from './components/WorkspaceSelector';
import { WorkspaceSettingsModal } from './components/WorkspaceSettingsModal';
import devLog from './lib/devLog';
import './App.css';

// Lazy load route-level components for better initial load
const LoginPage = lazy(() => import('./components/LoginPage').then(m => ({ default: m.LoginPage })));
const SignupPage = lazy(() => import('./components/SignupPage').then(m => ({ default: m.SignupPage })));
const TaskBoard = lazy(() => import('./components/TaskBoard'));

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:3001';

function MainApp() {
  const { user, token, logout } = useAuth();
  const { currentProject, currentWorkspace, isLoading: workspaceLoading } = useWorkspace();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [currentRoom, setCurrentRoom] = useState<string | null>(null);
  const [showWorkspaceSettings, setShowWorkspaceSettings] = useState(false);

  // Socket connection management
  useEffect(() => {
    if (!token) return;

    const socketInstance = io(WS_URL, {
      transports: ['websocket', 'polling'],
      auth: { token },
    });

    socketInstance.on('connect', () => {
      devLog.log('🔌 Socket connected:', socketInstance.id);
      setConnected(true);
    });

    socketInstance.on('joined-project', (data) => {
      devLog.log('✅ Joined project room:', data.projectId);
      setCurrentRoom(data.projectId);
    });

    socketInstance.on('disconnect', () => {
      devLog.log('❌ Socket.IO disconnected');
      setConnected(false);
      setCurrentRoom(null);
    });

    socketInstance.on('connect_error', (error) => {
      console.error('Socket.IO connection error:', error);
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.close();
    };
  }, [token]);

  // Join project room when current project changes
  useEffect(() => {
    if (!socket || !connected || !currentProject || !user) return;

    // Leave previous room if different
    if (currentRoom && currentRoom !== currentProject._id) {
      devLog.log('📤 Leaving project:', currentRoom);
      socket.emit('leave-project', { projectId: currentRoom });
    }

    // Join new project room
    devLog.log('📤 Joining project:', currentProject._id);
    socket.emit('join-project', {
      projectId: currentProject._id,
      userId: user._id,
      userName: user.name,
    });
  }, [socket, connected, currentProject, user]);

  if (workspaceLoading) {
    return (
      <div className="app">
        <div className="loading-container">
          <div className="loading-spinner"></div>
        </div>
      </div>
    );
  }

  if (!currentProject) {
    return (
      <div className="app">
        <header className="app-header">
          <div className="header-content">
            <h1>📋 Task Manager</h1>
            <div className="header-right">
              <WorkspaceSelector onSettingsClick={() => setShowWorkspaceSettings(true)} />
              <div className="user-profile">
                <UserAvatar name={user!.name} size="md" showOnlineStatus isOnline={connected} />
                <span className="user-name">{user!.name}</span>
              </div>
              <button className="logout-button" onClick={logout}>
                Logout
              </button>
            </div>
          </div>
        </header>
        <main className="app-main">
          <div className="no-project-message">
            <h2>No project selected</h2>
            <p>Create or select a workspace and project to get started</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <h1>📋 Task Manager</h1>
          <div className="header-right">
            <WorkspaceSelector onSettingsClick={() => setShowWorkspaceSettings(true)} />
            <div className="connection-status">
              <span className={`status-indicator ${connected ? 'connected' : 'disconnected'}`}>
                {connected ? '🟢' : '🔴'}
              </span>
            </div>
            <div className="user-profile">
              <UserAvatar name={user!.name} size="md" showOnlineStatus isOnline={connected} />
              <span className="user-name">{user!.name}</span>
            </div>
            <button className="logout-button" onClick={logout}>
              Logout
            </button>
          </div>
        </div>
      </header>
      <main className="app-main">
        <Suspense fallback={<div className="loading-container"><div className="loading-spinner"></div></div>}>
          <TaskBoard projectId={currentProject._id} socket={socket} />
        </Suspense>
      </main>

      {/* Workspace Settings Modal */}
      {showWorkspaceSettings && currentWorkspace && (
        <WorkspaceSettingsModal
          workspace={currentWorkspace}
          onClose={() => setShowWorkspaceSettings(false)}
        />
      )}
    </div>
  );
}

function AppContent() {
  const { user, token, isLoading } = useAuth();
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  if (isLoading) {
    return (
      <div className="app">
        <div className="loading-container">
          <div className="loading-spinner"></div>
        </div>
      </div>
    );
  }

  const LoadingFallback = (
    <div className="app">
      <div className="loading-container">
        <div className="loading-spinner"></div>
      </div>
    </div>
  );

  if (!user || !token) {
    if (authMode === 'login') {
      return (
        <Suspense fallback={LoadingFallback}>
          <LoginPage onSwitchToSignup={() => setAuthMode('signup')} />
        </Suspense>
      );
    }
    return (
      <Suspense fallback={LoadingFallback}>
        <SignupPage onSwitchToLogin={() => setAuthMode('login')} />
      </Suspense>
    );
  }

  return (
    <WorkspaceProvider>
      <MainApp />
    </WorkspaceProvider>
  );
}

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppContent />
        <ToastContainer />
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
