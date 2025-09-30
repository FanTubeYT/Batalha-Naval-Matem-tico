
import React from 'react';
import { HeroSquad } from '../types';
import { HERO_SQUADS_CONFIG } from '../constants';

interface SquadStatusProps {
  heroSquads: Map<string, HeroSquad>;
  squadIcons: Record<string, string>;
}

export const SquadStatus: React.FC<SquadStatusProps> = ({ heroSquads, squadIcons }) => {
  const squads = HERO_SQUADS_CONFIG.map(config => heroSquads.get(config.id)).filter(Boolean) as HeroSquad[];

  if (squads.length === 0) {
    return null;
  }

  return (
    <aside className="w-full md:w-72 lg:w-80 bg-slate-800/50 border-2 border-cyan-400/50 rounded-lg shadow-lg p-4 self-start">
      <h2 className="text-2xl font-orbitron text-cyan-300 text-center border-b-2 border-cyan-400/30 pb-2 mb-4">Status da Frota</h2>
      <ul className="space-y-3">
        {squads.map(squad => (
          <li key={squad.id} className={`flex items-center gap-4 p-2 rounded-md transition-all duration-300 ${squad.isSunk ? 'bg-red-900/40 opacity-60' : 'bg-slate-700/50'}`}>
            {squadIcons[squad.class] && (
              <img 
                src={squadIcons[squad.class]} 
                alt={`Ícone do ${squad.name}`} 
                className="w-12 h-12 bg-slate-900 rounded-md p-1 object-cover"
              />
            )}
            <div className="flex-grow">
              <h3 className="font-bold text-white">{squad.name}</h3>
              <div className="flex items-center gap-1 mt-1" aria-label={`Tamanho do esquadrão: ${squad.size}`}>
                {Array.from({ length: squad.size }).map((_, i) => (
                  <div 
                    key={i} 
                    className={`h-2 flex-1 rounded-sm transition-colors ${i < squad.hits ? 'bg-red-500' : 'bg-green-500'}`}
                  ></div>
                ))}
              </div>
              <p className={`text-xs font-semibold uppercase mt-1 ${squad.isSunk ? 'text-red-400' : 'text-green-400'}`}>
                {squad.isSunk ? 'Derrotado' : 'Operacional'}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </aside>
  );
};
