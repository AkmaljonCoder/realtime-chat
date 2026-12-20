import { User } from 'lucide-react';
import { AVATAR_ICONS } from '../utils/avatars.js';

/** Colored circle with a Lucide icon. `status` adds an online/offline dot. */
export function Avatar({ avatar, color, size = 36, status, label }) {
  const Icon = AVATAR_ICONS[avatar] ?? User;

  return (
    <span
      className="avatar"
      style={{ '--avatar-color': color, '--avatar-size': `${size}px` }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <Icon size={Math.round(size * 0.52)} strokeWidth={2.1} aria-hidden="true" />
      {status && <span className={`avatar__status avatar__status--${status}`} />}
    </span>
  );
}
