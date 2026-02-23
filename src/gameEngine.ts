/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Point, Rocket, Interceptor, Explosion, Battery, City, GAME_CONSTANTS } from './types';

export class GameEngine {
  rockets: Rocket[] = [];
  interceptors: Interceptor[] = [];
  explosions: Explosion[] = [];
  batteries: Battery[] = [];
  cities: City[] = [];
  score: number = 0;
  width: number = 800;
  height: number = 600;
  round: number = 1;
  
  rocketsSpawnedInRound: number = 0;
  rocketsPerRound: number = 10;
  lastSpawnTime: number = 0;
  spawnInterval: number = 2000;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.initLevel();
  }

  initLevel() {
    const groundY = this.height - 40;
    
    // Initialize batteries
    this.batteries = [
      { id: 'b1', x: 50, y: groundY, ammo: GAME_CONSTANTS.INITIAL_LEFT_AMMO, maxAmmo: GAME_CONSTANTS.INITIAL_LEFT_AMMO, destroyed: false },
      { id: 'b2', x: this.width / 2, y: groundY, ammo: GAME_CONSTANTS.INITIAL_CENTER_AMMO, maxAmmo: GAME_CONSTANTS.INITIAL_CENTER_AMMO, destroyed: false },
      { id: 'b3', x: this.width - 50, y: groundY, ammo: GAME_CONSTANTS.INITIAL_RIGHT_AMMO, maxAmmo: GAME_CONSTANTS.INITIAL_RIGHT_AMMO, destroyed: false },
    ];

    // Initialize cities
    const cityPositions = [
      this.width * 0.15, this.width * 0.25, this.width * 0.35,
      this.width * 0.65, this.width * 0.75, this.width * 0.85
    ];
    
    this.cities = cityPositions.map((x, i) => ({
      id: `c${i}`,
      x,
      y: groundY,
      destroyed: false
    }));
  }

  handleRoundEnd() {
    // Count remaining ammo as score
    this.batteries.forEach(b => {
      if (!b.destroyed) {
        this.score += b.ammo * 5; // Bonus points for saved ammo
        b.ammo = b.maxAmmo;
      }
    });
    
    this.round++;
    this.rocketsSpawnedInRound = 0;
    this.rocketsPerRound = 10 + (this.round * 2);
    this.spawnInterval = Math.max(400, 2000 - (this.round * 150));
    this.rockets = [];
    this.interceptors = [];
    this.explosions = [];
  }

  update(deltaTime: number, currentTime: number) {
    // Spawn rockets
    if (this.rocketsSpawnedInRound < this.rocketsPerRound && currentTime - this.lastSpawnTime > this.spawnInterval) {
      this.spawnRocket();
      this.lastSpawnTime = currentTime;
      this.rocketsSpawnedInRound++;
    }

    // Check for round over
    if (this.rocketsSpawnedInRound >= this.rocketsPerRound && this.rockets.length === 0 && this.explosions.length === 0) {
      this.handleRoundEnd();
    }

    // Update rockets
    this.rockets = this.rockets.filter(rocket => {
      rocket.progress += (rocket.speed / 1000) * deltaTime;
      if (rocket.progress >= 1) {
        this.handleRocketImpact(rocket);
        return false;
      }
      return true;
    });

    // Update interceptors
    this.interceptors = this.interceptors.filter(interceptor => {
      interceptor.progress += (interceptor.speed / 100);
      if (interceptor.progress >= 1) {
        this.createExplosion(interceptor.targetX, interceptor.targetY);
        return false;
      }
      return true;
    });

    // Update explosions
    this.explosions = this.explosions.filter(explosion => {
      if (explosion.growing) {
        explosion.radius += GAME_CONSTANTS.EXPLOSION_SPEED;
        if (explosion.radius >= explosion.maxRadius) {
          explosion.growing = false;
        }
      } else {
        explosion.radius -= GAME_CONSTANTS.EXPLOSION_SPEED;
        if (explosion.radius <= 0) {
          return false;
        }
      }
      
      // Check collision with rockets
      this.rockets = this.rockets.filter(rocket => {
        const rx = this.getRocketX(rocket);
        const ry = this.getRocketY(rocket);
        const dist = Math.sqrt(Math.pow(rx - explosion.x, 2) + Math.pow(ry - explosion.y, 2));
        if (dist < explosion.radius) {
          this.score += GAME_CONSTANTS.POINTS_PER_ROCKET;
          return false;
        }
        return true;
      });

      return true;
    });
  }

  private spawnRocket() {
    const startX = Math.random() * this.width;
    const targets = [...this.cities.filter(c => !c.destroyed), ...this.batteries.filter(b => !b.destroyed)];
    if (targets.length === 0) return;
    
    const target = targets[Math.floor(Math.random() * targets.length)];
    this.rockets.push({
      id: Math.random().toString(36).substr(2, 9),
      x: startX,
      y: 0,
      targetX: target.x,
      targetY: target.y,
      speed: GAME_CONSTANTS.ROCKET_SPEED_MIN + Math.random() * (GAME_CONSTANTS.ROCKET_SPEED_MAX - GAME_CONSTANTS.ROCKET_SPEED_MIN),
      progress: 0
    });
  }

  private handleRocketImpact(rocket: Rocket) {
    this.createExplosion(rocket.targetX, rocket.targetY, 20);
    
    // Check what was hit
    const city = this.cities.find(c => c.x === rocket.targetX && c.y === rocket.targetY);
    if (city) city.destroyed = true;
    
    const battery = this.batteries.find(b => b.x === rocket.targetX && b.y === rocket.targetY);
    if (battery) battery.destroyed = true;
  }

  private createExplosion(x: number, y: number, maxRadius = GAME_CONSTANTS.EXPLOSION_MAX_RADIUS) {
    this.explosions.push({
      id: Math.random().toString(36).substr(2, 9),
      x,
      y,
      radius: 0,
      maxRadius,
      growing: true,
      done: false
    });
  }

  fireInterceptor(targetX: number, targetY: number): boolean {
    // Find best battery
    const availableBatteries = this.batteries
      .filter(b => !b.destroyed && b.ammo > 0)
      .sort((a, b) => {
        const distA = Math.sqrt(Math.pow(a.x - targetX, 2) + Math.pow(a.y - targetY, 2));
        const distB = Math.sqrt(Math.pow(b.x - targetX, 2) + Math.pow(b.y - targetY, 2));
        return distA - distB;
      });

    if (availableBatteries.length === 0) return false;

    const battery = availableBatteries[0];
    battery.ammo--;
    
    this.interceptors.push({
      id: Math.random().toString(36).substr(2, 9),
      x: battery.x,
      y: battery.y,
      startX: battery.x,
      startY: battery.y,
      targetX,
      targetY,
      speed: GAME_CONSTANTS.INTERCEPTOR_SPEED,
      progress: 0
    });

    return true;
  }

  getRocketX(rocket: Rocket) {
    return rocket.x + (rocket.targetX - rocket.x) * rocket.progress;
  }

  getRocketY(rocket: Rocket) {
    return rocket.y + (rocket.targetY - rocket.y) * rocket.progress;
  }

  getInterceptorX(interceptor: Interceptor) {
    return interceptor.startX + (interceptor.targetX - interceptor.startX) * interceptor.progress;
  }

  getInterceptorY(interceptor: Interceptor) {
    return interceptor.startY + (interceptor.targetY - interceptor.startY) * interceptor.progress;
  }

  isGameOver() {
    return this.batteries.every(b => b.destroyed);
  }

  isWin() {
    return this.score >= GAME_CONSTANTS.WIN_SCORE;
  }
}
