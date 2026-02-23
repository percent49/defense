/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { GameEngine } from '../gameEngine';
import { GameStatus, GAME_CONSTANTS } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, RotateCcw, Play, Shield, Target, Zap } from 'lucide-react';

const LANGUAGES = {
  zh: {
    title: '老霹雳的星际防御',
    start: '开始游戏',
    win: '防御成功！',
    lose: '防线崩溃',
    score: '得分',
    ammo: '弹药',
    restart: '再玩一次',
    instructions: '点击屏幕发射拦截导弹。保护城市和炮台！',
    targetScore: '目标得分',
    round: '第 {n} 轮',
  },
  en: {
    title: "Old Pili's Interstellar Defense",
    start: 'Start Game',
    win: 'Defense Successful!',
    lose: 'Defense Collapsed',
    score: 'Score',
    ammo: 'Ammo',
    restart: 'Play Again',
    instructions: 'Click screen to fire interceptors. Protect cities and batteries!',
    targetScore: 'Target Score',
    round: 'Round {n}',
  }
};

export default function Game() {
  const [lang, setLang] = useState<'zh' | 'en'>('zh');
  const [status, setStatus] = useState<GameStatus>(GameStatus.START);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const requestRef = useRef<number>(0);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const t = LANGUAGES[lang];

  const initGame = () => {
    if (canvasRef.current) {
      const { width, height } = canvasRef.current.getBoundingClientRect();
      canvasRef.current.width = width;
      canvasRef.current.height = height;
      engineRef.current = new GameEngine(width, height);
      setScore(0);
      setStatus(GameStatus.PLAYING);
    }
  };

  const gameLoop = (time: number) => {
    if (!engineRef.current || status !== GameStatus.PLAYING) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Update
    engineRef.current.update(16, time); // Fixed delta for simplicity
    setScore(engineRef.current.score);
    setRound(engineRef.current.round);

    if (engineRef.current.isGameOver()) {
      setStatus(GameStatus.GAMEOVER);
    } else if (engineRef.current.isWin()) {
      setStatus(GameStatus.WIN);
    }

    // Draw
    draw(ctx);
    requestRef.current = requestAnimationFrame(gameLoop);
  };

  const draw = (ctx: CanvasRenderingContext2D) => {
    const engine = engineRef.current!;
    const { width, height } = ctx.canvas;

    // Clear
    ctx.fillStyle = '#0a0a0f';
    ctx.fillRect(0, 0, width, height);

    // Draw Ground
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, height - 40, width, 40);

    // Draw Cities
    engine.cities.forEach(city => {
      if (!city.destroyed) {
        ctx.fillStyle = '#4ecca3';
        ctx.fillRect(city.x - 15, city.y - 20, 30, 20);
        // Windows
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(city.x - 10, city.y - 15, 5, 5);
        ctx.fillRect(city.x + 5, city.y - 15, 5, 5);
      } else {
        ctx.fillStyle = '#333';
        ctx.fillRect(city.x - 15, city.y - 5, 30, 5);
      }
    });

    // Draw Batteries
    engine.batteries.forEach(battery => {
      if (!battery.destroyed) {
        ctx.fillStyle = '#3498db';
        ctx.beginPath();
        ctx.arc(battery.x, battery.y, 20, Math.PI, 0);
        ctx.fill();
        
        // Cannon
        const angle = Math.atan2(mousePos.y - battery.y, mousePos.x - battery.x);
        ctx.save();
        ctx.translate(battery.x, battery.y);
        ctx.rotate(angle);
        ctx.fillStyle = '#2980b9';
        ctx.fillRect(0, -5, 30, 10);
        ctx.restore();

        // Ammo text
        ctx.fillStyle = '#fff';
        ctx.font = '12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(battery.ammo.toString(), battery.x, battery.y + 15);
      }
    });

    // Draw Rockets
    engine.rockets.forEach(rocket => {
      const rx = engine.getRocketX(rocket);
      const ry = engine.getRocketY(rocket);
      
      ctx.strokeStyle = 'rgba(255, 100, 100, 0.5)';
      ctx.beginPath();
      ctx.moveTo(rocket.x, rocket.y);
      ctx.lineTo(rx, ry);
      ctx.stroke();

      ctx.fillStyle = '#ff4d4d';
      ctx.beginPath();
      ctx.arc(rx, ry, 2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw Interceptors
    engine.interceptors.forEach(interceptor => {
      const ix = engine.getInterceptorX(interceptor);
      const iy = engine.getInterceptorY(interceptor);

      ctx.strokeStyle = 'rgba(100, 200, 255, 0.5)';
      ctx.beginPath();
      ctx.moveTo(interceptor.startX, interceptor.startY);
      ctx.lineTo(ix, iy);
      ctx.stroke();

      ctx.fillStyle = '#00d2ff';
      ctx.beginPath();
      ctx.arc(ix, iy, 2, 0, Math.PI * 2);
      ctx.fill();

      // Target X
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(interceptor.targetX - 5, interceptor.targetY - 5);
      ctx.lineTo(interceptor.targetX + 5, interceptor.targetY + 5);
      ctx.moveTo(interceptor.targetX + 5, interceptor.targetY - 5);
      ctx.lineTo(interceptor.targetX - 5, interceptor.targetY + 5);
      ctx.stroke();
    });

    // Draw Explosions
    engine.explosions.forEach(explosion => {
      const gradient = ctx.createRadialGradient(
        explosion.x, explosion.y, 0,
        explosion.x, explosion.y, explosion.radius
      );
      gradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
      gradient.addColorStop(0.5, 'rgba(255, 165, 0, 0.5)');
      gradient.addColorStop(1, 'rgba(255, 69, 0, 0)');

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(explosion.x, explosion.y, explosion.radius, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  useEffect(() => {
    if (status === GameStatus.PLAYING) {
      requestRef.current = requestAnimationFrame(gameLoop);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [status]);

  const handleCanvasClick = (e: React.MouseEvent | React.TouchEvent) => {
    if (status !== GameStatus.PLAYING || !engineRef.current || !canvasRef.current) return;
    
    const rect = canvasRef.current.getBoundingClientRect();
    let x, y;
    if ('touches' in e) {
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = (e as React.MouseEvent).clientX - rect.left;
      y = (e as React.MouseEvent).clientY - rect.top;
    }
    
    engineRef.current.fireInterceptor(x, y);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden font-sans text-white">
      {/* Header UI */}
      <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-center z-10 pointer-events-none">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 pointer-events-auto">
            <Target className="w-4 h-4 text-emerald-400" />
            <span className="text-sm font-mono uppercase tracking-wider opacity-60">{t.score}</span>
            <span className="text-xl font-bold text-emerald-400">{score}</span>
          </div>
          <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 pointer-events-auto">
            <Shield className="w-4 h-4 text-blue-400" />
            <span className="text-sm font-mono uppercase tracking-wider opacity-60">{t.targetScore}</span>
            <span className="text-xl font-bold text-blue-400">{GAME_CONSTANTS.WIN_SCORE}</span>
          </div>
          <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 pointer-events-auto">
            <span className="text-sm font-mono uppercase tracking-wider opacity-60">{t.round.replace('{n}', round.toString())}</span>
          </div>
        </div>

        <div className="flex gap-2 pointer-events-auto">
          <button 
            onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}
            className="bg-white/10 hover:bg-white/20 px-3 py-1 rounded-md text-xs transition-colors"
          >
            {lang === 'zh' ? 'English' : '中文'}
          </button>
        </div>
      </div>

      {/* Game Canvas */}
      <canvas
        ref={canvasRef}
        onMouseMove={handleMouseMove}
        onClick={handleCanvasClick}
        onTouchStart={handleCanvasClick}
        className="w-full h-full cursor-crosshair"
      />

      {/* Overlays */}
      <AnimatePresence>
        {status === GameStatus.START && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-20 p-6 text-center"
          >
            <motion.h1 
              initial={{ y: -20 }}
              animate={{ y: 0 }}
              className="text-6xl md:text-8xl font-black mb-4 tracking-tighter italic text-transparent bg-clip-text bg-gradient-to-b from-white to-white/40"
            >
              {t.title}
            </motion.h1>
            <p className="text-white/60 mb-8 max-w-md">{t.instructions}</p>
            <button
              onClick={initGame}
              className="group relative flex items-center gap-3 bg-white text-black px-8 py-4 rounded-full font-bold text-xl hover:scale-105 transition-transform"
            >
              <Play className="w-6 h-6 fill-current" />
              {t.start}
            </button>
          </motion.div>
        )}

        {status === GameStatus.WIN && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-emerald-900/40 backdrop-blur-xl z-20 p-6 text-center"
          >
            <Trophy className="w-24 h-24 text-yellow-400 mb-6" />
            <h2 className="text-6xl font-black mb-2">{t.win}</h2>
            <p className="text-2xl mb-8 opacity-80">{t.score}: {score}</p>
            <button
              onClick={initGame}
              className="flex items-center gap-3 bg-white text-black px-8 py-4 rounded-full font-bold text-xl hover:scale-105 transition-transform"
            >
              <RotateCcw className="w-6 h-6" />
              {t.restart}
            </button>
          </motion.div>
        )}

        {status === GameStatus.GAMEOVER && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-red-900/40 backdrop-blur-xl z-20 p-6 text-center"
          >
            <Zap className="w-24 h-24 text-red-500 mb-6" />
            <h2 className="text-6xl font-black mb-2">{t.lose}</h2>
            <p className="text-2xl mb-8 opacity-80">{t.score}: {score}</p>
            <button
              onClick={initGame}
              className="flex items-center gap-3 bg-white text-black px-8 py-4 rounded-full font-bold text-xl hover:scale-105 transition-transform"
            >
              <RotateCcw className="w-6 h-6" />
              {t.restart}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom HUD */}
      <div className="absolute bottom-0 left-0 w-full p-6 flex justify-center gap-8 z-10 pointer-events-none">
        {engineRef.current?.batteries.map((b, i) => (
          <div key={b.id} className={`flex flex-col items-center gap-1 transition-opacity ${b.destroyed ? 'opacity-20' : 'opacity-100'}`}>
            <div className="h-1 w-16 bg-white/10 rounded-full overflow-hidden">
              <div 
                className="h-full bg-blue-400 transition-all duration-300"
                style={{ width: `${(b.ammo / b.maxAmmo) * 100}%` }}
              />
            </div>
            <span className="text-[10px] font-mono uppercase tracking-widest opacity-40">Battery {i + 1}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
