import { BoardState, CellStatus, GameRoom, HeroSquad, Player, Position } from '../types';

const STORAGE_PREFIX = 'batalha-naval-math-';

// Helper to serialize Map to Array
const squadsMapToArray = (squads: Map<string, HeroSquad>): HeroSquad[] => {
    return Array.from(squads.values());
};

// Helper to deserialize Array to Map
export const squadsArrayToMap = (squads: HeroSquad[]): Map<string, HeroSquad> => {
    return new Map(squads.map(s => [s.id, s]));
};


export const createRoom = (playerId: string): GameRoom => {
    const roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const room: GameRoom = {
        id: roomCode,
        p1_id: playerId,
        p2_id: null,
        state: 'waiting',
        currentPlayer: 1,
        winner: null,
    };
    localStorage.setItem(STORAGE_PREFIX + roomCode, JSON.stringify(room));
    return room;
};

export const getRoom = (roomCode: string): GameRoom | null => {
    const roomData = localStorage.getItem(STORAGE_PREFIX + roomCode);
    return roomData ? JSON.parse(roomData) : null;
};

export const joinRoom = (roomCode: string, playerId: string): GameRoom | null => {
    const room = getRoom(roomCode);
    if (room && room.state === 'waiting') {
        room.p2_id = playerId;
        room.state = 'p1_placed'; // This state indicates placement phase has begun.
        updateRoom(roomCode, room);
        return room;
    }
    return null; // Room not found or already full
};

export const updateRoom = (roomCode: string, room: GameRoom) => {
    localStorage.setItem(STORAGE_PREFIX + roomCode, JSON.stringify(room));
};

export const submitPlacement = (roomCode: string, player: Player, board: BoardState, squads: Map<string, HeroSquad>): GameRoom | null => {
    const room = getRoom(roomCode);
    if (!room) return null;

    if (player === 1) {
        room.p1_board = board;
        room.p1_squads = squadsMapToArray(squads);
        room.state = room.state === 'p2_placed' ? 'battle' : 'p1_placed';
    } else { // Player 2
        room.p2_board = board;
        room.p2_squads = squadsMapToArray(squads);
        room.state = room.state === 'p1_placed' ? 'battle' : 'p2_placed';
    }

    if (room.state === 'battle') {
        room.currentPlayer = 1;
    }

    updateRoom(roomCode, room);
    return room;
};

export const submitTurn = (roomCode: string, player: Player, pos: Position, isCorrect: boolean): GameRoom | null => {
    const room = getRoom(roomCode);
    if (!room || room.currentPlayer !== player || room.state !== 'battle') return null;
    
    const opponent = player === 1 ? 2 : 1;
    const opponentBoard = player === 1 ? room.p2_board! : room.p1_board!;
    const opponentSquadsData = player === 1 ? room.p2_squads! : room.p1_squads!;
    
    const cell = opponentBoard[pos.row][pos.col];
    let isHit = false;
    let sunkSquadName: string | null = null;

    if (isCorrect) {
        if (cell.heroId) { // It's a hit
            isHit = true;
            cell.status = CellStatus.HIT;
            const opponentSquads = squadsArrayToMap(opponentSquadsData);
            const squad = opponentSquads.get(cell.heroId)!;
            squad.hits += 1;
            if (squad.hits === squad.size) {
                squad.isSunk = true;
                sunkSquadName = squad.name;
            }
            opponentSquads.set(squad.id, squad);
            
            if (player === 1) room.p2_squads = squadsMapToArray(opponentSquads);
            else room.p1_squads = squadsMapToArray(opponentSquads);
            
            const allSunk = Array.from(opponentSquads.values()).every(s => s.isSunk);
            if (allSunk) {
                room.state = 'game_over';
                room.winner = player;
            }

        } else { // It's a miss
            cell.status = CellStatus.MISS;
        }
    } else { // Incorrect answer
        cell.status = CellStatus.MISS;
        isHit = false;
    }
    
    if (player === 1) room.p2_board = opponentBoard;
    else room.p1_board = opponentBoard;
    
    if (room.state !== 'game_over') {
      room.currentPlayer = opponent;
    }
    
    room.lastMove = { player, pos, isCorrect, isHit, sunkSquadName };
    
    updateRoom(roomCode, room);
    return room;
};