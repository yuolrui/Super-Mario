/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Trophy, Skull, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Constants ---
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const GRAVITY = 0.8;
const JUMP_FORCE = -15;
const ACCELERATION = 0.8;
const FRICTION = 0.85;
const MAX_SPEED = 6;
const TILE_SIZE = 40;

// --- Types ---
type GameState = 'START' | 'PLAYING' | 'GAMEOVER' | 'WIN';

interface Entity {
  x: number;
  y: number;
  width: number;
  height: number;
}

class Player implements Entity {
  x: number;
  y: number;
  width: number;
  height: number;
  velocityX: number;
  velocityY: number;
  isJumping: boolean;
  facing: 'left' | 'right';
  color: string;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.width = 30;
    this.height = 40;
    this.velocityX = 0;
    this.velocityY = 0;
    this.isJumping = false;
    this.facing = 'right';
    this.color = '#ef4444'; // Red
  }

  draw(ctx: CanvasRenderingContext2D, offset: number) {
    const x = this.x - offset;
    const y = this.y;
    const w = this.width / 12;
    const h = this.height / 16;

    // Colors
    const red = '#ff0000';
    const blue = '#0000ff';
    const skin = '#ffcc99';
    const brown = '#663300';
    const black = '#000000';
    const yellow = '#ffff00';

    ctx.save();
    if (this.facing === 'left') {
      ctx.translate(x + this.width, y);
      ctx.scale(-1, 1);
    } else {
      ctx.translate(x, y);
    }

    // Hat
    ctx.fillStyle = red;
    ctx.fillRect(3*w, 0, 5*w, h);
    ctx.fillRect(2*w, h, 9*w, h);
    
    // Face/Hair
    ctx.fillStyle = brown;
    ctx.fillRect(2*w, 2*h, 3*w, h); // Hair
    ctx.fillStyle = skin;
    ctx.fillRect(5*w, 2*h, 2*w, h); // Face
    ctx.fillStyle = black;
    ctx.fillRect(7*w, 2*h, w, h); // Eye
    ctx.fillStyle = skin;
    ctx.fillRect(8*w, 2*h, 3*w, h); // Face

    ctx.fillStyle = brown;
    ctx.fillRect(w, 3*h, w, 3*h); // Sideburn
    ctx.fillStyle = skin;
    ctx.fillRect(2*w, 3*h, w, h);
    ctx.fillStyle = brown;
    ctx.fillRect(3*w, 3*h, 3*w, h); // Moustache
    ctx.fillStyle = skin;
    ctx.fillRect(6*w, 3*h, 5*w, h);

    ctx.fillStyle = brown;
    ctx.fillRect(2*w, 4*h, w, h);
    ctx.fillStyle = skin;
    ctx.fillRect(3*w, 4*h, 8*w, h);

    ctx.fillStyle = brown;
    ctx.fillRect(3*w, 5*h, 4*w, h); // Moustache
    ctx.fillStyle = skin;
    ctx.fillRect(7*w, 5*h, 4*w, h);

    // Body/Overalls
    ctx.fillStyle = red;
    ctx.fillRect(2*w, 6*h, 8*w, 2*h); // Shirt
    ctx.fillStyle = blue;
    ctx.fillRect(3*w, 8*h, 2*w, 4*h); // Straps
    ctx.fillRect(7*w, 8*h, 2*w, 4*h);
    ctx.fillRect(2*w, 10*h, 8*w, 3*h); // Pants
    
    // Buttons
    ctx.fillStyle = yellow;
    ctx.fillRect(3*w, 9*h, w, h);
    ctx.fillRect(8*w, 9*h, w, h);

    // Hands
    ctx.fillStyle = skin;
    ctx.fillRect(0, 9*h, 2*w, 2*h);
    ctx.fillRect(10*w, 9*h, 2*w, 2*h);

    // Feet
    ctx.fillStyle = brown;
    ctx.fillRect(w, 13*h, 3*w, 2*h);
    ctx.fillRect(8*w, 13*h, 3*w, 2*h);

    ctx.restore();
  }

  update() {
    this.velocityX *= FRICTION;
    this.x += this.velocityX;
    this.y += this.velocityY;
    this.velocityY += GRAVITY;
  }
}

class Platform implements Entity {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'ground' | 'brick' | 'question';

  constructor(x: number, y: number, width: number, height: number, type: 'ground' | 'brick' | 'question' = 'ground') {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.type = type;
  }

