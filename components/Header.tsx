import React from 'react';
import { GameState, Player } from '../types';

interface HeaderProps {
  score?: number;
  squadsRemaining?: number;
  gameState: GameState;
  currentPlayer?: Player | null;
  roomCode?: string | null;
}

export const Header: React.FC<HeaderProps> = ({ score, squadsRemaining, gameState, currentPlayer, roomCode }) => {
  const isMultiplayer = [
    GameState.LOCAL_MULTI_PLAYER_BATTLE,
    GameState.LOCAL_MULTI_PLAYER_PLACEMENT,
    GameState.ONLINE_BATTLE,
    GameState.ONLINE_LOBBY,
    GameState.ONLINE_PLACEMENT,
    GameState.ONLINE_WAITING_FOR_OPPONENT,
  ].includes(gameState);


  return (
    <header className="w-full max-w-7xl text-center mb-6 p-4 border-b-2 border-cyan-400/30">
        <h1 className="text-4xl md:text-5xl font-orbitron font-bold text-yellow-300 tracking-widest uppercase"
            style={{ textShadow: '0 0 10px #fde047, 0 0 20px #fde047' }}
        >
            Batalha Naval Matemática
        </h1>
        {roomCode && (
          <p className="font-orbitron text-cyan-300 mt-2">Código da Sala: <span className="text-white font-bold tracking-widest">{roomCode}</span></p>
        )}
        <div className="flex justify-center items-center gap-8 md:gap-16 mt-4 text-xl">
          {isMultiplayer && currentPlayer && (
            <div className="flex flex-col items-center">
              <span className="text-cyan-300 font-bold uppercase tracking-wider">Vez do Jogador</span>
              <span className={`font-orbitron text-3xl ${currentPlayer === 1 ? 'text-green-400' : 'text-yellow-400'}`}>{currentPlayer}</span>
            </div>
          )}
          {!isMultiplayer && score !== undefined && (
            <div className="flex flex-col items-center">
                <span className="text-cyan-300 font-bold uppercase tracking-wider">Pontuação</span>
                <span className="font-orbitron text-3xl text-white">{score}</span>
            </div>
          )}
          {!isMultiplayer && squadsRemaining !== undefined && (
            <div className="flex flex-col items-center">
                <span className="text-cyan-300 font-bold uppercase tracking-wider">Esquadrões Restantes</span>
                <span className="font-orbitron text-3xl text-white">{squadsRemaining}</span>
            </div>
          )}
        </div>
    </header>
  );
};