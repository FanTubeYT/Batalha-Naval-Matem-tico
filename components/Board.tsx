import React from 'react';
import { BoardState, HeroSquad, CellStatus } from '../types';
import { Cell } from './Cell';

interface BoardProps {
  boardState: BoardState;
  heroSquads: Map<string, HeroSquad>;
  squadIcons: Record<string, string>;
  onCellClick: (row: number, col: number) => void;
  disabled: boolean;
  showShips?: boolean; // New prop to control ship visibility
  onCellHover?: (row: number, col: number) => void;
  onMouseLeave?: () => void;
}

export const Board: React.FC<BoardProps> = ({ 
  boardState, 
  heroSquads, 
  squadIcons, 
  onCellClick, 
  disabled, 
  showShips = true,
  onCellHover,
  onMouseLeave
}) => {
  return (
    <div 
      className="grid grid-cols-10 gap-1 p-2 bg-slate-800/50 border-2 border-cyan-400/50 rounded-lg shadow-lg"
      onMouseLeave={onMouseLeave}
    >
      {boardState.map((row, rowIndex) =>
        row.map((cell, colIndex) => {
          const cellToRender = { ...cell };
          // Hide hero locations on the opponent's attack board
          if (!showShips && cellToRender.status === CellStatus.HERO) {
            cellToRender.status = CellStatus.EMPTY;
            cellToRender.heroId = null;
          }
          
          const sunkSquad = cell.heroId && heroSquads.get(cell.heroId)?.isSunk 
            ? heroSquads.get(cell.heroId) 
            : null;
            
          return (
            <div 
              key={`${rowIndex}-${colIndex}`}
              onMouseEnter={onCellHover ? () => onCellHover(rowIndex, colIndex) : undefined}
            >
              <Cell
                data={cellToRender}
                sunkSquad={sunkSquad as HeroSquad | null}
                squadIcons={squadIcons}
                onClick={() => onCellClick(rowIndex, colIndex)}
                disabled={disabled}
              />
            </div>
          );
        })
      )}
    </div>
  );
};
