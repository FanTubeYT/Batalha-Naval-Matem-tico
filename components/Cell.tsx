import React from 'react';
import { CellData, CellStatus, HeroSquad } from '../types';
import { MonsterIcon } from './Icons';

interface CellProps {
  data: CellData;
  sunkSquad: HeroSquad | null;
  squadIcons: Record<string, string>;
  onClick: () => void;
  disabled: boolean;
}

export const Cell: React.FC<CellProps> = ({ data, sunkSquad, squadIcons, onClick, disabled }) => {
  const baseClasses = "w-full h-full aspect-square border transition-colors duration-200 flex items-center justify-center";
  const statusClasses = {
    [CellStatus.EMPTY]: "bg-blue-900/40 border-cyan-400/20 hover:bg-cyan-400/20 cursor-pointer",
    [CellStatus.HERO]: "bg-purple-500/30 border-purple-400",
    [CellStatus.HIT]: "bg-green-500/30 border-green-400 text-green-400",
    [CellStatus.MISS]: "bg-red-500/30 border-red-400 text-red-400",
    [CellStatus.PREVIEW]: "bg-yellow-500/40 border-yellow-400 cursor-pointer",
  };
  
  const isDisabled = disabled || data.status === CellStatus.HIT || data.status === CellStatus.MISS;
  // Make HERO cells clickable during placement, but not during attack.
  const isClickable = !isDisabled && (data.status !== CellStatus.HERO || disabled === false);
  const classes = `${baseClasses} ${statusClasses[data.status]} ${!isClickable ? 'cursor-not-allowed !bg-opacity-50' : ''}`;

  const renderContent = () => {
    if (data.status === CellStatus.MISS) {
      return <MonsterIcon className="text-3xl" />;
    }
    if (data.status === CellStatus.HIT && sunkSquad && squadIcons[sunkSquad.class]) {
      return (
        <img 
          src={squadIcons[sunkSquad.class]} 
          alt={`Ícone ${sunkSquad.name}`} 
          className="w-full h-full p-1 object-cover" 
        />
      );
    }
    return null;
  };

  return (
    <div className={classes} onClick={isClickable ? onClick : undefined}>
      {renderContent()}
    </div>
  );
};
