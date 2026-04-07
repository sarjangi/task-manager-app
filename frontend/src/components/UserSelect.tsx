import { useState, useEffect, useRef } from 'react';
import type { User } from '../types';
import UserAvatar from './UserAvatar';
import './UserSelect.css';

interface UserSelectProps {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  placeholder?: string;
  onlineUserIds?: string[];
  availableUsers?: User[]; // Optional: pass workspace members
}

export default function UserSelect({ selectedIds, onChange, placeholder = 'Assign to...', onlineUserIds = [], availableUsers }: UserSelectProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Use provided users (workspace members) or empty array
    if (availableUsers) {
      setUsers(availableUsers);
    }
  }, [availableUsers]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedUsers = users.filter(u => selectedIds.includes(u._id));
  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  const toggleUser = (userId: string) => {
    if (selectedIds.includes(userId)) {
      onChange(selectedIds.filter(id => id !== userId));
    } else {
      onChange([...selectedIds, userId]);
    }
  };

  const removeUser = (userId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(selectedIds.filter(id => id !== userId));
  };

  return (
    <div className="user-select" ref={containerRef}>
      <div className="user-select-trigger" onClick={() => setIsOpen(!isOpen)}>
        {selectedUsers.length > 0 ? (
          <div className="selected-users">
            {selectedUsers.map(user => (
              <span key={user._id} className="selected-user-chip">
                <UserAvatar
                  name={user.name}
                  avatarUrl={user.avatar_url}
                  size="xs"
                  showOnlineStatus
                  isOnline={onlineUserIds.includes(user._id)}
                />
                <span className="chip-name">{user.name.split(' ')[0]}</span>
                <button 
                  className="chip-remove" 
                  onClick={(e) => removeUser(user._id, e)}
                  type="button"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        ) : (
          <span className="placeholder">{placeholder}</span>
        )}
        <span className="dropdown-arrow">▾</span>
      </div>

      {isOpen && (
        <div className="user-select-dropdown">
          <input
            type="text"
            className="user-search"
            placeholder="Search users..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            autoFocus
          />
          <div className="user-list">
            {filteredUsers.length === 0 ? (
              <div className="no-users">No users found</div>
            ) : (
              filteredUsers.map(user => (
                <div
                  key={user._id}
                  className={`user-option ${selectedIds.includes(user._id) ? 'selected' : ''}`}
                  onClick={() => toggleUser(user._id)}
                >
                  <UserAvatar
                    name={user.name}
                    avatarUrl={user.avatar_url}
                    size="md"
                    showOnlineStatus
                    isOnline={onlineUserIds.includes(user._id)}
                  />
                  <div className="user-info">
                    <span className="user-name">{user.name}</span>
                    <span className="user-email">{user.email}</span>
                  </div>
                  {selectedIds.includes(user._id) && (
                    <span className="check-icon">✓</span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
