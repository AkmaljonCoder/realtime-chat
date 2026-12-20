import { Activity } from 'lucide-react';

export function Logo({ size = 32, showName = true }) {
  return (
    <span className="logo">
      <span className="logo__mark" style={{ '--logo-size': `${size}px` }}>
        <Activity size={Math.round(size * 0.56)} strokeWidth={2.5} aria-hidden="true" />
      </span>
      {showName && <span className="logo__name">Pulse</span>}
    </span>
  );
}
