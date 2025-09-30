import React, { useState, useEffect, useCallback } from 'react';
import { Board } from './components/Board';
import { Header } from './components/Header';
import { MathModal } from './components/MathModal';
import { GameStatus } from './components/GameStatus';
import { SquadStatus } from './components/SquadStatus';
import { ModeSelection } from './components/ModeSelection';
import { PlacementScreen } from './components/PlacementScreen';
import { TransitionScreen } from './components/TransitionScreen';
import { OnlineLobby } from './components/OnlineLobby';
import { placeHeroSquadsOnBoard, generateQuestion } from './services/gameLogic';
import * as onlineService from './services/onlineService';
import { BoardState, CellStatus, Difficulty, GameState, HeroSquad, MathQuestion, Position, Player, GameRoom } from './types';
import { GoogleGenAI } from "@google/genai";
import { HERO_SQUADS_CONFIG } from './constants';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.LOADING);
  const [gameMode, setGameMode] = useState<'single' | 'local-multi' | 'online-multi' | null>(null);

  // Shared states
  const [squadIcons, setSquadIcons] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState('Inicializando sistema...');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<MathQuestion | null>(null);
  const [selectedCell, setSelectedCell] = useState<Position | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isHit, setIsHit] = useState<boolean | null>(null);
  
  // Single Player states
  const [sp_boardState, sp_setBoardState] = useState<BoardState>([]);
  const [sp_heroSquads, sp_setHeroSquads] = useState<Map<string, HeroSquad>>(new Map());
  const [sp_score, sp_setScore] = useState(0);
  const [sp_questionStartTime, sp_setQuestionStartTime] = useState<number>(0);

  // Local Multi Player states
  const [lmp_p1_board, lmp_setP1_board] = useState<BoardState>([]);
  const [lmp_p1_squads, lmp_setP1_squads] = useState<Map<string, HeroSquad>>(new Map());
  const [lmp_p2_board, lmp_setP2_board] = useState<BoardState>([]);
  const [lmp_p2_squads, lmp_setP2_squads] = useState<Map<string, HeroSquad>>(new Map());
  const [currentPlayer, setCurrentPlayer] = useState<Player>(1);
  const [roomCode, setRoomCode] = useState<string|null>(null); // Used for local multi display
  const [transitionMessage, setTransitionMessage] = useState('');

  // Online Multi Player states
  const [gameRoom, setGameRoom] = useState<GameRoom | null>(null);
  const [onlinePlayerId, setOnlinePlayerId] = useState<string | null>(null);
  const [playerNumber, setPlayerNumber] = useState<Player | null>(null);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  
  // Generate Icons
  useEffect(() => {
    const generateIcons = async () => {
      setLoadingMessage('Contatando IA para gerar ícones...');
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const prompts = {
          S: 'A majestic, glowing, golden star-shaped emblem with intricate futuristic patterns, representing the highest rank of heroes. Sci-fi, clean lines, vector style icon, on a transparent background.',
          A: 'A sharp, silver triangular emblem with wings, symbolizing speed and power. Sci-fi, clean lines, vector style icon, on a transparent background.',
          B: 'A sturdy, bronze shield-like emblem with a gear motif, representing reliability and defense. Sci-fi, clean lines, vector style icon, on a transparent background.',
          C: 'A simple, circular blue emblem with a single lightning bolt, representing a basic but essential hero unit. Sci-fi, clean lines, vector style icon, on a transparent background.',
        };

        const iconPromises = Object.entries(prompts).map(async ([squadClass, prompt]) => {
          setLoadingMessage(`Gerando ícone para Classe ${squadClass}...`);
          const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001', prompt,
            config: { numberOfImages: 1, outputMimeType: 'image/png', aspectRatio: '1:1' },
          });
          const base64ImageBytes = response.generatedImages[0].image.imageBytes;
          return { squadClass, imageUrl: `data:image/png;base64,${base64ImageBytes}` };
        });

        const generatedIcons = await Promise.all(iconPromises);
        const iconsMap = generatedIcons.reduce((acc, { squadClass, imageUrl }) => {
          acc[squadClass] = imageUrl;
          return acc;
        }, {} as Record<string, string>);
        setSquadIcons(iconsMap);
        setGameState(GameState.MODE_SELECTION);
      } catch (error) {
        console.error("Error generating icons:", error);
        setLoadingMessage('Falha na geração de ícones. Tente recarregar.');
      } finally {
        setIsLoading(false);
      }
    };
    generateIcons();
  }, []);
  
  // Generate unique player ID on startup for online play
  useEffect(() => {
      let pid = sessionStorage.getItem('playerId');
      if (!pid) {
          pid = `player_${Math.random().toString(36).substring(2, 10)}`;
          sessionStorage.setItem('playerId', pid);
      }
      setOnlinePlayerId(pid);
  }, []);

  // Listener for online game updates via localStorage
  useEffect(() => {
      const handleStorageChange = (event: StorageEvent) => {
          if (gameRoom && event.key === `batalha-naval-math-${gameRoom.id}` && event.newValue) {
              console.log('Storage changed, updating game room state.');
              const updatedRoom = JSON.parse(event.newValue) as GameRoom;
              setGameRoom(updatedRoom);
          }
      };

      window.addEventListener('storage', handleStorageChange);
      return () => {
          window.removeEventListener('storage', handleStorageChange);
      };
  }, [gameRoom]);

  // Effect to react to gameRoom state changes from the storage event
  useEffect(() => {
      if (!gameRoom || !gameMode?.includes('online')) return;

      // Transition from waiting to placement when P2 joins
      if (gameState === GameState.ONLINE_WAITING_FOR_OPPONENT && gameRoom.state !== 'waiting') {
          setGameState(GameState.ONLINE_PLACEMENT);
      }

      // Both players have placed, start battle
      if (gameRoom.state === 'battle' && gameState !== GameState.ONLINE_BATTLE) {
          setStatusMessage(`A Batalha Começou! Vez do Jogador ${gameRoom.currentPlayer}.`);
          setIsHit(null);
          setGameState(GameState.ONLINE_BATTLE);
      }
      
      if(gameState === GameState.ONLINE_BATTLE) {
        const isMyTurnNow = gameRoom.currentPlayer === playerNumber;
        const previousPlayer = gameRoom.currentPlayer === 1 ? 2 : 1;
        const lastMovePlayer = gameRoom.lastMove?.player;

        // Only update status message if it's based on the opponent's move.
        if (lastMovePlayer === previousPlayer && !isMyTurnNow) {
            const { player, isCorrect, isHit, sunkSquadName } = gameRoom.lastMove!;
            if (isCorrect) {
                if (isHit) {
                    setStatusMessage(sunkSquadName ? `Jogador ${player} derrotou ${sunkSquadName}!` : `Jogador ${player} acertou um alvo!`);
                } else {
                    setStatusMessage(`Jogador ${player} errou o alvo.`);
                }
            } else {
                setStatusMessage(`Jogador ${player} errou a questão e o ataque falhou!`);
            }
            setIsHit(isHit);
        } else if (isMyTurnNow) {
            setStatusMessage(`Sua vez de atacar, Jogador ${playerNumber}!`);
            setIsHit(null);
        }
      }

      // Handle game over
      if (gameRoom.state === 'game_over' && gameState !== GameState.GAME_OVER) {
          setStatusMessage(`FIM DE JOGO! JOGADOR ${gameRoom.winner} VENCEU!`);
          setGameState(GameState.GAME_OVER);
      }

  }, [gameRoom, gameState, playerNumber, gameMode]);

  const handleModeSelect = (mode: 'single' | 'local-multi' | 'online-multi') => {
    setGameMode(mode);
    if (mode === 'single') {
      setupSinglePlayer();
    } else if (mode === 'local-multi') {
      setRoomCode(Math.random().toString(36).substring(2, 8).toUpperCase());
      setGameState(GameState.LOCAL_MULTI_PLAYER_PLACEMENT);
      setCurrentPlayer(1);
    } else if (mode === 'online-multi') {
      setGameState(GameState.ONLINE_LOBBY);
    }
  };

  const setupSinglePlayer = () => {
    const { board, squads } = placeHeroSquadsOnBoard();
    sp_setBoardState(board);
    sp_setHeroSquads(squads);
    sp_setScore(0);
    setStatusMessage("Campo de batalha pronto! Inicie seu ataque.");
    setIsHit(null);
    setGameState(GameState.SINGLE_PLAYER_PLAYING);
  };
  
  const handleLocalPlacementComplete = (board: BoardState, squads: Map<string, HeroSquad>) => {
    if (currentPlayer === 1) {
      lmp_setP1_board(board);
      lmp_setP1_squads(squads);
      setTransitionMessage("Jogador 1 pronto! Passe para o Jogador 2 posicionar a frota.");
      setGameState(GameState.LOCAL_MULTI_PLAYER_TRANSITION);
    } else {
      lmp_setP2_board(board);
      lmp_setP2_squads(squads);
      setTransitionMessage("Tudo pronto! A batalha vai começar. Vez do Jogador 1.");
      setGameState(GameState.LOCAL_MULTI_PLAYER_TRANSITION);
    }
  };
  
  const handleLocalTransitionContinue = () => {
    if (currentPlayer === 1 && lmp_p2_squads.size === 0) { // P1 finished, P2 starts placement
      setCurrentPlayer(2);
      setGameState(GameState.LOCAL_MULTI_PLAYER_PLACEMENT);
    } else { // P2 finished, battle starts
      setCurrentPlayer(1);
      setStatusMessage("Jogador 1, inicie seu ataque!");
      setIsHit(null);
      setGameState(GameState.LOCAL_MULTI_PLAYER_BATTLE);
    }
  };

  const handleCellClick = (row: number, col: number) => {
    let difficulty = Difficulty.EASY;
    let cellIsValid = false;

    if (gameState === GameState.SINGLE_PLAYER_PLAYING) {
        const cell = sp_boardState[row][col];
        if (cell.status !== CellStatus.HIT && cell.status !== CellStatus.MISS) {
            difficulty = cell.heroId ? sp_heroSquads.get(cell.heroId)?.difficulty || Difficulty.EASY : Difficulty.EASY;
            cellIsValid = true;
            sp_setQuestionStartTime(Date.now());
        }
    } else if (gameState === GameState.LOCAL_MULTI_PLAYER_BATTLE) {
        const opponentBoard = currentPlayer === 1 ? lmp_p2_board : lmp_p1_board;
        const opponentSquads = currentPlayer === 1 ? lmp_p2_squads : lmp_p1_squads;
        const cell = opponentBoard[row][col];
        if (cell.status !== CellStatus.HIT && cell.status !== CellStatus.MISS) {
            difficulty = cell.heroId ? opponentSquads.get(cell.heroId)?.difficulty || Difficulty.EASY : Difficulty.EASY;
            cellIsValid = true;
        }
    } else if (gameState === GameState.ONLINE_BATTLE) {
        if (!gameRoom || !playerNumber || gameRoom.currentPlayer !== playerNumber) return;
        const opponentBoard = playerNumber === 1 ? gameRoom.p2_board! : gameRoom.p1_board!;
        const opponentSquads = playerNumber === 1 ? onlineService.squadsArrayToMap(gameRoom.p2_squads!) : onlineService.squadsArrayToMap(gameRoom.p1_squads!);
        const cell = opponentBoard[row][col];
        if (cell.status !== CellStatus.HIT && cell.status !== CellStatus.MISS) {
            difficulty = cell.heroId ? opponentSquads.get(cell.heroId)?.difficulty || Difficulty.EASY : Difficulty.EASY;
            cellIsValid = true;
        }
    }
    
    if (cellIsValid) {
        const question = generateQuestion(difficulty);
        setCurrentQuestion(question);
        setSelectedCell({ row, col });
        setIsModalOpen(true);
    }
  };
  
  const handleAnswerSubmit = (answer: string) => {
    setIsModalOpen(false);
    if (!selectedCell || !currentQuestion) return;

    const isCorrect = parseInt(answer, 10) === currentQuestion.answer;
    
    if (gameState === GameState.SINGLE_PLAYER_PLAYING) {
      handleSinglePlayerTurn(isCorrect);
    } else if (gameState === GameState.LOCAL_MULTI_PLAYER_BATTLE) {
      handleLocalMultiPlayerTurn(isCorrect);
    } else if (gameState === GameState.ONLINE_BATTLE) {
        if (!gameRoom || !playerNumber) return;
        const updatedRoom = onlineService.submitTurn(gameRoom.id, playerNumber, selectedCell, isCorrect);
        if (updatedRoom?.lastMove) {
          const { isHit, sunkSquadName } = updatedRoom.lastMove;
          if(isCorrect) {
            setStatusMessage(sunkSquadName ? `Você derrotou ${sunkSquadName}!` : (isHit ? "Acertou!" : "Errou o alvo."));
          } else {
            setStatusMessage("Resposta errada! Ataque falhou.");
          }
          setIsHit(isHit);
        }
    }
    
    setSelectedCell(null);
    setCurrentQuestion(null);
  };
  
  const handleSinglePlayerTurn = (isCorrect: boolean) => {
    const { row, col } = selectedCell!;
    const newBoard = [...sp_boardState.map(r => [...r])];
    const cell = newBoard[row][col];
    
    if (isCorrect) {
      const timeTaken = (Date.now() - sp_questionStartTime) / 1000;
      const speedBonus = Math.max(0, 10 - Math.floor(timeTaken));
      const difficultyBonus = currentQuestion!.difficulty === Difficulty.EASY ? 10 : currentQuestion!.difficulty === Difficulty.MEDIUM ? 20 : 50;
      const newScore = sp_score + difficultyBonus + speedBonus;
      sp_setScore(newScore);

      if (cell.heroId) {
        newBoard[row][col] = { ...cell, status: CellStatus.HIT };
        const newSquads = new Map(sp_heroSquads);
        const squad = newSquads.get(cell.heroId) as HeroSquad;
        const updatedSquad = { ...squad, hits: squad.hits + 1, isSunk: squad.hits + 1 === squad.size };
        newSquads.set(cell.heroId, updatedSquad);
        sp_setHeroSquads(newSquads);
        setStatusMessage(updatedSquad.isSunk ? `Esquadrão ${updatedSquad.name} derrotado!` : "Ataque de Herói Crítico! 💥");
        setIsHit(true);
        if (Array.from(newSquads.values()).every((s: HeroSquad) => s.isSunk)) {
          setGameState(GameState.GAME_OVER);
          setStatusMessage(`VITÓRIA! PONTUAÇÃO FINAL: ${newScore}`);
        }
      } else {
         newBoard[row][col] = { ...cell, status: CellStatus.MISS };
         setStatusMessage("Alvo vazio... Monstro avança!");
         setIsHit(false);
      }
    } else {
      newBoard[row][col] = { ...cell, status: CellStatus.MISS };
      setStatusMessage("Resposta errada! O monstro contra-ataca!");
      setIsHit(false);
    }
    sp_setBoardState(newBoard);
  };

  const handleLocalMultiPlayerTurn = (isCorrect: boolean) => {
    const { row, col } = selectedCell!;
    const opponent = currentPlayer === 1 ? 2 : 1;
    const opponentBoard = [...(currentPlayer === 1 ? lmp_p2_board : lmp_p1_board).map(r => [...r])];
    const opponentSquads = new Map(currentPlayer === 1 ? lmp_p2_squads : lmp_p1_squads);
    const setOpponentBoard = currentPlayer === 1 ? lmp_setP2_board : lmp_setP1_board;
    const setOpponentSquads = currentPlayer === 1 ? lmp_setP2_squads : lmp_setP1_squads;
    
    const cell = opponentBoard[row][col];

    if (isCorrect) {
      if (cell.heroId) {
        opponentBoard[row][col] = { ...cell, status: CellStatus.HIT };
        const squad = opponentSquads.get(cell.heroId) as HeroSquad;
        const updatedSquad = { ...squad, hits: squad.hits + 1, isSunk: squad.hits + 1 === squad.size };
        opponentSquads.set(cell.heroId, updatedSquad);
        setStatusMessage(updatedSquad.isSunk ? `Jogador ${currentPlayer} derrotou ${updatedSquad.name}!` : `Jogador ${currentPlayer} acertou um alvo!`);
        setIsHit(true);
        if (Array.from(opponentSquads.values()).every((s: HeroSquad) => s.isSunk)) {
          setGameState(GameState.GAME_OVER);
          setStatusMessage(`FIM DE JOGO! JOGADOR ${currentPlayer} VENCEU!`);
          return;
        }
      } else {
        opponentBoard[row][col] = { ...cell, status: CellStatus.MISS };
        setStatusMessage(`Jogador ${currentPlayer} errou o alvo.`);
        setIsHit(false);
      }
    } else {
      opponentBoard[row][col] = { ...cell, status: CellStatus.MISS };
      setStatusMessage(`Jogador ${currentPlayer} errou a questão e o ataque falhou!`);
      setIsHit(false);
    }

    setOpponentBoard(opponentBoard);
    setOpponentSquads(opponentSquads);
    
    setTransitionMessage(`Fim do turno do Jogador ${currentPlayer}. Passe para o Jogador ${opponent}.`);
    setGameState(GameState.LOCAL_MULTI_PLAYER_TRANSITION);
    setCurrentPlayer(opponent);
  };

  // Online Handlers
  const handleCreateRoom = () => {
      const newRoom = onlineService.createRoom(onlinePlayerId!);
      setGameRoom(newRoom);
      setPlayerNumber(1);
      setGameState(GameState.ONLINE_WAITING_FOR_OPPONENT);
  };

  const handleJoinRoom = (code: string) => {
      setOnlineError(null);
      const room = onlineService.joinRoom(code, onlinePlayerId!);
      if (room) {
          setGameRoom(room);
          setPlayerNumber(2);
          setGameState(GameState.ONLINE_PLACEMENT);
      } else {
          setOnlineError("Sala não encontrada ou está cheia.");
      }
  };

  const handleOnlinePlacementComplete = (board: BoardState, squads: Map<string, HeroSquad>) => {
      if (!gameRoom || !playerNumber) return;
      const updatedRoom = onlineService.submitPlacement(gameRoom.id, playerNumber, board, squads);
      if (updatedRoom) {
          setGameRoom(updatedRoom);
      }
  };
  
  const resetGame = () => {
    setGameMode(null);
    setGameState(GameState.MODE_SELECTION);
    sp_setBoardState([]);
    sp_setHeroSquads(new Map());
    sp_setScore(0);
    lmp_setP1_board([]);
    lmp_setP1_squads(new Map());
    lmp_setP2_board([]);
    lmp_setP2_squads(new Map());
    setCurrentPlayer(1);
    setRoomCode(null);
    setGameRoom(null);
    setPlayerNumber(null);
    setOnlineError(null);
  }

  // RENDER LOGIC
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-cyan-400 mb-4"></div>
        <h1 className="text-2xl md:text-4xl font-orbitron text-yellow-300">{loadingMessage}</h1>
      </div>
    );
  }
  
  if (gameState === GameState.MODE_SELECTION) {
    return (
        <div className="min-h-screen bg-gray-900 flex flex-col items-center p-4">
            <Header gameState={gameState} />
            <main className="w-full max-w-4xl flex-grow flex flex-col items-center justify-center">
                <ModeSelection onSelectMode={handleModeSelect} />
            </main>
        </div>
    );
  }

  if (gameState === GameState.ONLINE_LOBBY) {
    return (
        <div className="min-h-screen bg-gray-900 flex flex-col items-center p-4">
            <Header gameState={gameState} />
            <main className="w-full max-w-4xl flex-grow flex flex-col items-center justify-center">
                <OnlineLobby onCreateRoom={handleCreateRoom} onJoinRoom={handleJoinRoom} error={onlineError} />
            </main>
        </div>
    )
  }

  if (gameState === GameState.ONLINE_WAITING_FOR_OPPONENT) {
      return (
          <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center p-4 text-center">
              <Header gameState={gameState} roomCode={gameRoom?.id} />
              <div className="flex-grow flex flex-col items-center justify-center">
                  <h1 className="text-2xl font-orbitron text-cyan-300 mb-4">Aguardando Oponente...</h1>
                  <p className="text-xl text-slate-200 mb-6">Compartilhe o código da sala com seu amigo.</p>
                  <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-cyan-400 my-4"></div>
              </div>
          </div>
      );
  }

  if (gameState === GameState.ONLINE_PLACEMENT) {
    const iHavePlaced = (playerNumber === 1 && gameRoom?.p1_board) || (playerNumber === 2 && gameRoom?.p2_board);
    if (iHavePlaced) {
        return (
            <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center p-4 text-center">
                 <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-cyan-400 mb-4"></div>
                <h1 className="text-2xl font-orbitron text-cyan-300">Frota posicionada!</h1>
                <p className="text-xl text-slate-200">Aguardando o oponente...</p>
            </div>
        )
    }
    return <PlacementScreen 
            player={playerNumber!}
            onPlacementComplete={handleOnlinePlacementComplete} 
            squadsConfig={HERO_SQUADS_CONFIG}
            roomCode={gameRoom?.id || null}
           />;
  }

  if (gameState === GameState.LOCAL_MULTI_PLAYER_PLACEMENT) {
    return <PlacementScreen 
            player={currentPlayer}
            onPlacementComplete={handleLocalPlacementComplete} 
            squadsConfig={HERO_SQUADS_CONFIG}
            roomCode={roomCode}
           />;
  }

  if (gameState === GameState.LOCAL_MULTI_PLAYER_TRANSITION) {
    return <TransitionScreen 
            message={transitionMessage} 
            buttonText="Continuar"
            onContinue={gameMode === 'local-multi' && lmp_p2_squads.size > 0 ? () => {
                setStatusMessage(`Jogador ${currentPlayer}, seu turno!`);
                setIsHit(null);
                setGameState(GameState.LOCAL_MULTI_PLAYER_BATTLE)
            } : handleLocalTransitionContinue}
           />;
  }

  const sp_squadsRemaining = Array.from(sp_heroSquads.values()).filter((s: HeroSquad) => !s.isSunk).length;

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col items-center p-4">
      <Header 
        score={gameMode === 'single' ? sp_score : undefined} 
        squadsRemaining={gameMode === 'single' ? sp_squadsRemaining : undefined} 
        gameState={gameState} 
        currentPlayer={gameMode?.includes('multi') ? (gameMode === 'online-multi' ? gameRoom?.currentPlayer : currentPlayer) : null}
        roomCode={gameMode?.includes('multi') ? (gameMode === 'online-multi' ? gameRoom?.id : roomCode) : null}
      />
      {gameState === GameState.SINGLE_PLAYER_PLAYING && (
        <main className="w-full max-w-6xl flex flex-col md:flex-row items-start justify-center gap-8 mt-4">
          <div className="flex flex-col items-center w-full max-w-lg">
              <Board 
                  boardState={sp_boardState} 
                  heroSquads={sp_heroSquads}
                  squadIcons={squadIcons}
                  onCellClick={handleCellClick}
                  disabled={isModalOpen || gameState === GameState.GAME_OVER}
                  showShips={false}
              />
              <GameStatus message={statusMessage} isHit={isHit} />
          </div>
          <SquadStatus heroSquads={sp_heroSquads} squadIcons={squadIcons} />
        </main>
      )}

      {gameState === GameState.LOCAL_MULTI_PLAYER_BATTLE && (
        <main className="w-full max-w-7xl flex flex-col items-center gap-8 mt-4">
            <div className="flex flex-col lg:flex-row items-start justify-center gap-8 w-full">
                <div className="flex-1 w-full">
                    <h2 className="text-2xl font-orbitron text-center mb-2">{`Sua Frota (Jogador ${currentPlayer})`}</h2>
                    <Board
                        boardState={currentPlayer === 1 ? lmp_p1_board : lmp_p2_board}
                        heroSquads={currentPlayer === 1 ? lmp_p1_squads : lmp_p2_squads}
                        squadIcons={squadIcons} onCellClick={() => {}} disabled={true} showShips={true}
                    />
                    <SquadStatus heroSquads={currentPlayer === 1 ? lmp_p1_squads : lmp_p2_squads} squadIcons={squadIcons} />
                </div>
                <div className="flex-1 w-full">
                    <h2 className="text-2xl font-orbitron text-center mb-2">{`Frota Inimiga (Ataque aqui!)`}</h2>
                    <Board
                        boardState={currentPlayer === 1 ? lmp_p2_board : lmp_p1_board}
                        heroSquads={currentPlayer === 1 ? lmp_p2_squads : lmp_p1_squads}
                        squadIcons={squadIcons} onCellClick={handleCellClick}
                        disabled={isModalOpen || gameState === GameState.GAME_OVER} showShips={false}
                    />
                    <SquadStatus heroSquads={currentPlayer === 1 ? lmp_p2_squads : lmp_p1_squads} squadIcons={squadIcons} />
                </div>
            </div>
            <GameStatus message={statusMessage} isHit={isHit} />
        </main>
      )}
      
      {gameState === GameState.ONLINE_BATTLE && gameRoom && playerNumber && (
        <main className="w-full max-w-7xl flex flex-col items-center gap-8 mt-4">
            <div className="flex flex-col lg:flex-row items-start justify-center gap-8 w-full">
                <div className="flex-1 w-full">
                    <h2 className="text-2xl font-orbitron text-center mb-2">{`Sua Frota (Jogador ${playerNumber})`}</h2>
                    <Board
                        boardState={playerNumber === 1 ? gameRoom.p1_board! : gameRoom.p2_board!}
                        heroSquads={onlineService.squadsArrayToMap(playerNumber === 1 ? gameRoom.p1_squads! : gameRoom.p2_squads!)}
                        squadIcons={squadIcons} onCellClick={() => {}} disabled={true} showShips={true}
                    />
                    <SquadStatus heroSquads={onlineService.squadsArrayToMap(playerNumber === 1 ? gameRoom.p1_squads! : gameRoom.p2_squads!)} squadIcons={squadIcons} />
                </div>
                <div className="flex-1 w-full">
                    <h2 className="text-2xl font-orbitron text-center mb-2">{`Frota Inimiga (Ataque aqui!)`}</h2>
                    <Board
                        boardState={playerNumber === 1 ? gameRoom.p2_board! : gameRoom.p1_board!}
                        heroSquads={onlineService.squadsArrayToMap(playerNumber === 1 ? gameRoom.p2_squads! : gameRoom.p1_squads!)}
                        squadIcons={squadIcons} onCellClick={handleCellClick}
                        disabled={isModalOpen || gameState === GameState.GAME_OVER || gameRoom.currentPlayer !== playerNumber}
                        showShips={false}
                    />
                    <SquadStatus heroSquads={onlineService.squadsArrayToMap(playerNumber === 1 ? gameRoom.p2_squads! : gameRoom.p1_squads!)} squadIcons={squadIcons} />
                </div>
            </div>
            <GameStatus message={statusMessage} isHit={isHit} />
        </main>
      )}

      {(gameState === GameState.GAME_OVER) && (
          <div className="mt-6 text-center">
              <button
                  onClick={resetGame}
                  className="bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-3 px-6 rounded-lg text-xl font-orbitron transition-transform transform hover:scale-105 animate-pulse"
              >
                  Jogar Novamente
              </button>
          </div>
      )}
      <MathModal
        isOpen={isModalOpen}
        question={currentQuestion}
        onSubmit={handleAnswerSubmit}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
};

export default App;