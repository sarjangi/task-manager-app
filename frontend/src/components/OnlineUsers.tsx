import type { OnlineUser } from '../types';
import './OnlineUsers.css';

interface OnlineUsersProps {
  users: OnlineUser[];
  currentUserId: string;
}

// Generate consistent color from user name
function getAvatarColor(name: string): string {
  const colors = [
    '#f472b6', // pink
    '#a78bfa', // purple
    '#60a5fa', // blue
    '#34d399', // green
    '#fbbf24', // yellow
    '#fb923c', // orange
    '#f87171', // red
    '#2dd4bf', // teal
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

const OnlineUsers: React.FC<OnlineUsersProps> = ({ users, currentUserId }) => {
  const uniqueUsers = users.filter(
    (user, index, self) =>
      index === self.findIndex((u) => u.odId === user.odId)
  );

  if (uniqueUsers.length === 0) {
    return null;
  }

  return (
    <div className="online-users">
      <div className="online-users-label">
        <span className="pulse-dot"></span>
        <span>{uniqueUsers.length} online</span>
      </div>
      <div className="online-users-avatars">
        {uniqueUsers.slice(0, 5).map((user) => (
          <div
            key={user.odId}
            className={`user-avatar ${user.odId === currentUserId ? 'current-user' : ''}`}
            style={{ backgroundColor: getAvatarColor(user.odName) }}
            title={user.odId === currentUserId ? `${user.odName} (you)` : user.odName}
          >
            {getInitials(user.odName)}
          </div>
        ))}
        {uniqueUsers.length > 5 && (
          <div className="user-avatar more-users">
            +{uniqueUsers.length - 5}
          </div>
        )}
      </div>
    </div>
  );
};

export default OnlineUsers;
