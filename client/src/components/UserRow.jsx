import { memo } from 'react';
import { isAdminRole } from '../utils/constants.js';
import { Avatar } from './Avatar.jsx';

export const UserRow = memo(function UserRow({ user, isCurrent }) {
  const status = user.isOnline ? 'online' : 'offline';

  return (
    <li className={`user-row user-row--${status}`} data-user-id={user.id}>
      <Avatar avatar={user.avatar} color={user.avatarColor} size={32} status={status} />
      <span className="user-row__name">{user.name}</span>
      {isAdminRole(user.role) && <span className="tag tag--admin">admin</span>}
      {isCurrent && <span className="tag">you</span>}
      <span className="visually-hidden">{user.isOnline ? 'online' : 'offline'}</span>
    </li>
  );
});
