/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum GameStatus {
  START = 'START',
  PLAYING = 'PLAYING',
  ROUND_OVER = 'ROUND_OVER',
  WIN = 'WIN',
  GAMEOVER = 'GAMEOVER',
}

export interface Point {
  x: number;
  y: number;
}

export interface Entity {
  id: string;
  x: number;
  y: number;
}

export interface Rocket extends Entity {
  targetX: number;
  targetY: number;
  speed: number;
  progress: number; // 0 to 1
}

export interface Interceptor extends Entity {
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  speed: number;
  progress: number;
}

export interface Explosion extends Entity {
  radius: number;
  maxRadius: number;
  growing: boolean;
  done: boolean;
}

export interface Battery extends Entity {
  ammo: number;
  maxAmmo: number;
  destroyed: boolean;
}

export interface City extends Entity {
  destroyed: boolean;
}

export const GAME_CONSTANTS = {
  POINTS_PER_ROCKET: 20,
  WIN_SCORE: 1000,
  INITIAL_LEFT_AMMO: 40,
  INITIAL_CENTER_AMMO: 80,
  INITIAL_RIGHT_AMMO: 40,
  EXPLOSION_MAX_RADIUS: 40,
  EXPLOSION_SPEED: 1.5,
  ROCKET_SPEED_MIN: 0.5,
  ROCKET_SPEED_MAX: 1.5,
  INTERCEPTOR_SPEED: 5,
};
