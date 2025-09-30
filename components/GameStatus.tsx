
import React from 'react';
import { ExplosionIcon } from './Icons';

interface GameStatusProps {
  message: string | null;
  isHit: boolean | null;
}

export const GameStatus: React.FC<GameStatusProps> = ({ message, isHit }) => {
    if (!message) return <div className="h-12 mt-4"></div>;

    const baseClasses = "mt-4 text-xl font-bold font-orbitron p-3 rounded-lg text-center transition-all duration-300 transform";
    const colorClasses = isHit
        ? "bg-green-500/20 text-green-300 border border-green-400"
        : "bg-red-500/20 text-red-300 border border-red-400";

    return (
        <div className={`${baseClasses} ${colorClasses} animate-pulse`}>
            {isHit && <ExplosionIcon className="inline-block text-2xl mr-2" />}
            {message}
        </div>
    );
};
