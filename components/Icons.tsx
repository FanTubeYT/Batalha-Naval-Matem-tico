
import React from 'react';

interface IconProps {
  className?: string;
}

export const MonsterIcon: React.FC<IconProps> = ({ className }) => (
    <span className={className} role="img" aria-label="monster">😈</span>
);

export const ExplosionIcon: React.FC<IconProps> = ({ className }) => (
    <span className={className} role="img" aria-label="explosion">💥</span>
);
