import React, { useState } from 'react';

interface OnlineLobbyProps {
  onCreateRoom: () => void;
  onJoinRoom: (roomCode: string) => void;
  error: string | null;
}

export const OnlineLobby: React.FC<OnlineLobbyProps> = ({ onCreateRoom, onJoinRoom, error }) => {
  const [roomCode, setRoomCode] = useState('');

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (roomCode.trim()) {
      onJoinRoom(roomCode.trim().toUpperCase());
    }
  };

  return (
    <div className="bg-gray-800/50 border-2 border-cyan-400/30 p-8 rounded-lg shadow-xl flex flex-col items-center justify-center h-full gap-6 max-w-md mx-auto">
      <h2 className="text-3xl font-orbitron text-cyan-300 text-center">Multiplayer Online</h2>
      
      <div className="w-full">
        <button
          onClick={onCreateRoom}
          className="w-full bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-3 px-6 rounded-lg text-xl font-orbitron transition-transform transform hover:scale-105"
        >
          Criar Sala
        </button>
      </div>

      <div className="text-slate-400 font-bold">OU</div>

      <form onSubmit={handleJoin} className="w-full flex flex-col gap-4">
        <input
          type="text"
          value={roomCode}
          onChange={(e) => setRoomCode(e.target.value)}
          placeholder="Código da Sala"
          maxLength={6}
          className="w-full bg-gray-900 border-2 border-slate-500 rounded-md p-3 text-2xl text-center uppercase text-white tracking-widest focus:border-yellow-400 focus:ring-yellow-400 focus:outline-none"
        />
        <button
          type="submit"
          className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-6 rounded-lg text-xl font-orbitron transition-transform transform hover:scale-105 disabled:bg-gray-500"
          disabled={!roomCode.trim()}
        >
          Entrar na Sala
        </button>
      </form>
      {error && <p className="text-red-400 mt-4 text-center">{error}</p>}
    </div>
  );
};