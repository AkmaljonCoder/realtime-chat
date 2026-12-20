import {
  Bot,
  Cat,
  Coffee,
  Crown,
  Dog,
  Flame,
  Gamepad2,
  Ghost,
  Heart,
  Music,
  Rocket,
  Smile,
  Star,
  User,
  UserRound,
  Zap,
} from 'lucide-react';

// Keys must match server/src/data/constants.js
export const AVATARS = [
  { key: 'user', label: 'User', Icon: User },
  { key: 'user-round', label: 'Person', Icon: UserRound },
  { key: 'smile', label: 'Smile', Icon: Smile },
  { key: 'ghost', label: 'Ghost', Icon: Ghost },
  { key: 'cat', label: 'Cat', Icon: Cat },
  { key: 'dog', label: 'Dog', Icon: Dog },
  { key: 'bot', label: 'Bot', Icon: Bot },
  { key: 'rocket', label: 'Rocket', Icon: Rocket },
  { key: 'gamepad', label: 'Gamepad', Icon: Gamepad2 },
  { key: 'crown', label: 'Crown', Icon: Crown },
  { key: 'zap', label: 'Zap', Icon: Zap },
  { key: 'heart', label: 'Heart', Icon: Heart },
  { key: 'flame', label: 'Flame', Icon: Flame },
  { key: 'star', label: 'Star', Icon: Star },
  { key: 'coffee', label: 'Coffee', Icon: Coffee },
  { key: 'music', label: 'Music', Icon: Music },
];

export const AVATAR_ICONS = Object.fromEntries(AVATARS.map(({ key, Icon }) => [key, Icon]));

export const AVATAR_COLORS = [
  { value: '#4f46e5', label: 'Indigo' },
  { value: '#7c3aed', label: 'Violet' },
  { value: '#db2777', label: 'Pink' },
  { value: '#dc2626', label: 'Red' },
  { value: '#ea580c', label: 'Orange' },
  { value: '#d97706', label: 'Amber' },
  { value: '#16a34a', label: 'Green' },
  { value: '#0d9488', label: 'Teal' },
  { value: '#0284c7', label: 'Sky' },
  { value: '#475569', label: 'Slate' },
];

export function randomItem(list) {
  return list[Math.floor(Math.random() * list.length)];
}