  draw(ctx: CanvasRenderingContext2D, offset: number) {
    if (this.type === 'ground') {
      ctx.fillStyle = '#78350f'; // Brown
      ctx.fillRect(this.x - offset, this.y, this.width, this.height);
      ctx.fillStyle = '#166534'; // Green top
      ctx.fillRect(this.x - offset, this.y, this.width, 8);
    } else if (this.type === 'brick') {
      ctx.fillStyle = '#9a3412';
      ctx.fillRect(this.x - offset, this.y, this.width, this.height);
      ctx.strokeStyle = '#431407';
      ctx.strokeRect(this.x - offset, this.y, this.width, this.height);
    } else if (this.type === 'question') {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(this.x - offset, this.y, this.width, this.height);
      ctx.fillStyle = 'white';
      ctx.font = '20px Arial';
      ctx.fillText('?', this.x - offset + 12, this.y + 28);
    }
  }
}

class Enemy implements Entity {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  color: string;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.width = 30;
    this.height = 30;
    this.speed = -2;
    this.color = '#7c2d12'; // Dark brown
  }

  draw(ctx: CanvasRenderingContext2D, offset: number) {
    const x = this.x - offset;
    const y = this.y;
    const w = this.width / 10;
    const h = this.height / 10;

    // Goomba colors
    const brown = '#8B4513';
    const tan = '#D2B48C';
    const black = '#000000';
    const white = '#FFFFFF';

    // Body (Mushroom head)
    ctx.fillStyle = brown;
    ctx.beginPath();
    ctx.moveTo(x, y + this.height);
    ctx.lineTo(x, y + 4*h);
    ctx.quadraticCurveTo(x + 5*w, y - 2*h, x + this.width, y + 4*h);
    ctx.lineTo(x + this.width, y + this.height);
    ctx.fill();

    // Face (Tan area)
    ctx.fillStyle = tan;
    ctx.fillRect(x + 2*w, y + 4*h, 6*w, 4*h);

    // Eyes
    ctx.fillStyle = white;
    ctx.fillRect(x + 3*w, y + 3*h, 1.5*w, 2*h);
    ctx.fillRect(x + 5.5*w, y + 3*h, 1.5*w, 2*h);
    ctx.fillStyle = black;
    ctx.fillRect(x + 3.5*w, y + 3.5*h, 0.5*w, h);
    ctx.fillRect(x + 6*w, y + 3.5*h, 0.5*w, h);

    // Feet
    ctx.fillStyle = black;
    ctx.fillRect(x, y + 8*h, 3*w, 2*h);
    ctx.fillRect(x + 7*w, y + 8*h, 3*w, 2*h);
  }

  update() {
    this.x += this.speed;
  }
}

