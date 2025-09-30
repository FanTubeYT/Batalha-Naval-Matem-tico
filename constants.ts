
import { Difficulty, HeroSquad } from './types';

export const BOARD_SIZE = 10;

export const HERO_SQUADS_CONFIG: Omit<HeroSquad, 'positions' | 'hits' | 'isSunk'>[] = [
  { id: 'squad-s', name: 'Esquadrão Classe S', class: 'S', size: 5, difficulty: Difficulty.HARD },
  { id: 'squad-a', name: 'Esquadrão Classe A', class: 'A', size: 4, difficulty: Difficulty.HARD },
  { id: 'squad-b1', name: 'Esquadrão Classe B', class: 'B', size: 3, difficulty: Difficulty.MEDIUM },
  { id: 'squad-b2', name: 'Patrulha Classe B', class: 'B', size: 3, difficulty: Difficulty.MEDIUM },
  { id: 'squad-c1', name: 'Unidade Classe C', class: 'C', size: 2, difficulty: Difficulty.EASY },
  { id: 'squad-c2', name: 'Batedor Classe C', class: 'C', size: 2, difficulty: Difficulty.EASY },
];
