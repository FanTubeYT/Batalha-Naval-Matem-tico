
import React, { useState, useEffect, useRef } from 'react';
import { MathQuestion } from '../types';

interface MathModalProps {
  isOpen: boolean;
  question: MathQuestion | null;
  onSubmit: (answer: string) => void;
  onClose: () => void;
}

export const MathModal: React.FC<MathModalProps> = ({ isOpen, question, onSubmit, onClose }) => {
  const [answer, setAnswer] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setAnswer('');
      // Delay focus to allow for CSS transition
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  if (!isOpen || !question) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(answer);
  };

  const difficultyColors: { [key: string]: string } = {
    'Fácil': 'text-green-400 border-green-400',
    'Médio': 'text-yellow-400 border-yellow-400',
    'Difícil': 'text-red-400 border-red-400',
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 transition-opacity duration-300" onClick={onClose}>
      <div 
        className="bg-gray-800 border-2 border-cyan-400/50 rounded-lg shadow-2xl p-8 w-full max-w-lg m-4 text-center transform transition-all duration-300 scale-95"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`inline-block px-4 py-1 border-2 ${difficultyColors[question.difficulty]} rounded-full text-sm font-bold mb-4`}>
          Dificuldade: {question.difficulty}
        </div>
        <h2 className="text-3xl font-orbitron text-yellow-300 mb-6">{question.text}</h2>
        <form onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="number"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            className="w-full bg-gray-900 border-2 border-slate-500 rounded-md p-3 text-2xl text-center text-white focus:border-yellow-400 focus:ring-yellow-400 focus:outline-none"
            placeholder="Sua resposta..."
          />
          <button
            type="submit"
            className="w-full mt-6 bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-4 rounded-lg text-xl font-orbitron transition-transform transform hover:scale-105"
          >
            ATACAR!
          </button>
        </form>
      </div>
    </div>
  );
};
