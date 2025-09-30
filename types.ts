export enum CellStatus {
  EMPTY = 'EMPTY',
  HERO = 'HERO',
  HIT = 'HIT',
  MISS = 'MISS',
  PREVIEW = 'PREVIEW', // For placement screen
}

export enum Difficulty {
  EASY = 'Fácil',
  MEDIUM = 'Médio',
  HARD = 'Difícil',
}

export interface CellData {
  status: CellStatus;
  heroId: string | null;
}

export type BoardState = CellData[][];

export interface Position {
  row: number;
  col: number;
}

export interface HeroSquad {
  id: string;
  name: string;
  class: 'C' | 'B' | 'A' | 'S';
  size: number;
  difficulty: Difficulty;
  positions: Position[];
  hits: number;
  isSunk: boolean;
}

export interface MathQuestion {
  text: string;
  answer: number;
  difficulty: Difficulty;
}

export enum GameState {
  LOADING,
  MODE_SELECTION,
  SINGLE_PLAYER_PLAYING,
  
  // Local Multiplayer
  LOCAL_MULTI_PLAYER_PLACEMENT,
  LOCAL_MULTI_PLAYER_TRANSITION,
  LOCAL_MULTI_PLAYER_BATTLE,

  // Online Multiplayer
  ONLINE_LOBBY,
  ONLINE_WAITING_FOR_OPPONENT,
  ONLINE_PLACEMENT,
  ONLINE_BATTLE,
  
  GAME_OVER,
}

export type Player = 1 | 2;

export interface GameRoom {
  id: string;
  p1_id: string;
  p2_id: string | null;
  state: 'waiting' | 'p1_placed' | 'p2_placed' | 'battle' | 'game_over';
  currentPlayer: Player;
  p1_board?: BoardState;
  p1_squads?: HeroSquad[]; // Using array for serialization
  p2_board?: BoardState;
  p2_squads?: HeroSquad[];
  lastMove?: {
    player: Player;
    pos: Position;
    isCorrect: boolean;
    isHit: boolean;
    sunkSquadName: string | null;
  };
  winner?: Player | null;
}