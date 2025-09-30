import React from 'react';

interface ModeSelectionProps {
  onSelectMode: (mode: 'single' | 'local-multi' | 'online-multi') => void;
}

export const ModeSelection: React.FC<ModeSelectionProps> = ({ onSelectMode }) => {
  return (
    <div className="bg-gray-800/50 border-2 border-cyan-400/30 p-8 rounded-lg shadow-xl flex flex-col items-center justify-center h-full gap-6">
        <h2 className="text-3xl font-orbitron text-cyan-300">Selecione o Modo de Jogo</h2>
        <button
            onClick={() => onSelectMode('single')}
            className="w-64 bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-3 px-6 rounded-lg text-xl font-orbitron transition-transform transform hover:scale-105"
        >
            Jogador vs IA
        </button>
        <button
            onClick={() => onSelectMode('local-multi')}
            className="w-64 bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-6 rounded-lg text-xl font-orbitron transition-transform transform hover:scale-105"
        >
            1 vs 1 Local
        </button>
        <button
            onClick={() => onSelectMode('online-multi')}
            className="w-64 bg-purple-500 hover:bg-purple-600 text-white font-bold py-3 px-6 rounded-lg text-xl font-orbitron transition-transform transform hover:scale-105"
        >
            1 vs 1 Online
        </button>
    </div>
  );
};