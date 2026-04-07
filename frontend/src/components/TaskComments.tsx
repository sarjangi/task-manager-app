import { useCallback, useEffect, useRef, useState } from 'react';
import type { Comment } from '../types';
import { taskApi } from '../lib/api';
import { Socket } from 'socket.io-client';

interface TypingUser {
  userId: string;
  userName: string;
}

interface TaskCommentsProps {
  taskId: string;
  socket: Socket | null;
  currentUserId: string;
}

export default function TaskComments({ taskId, socket, currentUserId }: TaskCommentsProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  useEffect(() => {
    const fetchComments = async () => {
      try {
        setLoading(true);
        const data = await taskApi.getComments(taskId);
        setComments(data);
        setError(null);
      } catch (err: unknown) {
        setError('Failed to load comments');
      } finally {
        setLoading(false);
      }
    };
    fetchComments();
  }, [taskId]);

  useEffect(() => {
    if (!socket) return;
    const handler = (payload: { taskId: string; comment: Comment }) => {
      if (payload.taskId === taskId) {
        setComments((prev) => [...prev, payload.comment]);
      }
    };
    socket.on('comment:created', handler);
    return () => {
      socket.off('comment:created', handler);
    };
  }, [socket, taskId]);

  // Typing indicator listeners
  useEffect(() => {
    if (!socket) return;

    const handleTyping = (data: { userId: string; userName: string; taskId: string }) => {
      if (data.taskId === taskId && data.userId !== currentUserId) {
        setTypingUsers((prev) => {
          if (prev.some((u) => u.userId === data.userId)) return prev;
          return [...prev, { userId: data.userId, userName: data.userName }];
        });
      }
    };

    const handleStoppedTyping = (data: { userId: string; taskId: string }) => {
      if (data.taskId === taskId) {
        setTypingUsers((prev) => prev.filter((u) => u.userId !== data.userId));
      }
    };

    socket.on('user:typing', handleTyping);
    socket.on('user:stopped-typing', handleStoppedTyping);

    return () => {
      socket.off('user:typing', handleTyping);
      socket.off('user:stopped-typing', handleStoppedTyping);
    };
  }, [socket, taskId, currentUserId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [comments]);

  // Emit typing events
  const emitTyping = useCallback(() => {
    if (!socket) return;

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit('user:typing', { taskId });
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set timeout to emit stopped typing
    typingTimeoutRef.current = setTimeout(() => {
      isTypingRef.current = false;
      socket.emit('user:stopped-typing', { taskId });
    }, 2000);
  }, [socket, taskId]);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value);
    if (e.target.value.trim()) {
      emitTyping();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    // Stop typing indicator
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    if (isTypingRef.current && socket) {
      isTypingRef.current = false;
      socket.emit('user:stopped-typing', { taskId });
    }

    try {
      await taskApi.addComment(taskId, text.trim());
      setText('');
      // Optimistic update is handled by socket event
    } catch {
      setError('Failed to add comment');
    }
  };

  return (
    <div className="task-comments">
      <h5>Comments</h5>
      {loading ? (
        <div>Loading comments...</div>
      ) : error ? (
        <div className="error">{error}</div>
      ) : (
        <div className="comments-list">
          {comments.length === 0 ? (
            <div className="no-comments">No comments yet.</div>
          ) : (
            comments.map((c, i) => (
              <div
                key={i}
                className={
                  'comment-item' + (c.userId === currentUserId ? ' mine' : '')
                }
              >
                <span className="comment-author">
                  {c.userId === currentUserId ? 'You' : c.userId}
                </span>
                <span className="comment-text">{c.text}</span>
                <span className="comment-date">
                  {new Date(c.createdAt).toLocaleString()}
                </span>
              </div>
            ))
          )}
          {typingUsers.length > 0 && (
            <div className="typing-indicator">
              <span className="typing-dots">
                <span></span>
                <span></span>
                <span></span>
              </span>
              <span className="typing-text">
                {typingUsers.map((u) => u.userName).join(', ')}{' '}
                {typingUsers.length === 1 ? 'is' : 'are'} typing...
              </span>
            </div>
          )}
          <div ref={endRef} />
        </div>
      )}
      <form className="comment-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={text}
          onChange={handleTextChange}
          placeholder="Add a comment..."
          disabled={loading}
        />
        <button type="submit" disabled={loading || !text.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}