class Coin implements Entity {
  x: number;
  y: number;
  width: number;
  height: number;
  collected: boolean;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.width = 20;
    this.height = 20;
    this.collected = false;
  }

  draw(ctx: CanvasRenderingContext2D, offset: number) {
    if (this.collected) return;
    const x = this.x - offset + 10;
    const y = this.y + 10;
    
    // Outer ring
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
    
    // Inner detail
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // Shine
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(x - 2, y - 6, 4, 12);
  }
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState>('START');
  const [score, setScore] = useState(0);
  const cameraOffsetRef = useRef(0);

  // Game objects
  const playerRef = useRef<Player>(new Player(100, 100));
  const platformsRef = useRef<Platform[]>([]);
  const enemiesRef = useRef<Enemy[]>([]);
  const coinsRef = useRef<Coin[]>([]);
  const keysRef = useRef<{ [key: string]: boolean }>({});

  const initLevel = () => {
    playerRef.current = new Player(100, 100);
    setScore(0);
    cameraOffsetRef.current = 0;

    // Create a simple level
    const platforms: Platform[] = [];
    // Floor segments
    platforms.push(new Platform(0, 550, 2000, 50));
    platforms.push(new Platform(2200, 550, 1000, 50));
    platforms.push(new Platform(3400, 550, 500, 50));
    
    // Some floating platforms
    platforms.push(new Platform(300, 400, 120, 40, 'brick'));
    platforms.push(new Platform(450, 300, 40, 40, 'question'));
    platforms.push(new Platform(550, 400, 120, 40, 'brick'));
    
    platforms.push(new Platform(800, 450, 200, 40, 'brick'));
    platforms.push(new Platform(1100, 350, 200, 40, 'brick'));
    platforms.push(new Platform(1400, 250, 200, 40, 'brick'));

    // Mid-level challenge
    platforms.push(new Platform(1700, 400, 80, 40, 'brick'));
    platforms.push(new Platform(1850, 300, 80, 40, 'brick'));
    platforms.push(new Platform(2000, 200, 80, 40, 'brick'));
    
    // Final stretch
    platforms.push(new Platform(2300, 450, 300, 40, 'brick'));
    platforms.push(new Platform(2700, 350, 300, 40, 'brick'));
    platforms.push(new Platform(3000, 250, 100, 40, 'question'));

    platformsRef.current = platforms;

    // Enemies
    enemiesRef.current = [
      new Enemy(600, 520),
      new Enemy(900, 420),
      new Enemy(1200, 320),
      new Enemy(1800, 520),
      new Enemy(2400, 420),
      new Enemy(2800, 320),
    ];

    // Coins
    coinsRef.current = [
      new Coin(350, 360),
      new Coin(460, 260),
      new Coin(580, 360),
      new Coin(850, 410),
      new Coin(1150, 310),
      new Coin(1450, 210),
      new Coin(1720, 360),
      new Coin(1870, 260),
      // Goal flag area
      new Coin(3000, 210),
      new Coin(3040, 210),
      new Coin(3080, 210),
    ];
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const gameLoop = () => {
      // 1. Update Player
      const player = playerRef.current;
      if (keysRef.current['ArrowLeft']) {
        player.velocityX -= ACCELERATION;
        player.facing = 'left';
      }
      if (keysRef.current['ArrowRight']) {
        player.velocityX += ACCELERATION;
        player.facing = 'right';
      }
      
      // Clamp speed
      if (player.velocityX > MAX_SPEED) player.velocityX = MAX_SPEED;
      if (player.velocityX < -MAX_SPEED) player.velocityX = -MAX_SPEED;
      // Stop if speed is very low
      if (Math.abs(player.velocityX) < 0.1) player.velocityX = 0;

      if (keysRef.current['Space'] && !player.isJumping) {
        player.velocityY = JUMP_FORCE;
        player.isJumping = true;
      }

      player.update();

      // 2. Collision Detection - Platforms
      let onPlatform = false;
      platformsRef.current.forEach(p => {
        // Vertical collision
        if (
          player.x < p.x + p.width &&
          player.x + player.width > p.x &&
          player.y + player.height > p.y &&
          player.y + player.height < p.y + p.height + player.velocityY
        ) {
          if (player.velocityY > 0) {
            player.velocityY = 0;
            player.y = p.y - player.height;
            player.isJumping = false;
            onPlatform = true;
          }
        }
        // Head collision
        if (
          player.x < p.x + p.width &&
          player.x + player.width > p.x &&
          player.y < p.y + p.height &&
          player.y > p.y + p.height + player.velocityY
        ) {
          if (player.velocityY < 0) {
            player.velocityY = 0;
            player.y = p.y + p.height;
          }
        }
      });
      if (!onPlatform && player.y < 550) {
        player.isJumping = true;
      }

      // 3. Collision Detection - Coins
      coinsRef.current.forEach(c => {
        if (!c.collected && 
            player.x < c.x + c.width &&
            player.x + player.width > c.x &&
            player.y < c.y + c.height &&
            player.y + player.height > c.y) {
          c.collected = true;
          setScore(s => s + 10);
        }
      });

      // 4. Update & Collision - Enemies
      enemiesRef.current.forEach(e => {
        e.update();
        // Simple boundary check for enemies
        const platformBelow = platformsRef.current.find(p => 
          e.x >= p.x && e.x + e.width <= p.x + p.width && e.y + e.height === p.y
        );
        if (!platformBelow) e.speed *= -1;

        // Collision with player
        if (
          player.x < e.x + e.width &&
          player.x + player.width > e.x &&
          player.y < e.y + e.height &&
          player.y + player.height > e.y
        ) {
          // Stomp check
          if (player.velocityY > 0 && player.y + player.height < e.y + 15) {
            e.x = -1000; // Remove enemy
            player.velocityY = -10;
            setScore(s => s + 50);
          } else {
            setGameState('GAMEOVER');
          }
        }
      });

      // 5. Camera & Win/Loss
      if (player.y > CANVAS_HEIGHT) {
        setGameState('GAMEOVER');
      }
      if (player.x > 3000) {
        setGameState('WIN');
      }

      // Camera follows player (one-way like Mario)
      const targetOffset = Math.max(cameraOffsetRef.current, player.x - CANVAS_WIDTH / 2);
      cameraOffsetRef.current = targetOffset;

      // Prevent going off-screen left
      if (player.x < cameraOffsetRef.current) {
        player.x = cameraOffsetRef.current;
        player.velocityX = 0;
      }

      // 6. Draw
      const offset = cameraOffsetRef.current;
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      
      // Sky
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Clouds (simple)
      ctx.fillStyle = 'white';
      ctx.beginPath();
      ctx.arc(100 - (offset * 0.2) % 1000, 100, 30, 0, Math.PI * 2);
      ctx.arc(130 - (offset * 0.2) % 1000, 100, 40, 0, Math.PI * 2);
      ctx.arc(160 - (offset * 0.2) % 1000, 100, 30, 0, Math.PI * 2);
      ctx.fill();

      platformsRef.current.forEach(p => p.draw(ctx, offset));
      coinsRef.current.forEach(c => c.draw(ctx, offset));
      enemiesRef.current.forEach(e => e.draw(ctx, offset));
      player.draw(ctx, offset);

      animationFrameId = requestAnimationFrame(gameLoop);
    };

    gameLoop();
    return () => cancelAnimationFrame(animationFrameId);
  }, [gameState]);

  const startGame = () => {
    initLevel();
    setGameState('PLAYING');
  };

  return (
    <div className="min-h-screen bg-zinc-900 flex flex-col items-center justify-center p-4 font-sans">
      <div className="relative bg-white rounded-2xl shadow-2xl overflow-hidden border-8 border-zinc-800">
        {/* HUD */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-10 pointer-events-none">
          <div className="bg-black/50 backdrop-blur-md px-4 py-2 rounded-full text-white font-bold text-xl">
            SCORE: {score}
          </div>
          <div className="bg-black/50 backdrop-blur-md px-4 py-2 rounded-full text-white font-bold text-xl">
            GOAL: 3000m
          </div>
        </div>

        {/* Canvas */}
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="block"
        />

        {/* Overlays */}
        <AnimatePresence>
          {gameState === 'START' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center text-white p-8"
            >
              <h1 className="text-6xl font-black mb-4 tracking-tighter italic">SUPER MARIO WEB</h1>
              <p className="text-xl mb-8 opacity-80 text-center max-w-md">
                Use Arrow Keys to Move and Space to Jump. Stomp on enemies and reach the goal!
              </p>
              <button
                onClick={startGame}
                className="group flex items-center gap-3 bg-red-600 hover:bg-red-500 text-white px-8 py-4 rounded-full text-2xl font-bold transition-all hover:scale-105 active:scale-95"
              >
                <Play className="fill-current" />
                START GAME
              </button>
            </motion.div>
          )}

          {gameState === 'GAMEOVER' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0 bg-red-900/80 backdrop-blur-sm flex flex-col items-center justify-center text-white"
            >
              <Skull size={80} className="mb-4 text-red-400" />
              <h2 className="text-6xl font-black mb-2">GAME OVER</h2>
              <p className="text-2xl mb-8 opacity-80">Final Score: {score}</p>
              <button
                onClick={startGame}
                className="flex items-center gap-3 bg-white text-red-900 px-8 py-4 rounded-full text-2xl font-bold hover:bg-zinc-200 transition-all"
              >
                <RotateCcw />
                TRY AGAIN
              </button>
            </motion.div>
          )}

          {gameState === 'WIN' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0 bg-green-900/80 backdrop-blur-sm flex flex-col items-center justify-center text-white"
            >
              <Trophy size={80} className="mb-4 text-yellow-400" />
              <h2 className="text-6xl font-black mb-2">YOU WIN!</h2>
              <p className="text-2xl mb-8 opacity-80">Amazing! Final Score: {score}</p>
              <button
                onClick={startGame}
                className="flex items-center gap-3 bg-white text-green-900 px-8 py-4 rounded-full text-2xl font-bold hover:bg-zinc-200 transition-all"
              >
                <RotateCcw />
                PLAY AGAIN
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Controls (Visual only for now, or could implement touch) */}
        <div className="absolute bottom-4 left-4 flex gap-2 sm:hidden">
          <div className="w-12 h-12 bg-black/30 rounded-full flex items-center justify-center text-white"><ArrowLeft /></div>
          <div className="w-12 h-12 bg-black/30 rounded-full flex items-center justify-center text-white"><ArrowRight /></div>
        </div>
        <div className="absolute bottom-4 right-4 sm:hidden">
          <div className="w-12 h-12 bg-black/30 rounded-full flex items-center justify-center text-white"><ArrowUp /></div>
        </div>
      </div>

      <div className="mt-8 text-zinc-500 flex gap-8 items-center">
        <div className="flex items-center gap-2">
          <kbd className="bg-zinc-800 px-2 py-1 rounded text-zinc-300">←</kbd>
          <kbd className="bg-zinc-800 px-2 py-1 rounded text-zinc-300">→</kbd>
          <span>Move</span>
        </div>
        <div className="flex items-center gap-2">
          <kbd className="bg-zinc-800 px-2 py-1 rounded text-zinc-300">Space</kbd>
          <span>Jump</span>
        </div>
      </div>
    </div>
  );
}
