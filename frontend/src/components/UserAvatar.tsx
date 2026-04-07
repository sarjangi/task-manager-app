import './UserAvatar.css';

interface UserAvatarProps {
  name: string;
  avatarUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showOnlineStatus?: boolean;
  isOnline?: boolean;
  className?: string;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function getAvatarColor(name: string): string {
  const colors = [
    '#f87171', // red
    '#fb923c', // orange
    '#fbbf24', // yellow
    '#a3e635', // lime
    '#34d399', // emerald
    '#22d3d8', // cyan
    '#60a5fa', // blue
    '#a78bfa', // violet
    '#f472b6', // pink
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

const sizeMap = {
  xs: 20,
  sm: 24,
  md: 32,
  lg: 40,
};

export default function UserAvatar({ 
  name, 
  avatarUrl, 
  size = 'sm', 
  showOnlineStatus = false,
  isOnline = false,
  className = ''
}: UserAvatarProps) {
  const pixelSize = sizeMap[size];
  const fontSize = pixelSize * 0.4;

  return (
    <div 
      className={`user-avatar-wrapper size-${size} ${className}`}
      title={name}
    >
      {avatarUrl ? (
        <img 
          src={avatarUrl} 
          alt={name}
          className="user-avatar-img"
          style={{ width: pixelSize, height: pixelSize }}
        />
      ) : (
        <div 
          className="user-avatar-initials"
          style={{ 
            width: pixelSize, 
            height: pixelSize,
            fontSize,
            backgroundColor: getAvatarColor(name)
          }}
        >
          {getInitials(name)}
        </div>
      )}
      {showOnlineStatus && (
        <span className={`online-status-dot ${isOnline ? 'online' : 'offline'}`} />
      )}
    </div>
  );
}

// Export utilities for use elsewhere
export { getInitials, getAvatarColor };
