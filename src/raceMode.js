import * as THREE from 'three';
import { createSonicFriends } from './sonicFriends.js';
import { LANE_WIDTH } from './world.js';

export const RACE_LENGTH = 3600; // Exciting ~55-second high-speed Grand Prix race!

export class FriendsRaceManager {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.visible = false;
    this.scene.add(this.root);

    this.racers = createSonicFriends();
    // Hide the floating free-world beacons during the race and give each racer personality stats!
    const stats = {
      shadow: { baseSpeed: 64.5, burstChance: 0.35, startLane: 1, startOffset: -2.2 },
      tails: { baseSpeed: 62.5, burstChance: 0.28, startLane: -1, startOffset: -1.8 },
      knuckles: { baseSpeed: 61.0, burstChance: 0.25, startLane: 1, startOffset: -4.2 },
      amy: { baseSpeed: 59.5, burstChance: 0.22, startLane: -1, startOffset: -3.8 },
    };

    for (const r of this.racers) {
      r.beacon.visible = false;
      const st = stats[r.id] || stats.tails;
      r.baseSpeed = st.baseSpeed;
      r.burstChance = st.burstChance;
      r.startLane = st.startLane;
      r.startOffset = st.startOffset;
      r.distance = 0;
      r.speed = st.baseSpeed;
      r.lane = st.startLane;
      r.x = st.startLane * LANE_WIDTH;
      r.y = 0;
      r.velY = 0;
      r.laneTimer = 1.5 + Math.random() * 2;
      r.burstTimer = 0;
      r.jumpTimer = 2 + Math.random() * 3;
      r.finished = false;
      r.finishTime = 0;
      this.root.add(r.root);
    }
  }

  setActive(active) {
    this.root.visible = active;
  }

  reset() {
    for (const r of this.racers) {
      r.distance = -r.startOffset; // tiny staggered grid start right beside Sonic!
      r.speed = 0;
      r.lane = r.startLane;
      r.x = r.startLane * LANE_WIDTH;
      r.y = 0;
      r.velY = 0;
      r.laneTimer = 1.2 + Math.random() * 1.8;
      r.burstTimer = 0;
      r.jumpTimer = 2 + Math.random() * 2.5;
      r.finished = false;
      r.finishTime = 0;
      r.root.rotation.set(0, 0, 0);
      r.root.position.set(r.x, 0, r.startOffset);
      r.root.visible = true;
    }
  }

  updateCountdown(dt) {
    // Racers bounce excitedly at the starting line!
    const t = performance.now() * 0.006;
    for (const r of this.racers) {
      if (r.tailRotor) r.tailRotor.rotation.z += dt * 22;
      r.bodyGroup.position.y = (r.style === 'tails' ? 0.35 : 0) + Math.abs(Math.sin(t + r.phase)) * 0.14;
      r.bodyGroup.rotation.x = -0.22;
      r.leftLeg.rotation.x = Math.sin(t * 2 + r.phase) * 0.4;
      r.rightLeg.rotation.x = -Math.sin(t * 2 + r.phase) * 0.4;
      r.root.position.set(r.x, 0, r.startOffset);
    }
  }

  update(dt, sonicDistance, elapsed) {
    for (const r of this.racers) {
      // Friendly rubber-banding so the race stays thrilling, close, and winnable for a 6-year-old!
      const gap = r.distance - sonicDistance; // positive = rival is ahead of Sonic
      let targetSpeed = r.baseSpeed;

      // Occasional mini speed burst
      r.burstTimer -= dt;
      if (r.burstTimer <= 0 && Math.random() < r.burstChance * dt) {
        r.burstTimer = 1.6;
      }
      if (r.burstTimer > 0) targetSpeed += 9.5;

      // Keep rivals visually close and exciting (if way behind, catch up; if too far ahead, ease slightly!)
      if (gap < -38) targetSpeed += 14;
      else if (gap > 36) targetSpeed -= 12;
      else if (gap > 18) targetSpeed -= 5;

      r.speed = THREE.MathUtils.lerp(r.speed, targetSpeed, Math.min(1, dt * 3.2));
      r.distance += r.speed * dt;

      if (!r.finished && r.distance >= RACE_LENGTH) {
        r.finished = true;
        r.finishTime = elapsed;
      }

      // Playful lane switching so friends weave around Sonic!
      r.laneTimer -= dt;
      if (r.laneTimer <= 0) {
        r.laneTimer = 1.6 + Math.random() * 2.2;
        const choices = [-1, 0, 1];
        r.lane = choices[Math.floor(Math.random() * 3)];
      }
      const targetX = r.lane * LANE_WIDTH;
      const prevX = r.x;
      r.x = THREE.MathUtils.lerp(r.x, targetX, Math.min(1, dt * 6));
      const tilt = THREE.MathUtils.clamp((r.x - prevX) / Math.max(dt, 0.001) / 14, -0.8, 0.8);

      // Playful hops along the track!
      r.jumpTimer -= dt;
      if (r.jumpTimer <= 0 && r.y <= 0.05) {
        r.jumpTimer = 2.6 + Math.random() * 3.5;
        r.velY = 14.5;
      }
      r.velY -= 42 * dt;
      r.y += r.velY * dt;
      if (r.y < 0) {
        r.y = 0;
        r.velY = 0;
      }

      // Convert relative distance into Z coordinate (Sonic sits at Z = 0, forward is -Z!)
      const relZ = -(r.distance - sonicDistance);
      r.root.position.set(r.x, r.y, relZ);
      r.root.visible = relZ > -145 && relZ < 22;

      // Expressive running & flying animations!
      r.phase += dt * (14 + r.speed * 0.35);
      if (r.tailRotor) r.tailRotor.rotation.z += dt * 28;
      r.bodyGroup.rotation.x = -0.32;
      r.bodyGroup.rotation.z = -tilt * 0.45;
      if (r.style === 'tails') {
        r.bodyGroup.position.y = 0.48 + Math.sin(r.phase * 0.4) * 0.16;
        r.leftLeg.rotation.x = 0.4;
        r.rightLeg.rotation.x = 0.65;
        r.leftArm.rotation.x = 0.9;
        r.rightArm.rotation.x = 0.9;
      } else {
        r.bodyGroup.position.y = Math.abs(Math.sin(r.phase)) * 0.14;
        r.leftLeg.rotation.x = Math.sin(r.phase) * 1.15;
        r.rightLeg.rotation.x = -Math.sin(r.phase) * 1.15;
        r.leftArm.rotation.x = -Math.sin(r.phase) * 0.9;
        r.rightArm.rotation.x = Math.sin(r.phase) * 0.9;
      }
    }
  }

  getStandings(sonicDistance) {
    const all = [
      { id: 'sonic', nameAr: 'سونيك (أنت!)', icon: '🔵', distance: sonicDistance, isPlayer: true },
      ...this.racers.map((r) => ({
        id: r.id,
        nameAr: r.nameAr,
        icon: r.icon,
        distance: r.distance,
        isPlayer: false,
      })),
    ];
    all.sort((a, b) => b.distance - a.distance);
    return all;
  }

  getSonicRank(sonicDistance) {
    let rank = 1;
    for (const r of this.racers) {
      if (r.distance > sonicDistance) rank++;
    }
    return rank;
  }
}
