import React, { useState, useMemo } from 'react';
import { BoardState, CellStatus, HeroSquad, Player, Position } from '../types';
import { Board } from './Board';
import { createEmptyBoard } from '../services/gameLogic';
import { Header } from './Header';
import { GameState } from '../types';

interface PlacementScreenProps {
  player: Player;
  roomCode: string | null;
  squadsConfig: Omit<HeroSquad, 'positions' | 'hits' | 'isSunk'>[];
  onPlacementComplete: (board: BoardState, squads: Map<string, HeroSquad>) => void;
}

export const PlacementScreen: React.FC<PlacementScreenProps> = ({ player, roomCode, squadsConfig, onPlacementComplete }) => {
  const [board, setBoard] = useState<BoardState>(createEmptyBoard());
  const [squads, setSquads] = useState<Map<string, HeroSquad>>(new Map());
  const [selectedSquadId, setSelectedSquadId] = useState<string | null>(squadsConfig[0].id);
  const [orientation, setOrientation] = useState<'horizontal' | 'vertical'>('horizontal');
  const [error, setError] = useState<string | null>(null);

  const placedSquadIds = useMemo(() => new Set(squads.keys()), [squads]);

  const clearPreview = () => {
    setBoard(currentBoard => currentBoard.map(row => row.map(cell => (
      cell.status === CellStatus.PREVIEW ? { ...cell, status: CellStatus.EMPTY } : cell
    ))));
  };

  const handleCellHover = (row: number, col: number) => {
    clearPreview();
    if (!selectedSquadId) return;

    const squadConfig = squadsConfig.find(s => s.id === selectedSquadId);
    if (!squadConfig) return;

    const newBoard = board.map(r => r.map(c => ({...c})));
    let canPlace = true;
    const positions: Position[] = [];

    for (let i = 0; i < squadConfig.size; i++) {
        const pos = {
            row: row + (orientation === 'vertical' ? i : 0),
            col: col + (orientation === 'horizontal' ? i : 0),
        };
        positions.push(pos);
        if (pos.row >= 10 || pos.col >= 10 || newBoard[pos.row][pos.col].heroId !== null) {
            canPlace = false;
        }
    }
    
    if(canPlace) {
        positions.forEach(pos => {
            newBoard[pos.row][pos.col].status = CellStatus.PREVIEW;
        });
        setBoard(newBoard);
    }
  };

  const handleCellClick = (row: number, col: number) => {
    setError(null);
    if (!selectedSquadId) {
      setError("Selecione uma frota para posicionar.");
      return;
    }

    const squadConfig = squadsConfig.find(s => s.id === selectedSquadId)!;
    const positions: Position[] = [];
    let canPlace = true;

    for (let i = 0; i < squadConfig.size; i++) {
      const pos = {
        row: row + (orientation === 'vertical' ? i : 0),
        col: col + (orientation === 'horizontal' ? i : 0),
      };
      if (pos.row >= 10 || pos.col >= 10 || board[pos.row][pos.col].heroId !== null) {
        canPlace = false;
        break;
      }
      positions.push(pos);
    }

    if (canPlace) {
      const newSquad: HeroSquad = { ...squadConfig, positions, hits: 0, isSunk: false };
      const newSquads = new Map(squads);
      newSquads.set(squadConfig.id, newSquad);
      setSquads(newSquads);

      const newBoard = board.map(r => r.map(c => ({...c})));
      positions.forEach(pos => {
        newBoard[pos.row][pos.col] = { status: CellStatus.HERO, heroId: squadConfig.id };
      });
      setBoard(newBoard);
      
      const nextSquad = squadsConfig.find(s => !newSquads.has(s.id));
      setSelectedSquadId(nextSquad ? nextSquad.id : null);
    } else {
      setError("Posição inválida. Verifique os limites do tabuleiro e sobreposições.");
      setTimeout(() => setError(null), 3000);
    }
  };
  
  const handleReady = () => {
    if (placedSquadIds.size < squadsConfig.length) {
      setError("Posicione o restante da frota para continuar.");
      setTimeout(() => setError(null), 3000);
    } else {
      clearPreview(); // Clean up board before submitting
      onPlacementComplete(board, squads);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col items-center p-4">
      {/* Fix: Replaced invalid GameState.MULTI_PLAYER_PLACEMENT with GameState.LOCAL_MULTI_PLAYER_PLACEMENT. */}
      <Header gameState={GameState.LOCAL_MULTI_PLAYER_PLACEMENT} currentPlayer={player} roomCode={roomCode} />
      <main className="w-full max-w-6xl flex flex-col lg:flex-row items-start justify-center gap-8 mt-4">
        <aside className="w-full lg:w-72 bg-slate-800/50 border-2 border-cyan-400/50 rounded-lg p-4">
            <h2 className="text-xl font-orbitron text-cyan-300 border-b-2 border-cyan-400/30 pb-2 mb-4">Frotas para Posicionar</h2>
            <ul className="space-y-2">
                {squadsConfig.map(s => {
                    const isPlaced = placedSquadIds.has(s.id);
                    const isSelected = s.id === selectedSquadId;
                    return (
                        <li key={s.id}
                            onClick={() => !isPlaced && setSelectedSquadId(s.id)}
                            className={`p-3 rounded-md cursor-pointer transition-all ${isPlaced ? 'bg-gray-600/50 opacity-50 cursor-not-allowed' : 'hover:bg-cyan-500/20'} ${isSelected ? 'ring-2 ring-yellow-400' : ''}`}
                        >
                            <p className="font-bold">{s.name}</p>
                            <p className="text-sm text-slate-300">Tamanho: {s.size} | Dificuldade: {s.difficulty}</p>
                        </li>
                    )
                })}
            </ul>
            <div className="mt-4 pt-4 border-t border-cyan-400/30 space-y-4">
                <button
                    onClick={() => setOrientation(o => o === 'horizontal' ? 'vertical' : 'horizontal')}
                    className="w-full bg-slate-600 hover:bg-slate-700 text-white font-bold py-2 px-4 rounded-lg"
                >
                    Girar: {orientation === 'horizontal' ? 'Horizontal' : 'Vertical'}
                </button>
                <button
                    onClick={handleReady}
                    className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-4 rounded-lg text-lg font-orbitron"
                >
                    Pronto
                </button>
                {error && <p className="text-red-400 text-center mt-2">{error}</p>}
            </div>
        </aside>
        <div className="flex-grow">
          <Board
            boardState={board}
            heroSquads={squads}
            squadIcons={{}} // No icons needed here
            onCellClick={handleCellClick}
            disabled={!selectedSquadId}
            onCellHover={handleCellHover}
            onMouseLeave={clearPreview}
          />
        </div>
      </main>
    </div>
  );
};