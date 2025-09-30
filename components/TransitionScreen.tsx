import React from 'react';

interface TransitionScreenProps {
  message: string;
  buttonText: string;
  onContinue: () => void;
}

export const TransitionScreen: React.FC<TransitionScreenProps> = ({ message, buttonText, onContinue }) => {
  return (
    <div className="fixed inset-0 bg-gray-900/95 backdrop-blur-md flex items-center justify-center z-50 text-center p-4">
      <div className="bg-gray-800 border-2 border-cyan-400/50 rounded-lg shadow-2xl p-8 max-w-lg animate-pulse">
        <h2 className="text-3xl font-orbitron text-yellow-300 mb-6">{message}</h2>
        <button
          onClick={onContinue}
          className="bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-6 rounded-lg text-xl font-orbitron transition-transform transform hover:scale-105"
        >
          {buttonText}
        </button>
      </div>
    </div>
  );
};