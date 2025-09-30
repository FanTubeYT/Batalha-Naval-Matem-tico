
import { BOARD_SIZE, HERO_SQUADS_CONFIG } from '../constants';
import { BoardState, CellData, CellStatus, Difficulty, HeroSquad, MathQuestion, Position } from '../types';

export const createEmptyBoard = (): BoardState => {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => ({
      status: CellStatus.EMPTY,
      heroId: null,
    }))
  );
};

export const placeHeroSquadsOnBoard = (): { board: BoardState, squads: Map<string, HeroSquad> } => {
  let board = createEmptyBoard();
  const squads = new Map<string, HeroSquad>();
  let placementOk = false;

  while (!placementOk) {
      board = createEmptyBoard();
      squads.clear();
      let squadsPlaced = 0;
      
      for (const config of HERO_SQUADS_CONFIG) {
          let placed = false;
          let attempts = 0;
          while (!placed && attempts < 100) {
              const orientation = Math.random() > 0.5 ? 'horizontal' : 'vertical';
              const startPos: Position = {
                  row: Math.floor(Math.random() * BOARD_SIZE),
                  col: Math.floor(Math.random() * BOARD_SIZE),
              };

              let canPlace = true;
              const positions: Position[] = [];

              for (let i = 0; i < config.size; i++) {
                  const pos: Position = {
                      row: startPos.row + (orientation === 'vertical' ? i : 0),
                      col: startPos.col + (orientation === 'horizontal' ? i : 0),
                  };

                  if (
                      pos.row >= BOARD_SIZE ||
                      pos.col >= BOARD_SIZE ||
                      board[pos.row][pos.col].heroId !== null
                  ) {
                      canPlace = false;
                      break;
                  }
                  positions.push(pos);
              }

              if (canPlace) {
                  const newSquad: HeroSquad = { ...config, positions, hits: 0, isSunk: false };
                  squads.set(config.id, newSquad);
                  positions.forEach(pos => {
                      board[pos.row][pos.col] = { status: CellStatus.HERO, heroId: config.id };
                  });
                  placed = true;
                  squadsPlaced++;
              }
              attempts++;
          }
      }

      if (squadsPlaced === HERO_SQUADS_CONFIG.length) {
          placementOk = true;
      }
  }

  return { board, squads };
};


export const generateQuestion = (difficulty: Difficulty): MathQuestion => {
    let text = '';
    let answer = 0;

    switch (difficulty) {
        case Difficulty.EASY: {
            const num1 = Math.floor(Math.random() * 50) + 1;
            const num2 = Math.floor(Math.random() * 50) + 1;
            if (Math.random() > 0.5) {
                text = `${num1} + ${num2} = ?`;
                answer = num1 + num2;
            } else {
                const bigger = Math.max(num1, num2);
                const smaller = Math.min(num1, num2);
                text = `${bigger} - ${smaller} = ?`;
                answer = bigger - smaller;
            }
            break;
        }
        case Difficulty.MEDIUM: {
            const type = Math.floor(Math.random() * 4);
            if (type === 0) { // Multiplication
                const num1 = Math.floor(Math.random() * 11) + 2; // 2-12
                const num2 = Math.floor(Math.random() * 11) + 2; // 2-12
                text = `${num1} × ${num2} = ?`;
                answer = num1 * num2;
            } else if (type === 1) { // Division
                const res = Math.floor(Math.random() * 10) + 2; // 2-11
                const divisor = Math.floor(Math.random() * 10) + 2; // 2-11
                const dividend = res * divisor;
                text = `${dividend} ÷ ${divisor} = ?`;
                answer = res;
            } else if (type === 2) { // Power of 2
                const num = Math.floor(Math.random() * 14) + 2; // 2-15
                text = `${num}² = ?`;
                answer = num * num;
            } else { // Square root
                const num = Math.floor(Math.random() * 14) + 2; // 2-15
                const squared = num * num;
                text = `√${squared} = ?`;
                answer = num;
            }
            break;
        }
        case Difficulty.HARD: {
            // ax + b = c  => x = (c - b) / a
            const a = Math.floor(Math.random() * 4) + 2; // 2-5
            const x = Math.floor(Math.random() * 10) + 1; // 1-10 (the answer)
            const b = Math.floor(Math.random() * 20) + 1; // 1-20
            const c = a * x + b;
            text = `${a}x + ${b} = ${c}. Qual o valor de x?`;
            answer = x;
            break;
        }
    }

    return { text, answer, difficulty };
};
