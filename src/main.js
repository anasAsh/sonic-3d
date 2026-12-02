import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { SonicCharacter, SpeedRibbonTrail } from './sonicModel.js';
import { GameWorld, LANE_WIDTH, ZONES } from './world.js';
import { EntityManager } from './entities.js';
import { SoundEngine } from './audio.js';
import { GamepadController } from './gamepad.js';
import { MinecraftFreeWorld, BLOCK_PALETTE } from './freeWorld.js';
import { FriendsRaceManager, RACE_LENGTH } from './raceMode.js';

const SUPER_RING_TARGET = 45;
const MAX_NORMAL_SPEED = 78;
const BOOST_SPEED = 104;
const SUPER_SPEED = 112;

class SonicGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.audio = new SoundEngine();

    this.selectedStageIdx = 0;
    this.completedStages = new Set();

    this._initRenderer();
    this._initScene();
    this._initUI();
    this._initControls();
    this._initGamepad();

    this.state = 'title'; // 'title' | 'playing' | 'stageClear'
    this._resetGameState(0);
    this._renderStageGrid();

    this.clock = new THREE.Clock();
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.32;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 420);
    this.camera.position.set(2.8, 2.3, -5.6);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.20,
      0.32,
      1.15
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.composer.setSize(w, h);
    });
  }

  _initScene() {
    this.world = new GameWorld(this.scene);
    this.freeWorld = new MinecraftFreeWorld(this.scene);
    this.raceManager = new FriendsRaceManager(this.scene);
    this.sonic = new SonicCharacter();
    this.scene.add(this.sonic.root);
    this.trail = new SpeedRibbonTrail(this.scene);
    this.entities = new EntityManager(this.scene);
  }

  _initUI() {
    this.ui = {
      titleOverlay: document.getElementById('title-overlay'),
      stageGrid: document.getElementById('stage-grid'),
      stageClearOverlay: document.getElementById('stage-clear-overlay'),
      clearTitle: document.getElementById('clear-title'),
      clearSubtitle: document.getElementById('clear-subtitle'),
      clearRings: document.getElementById('clear-rings'),
      clearScore: document.getElementById('clear-score'),
      nextPreview: document.getElementById('next-preview'),
      nextStageBtn: document.getElementById('next-stage-btn'),
      replayStageBtn: document.getElementById('replay-stage-btn'),
      stagesMenuBtn: document.getElementById('stages-menu-btn'),
      hud: document.getElementById('hud'),
      touchControls: document.getElementById('touch-controls'),
      playBtn: document.getElementById('play-btn'),
      playBtnText: document.getElementById('play-btn-text'),
      raceBtn: document.getElementById('race-btn'),
      freeWorldBtn: document.getElementById('free-world-btn'),
      mapBtn: document.getElementById('map-btn'),
      muteBtn: document.getElementById('mute-btn'),
      restartBtn: document.getElementById('restart-btn'),
      boostBtn: document.getElementById('btn-boost'),
      ringsVal: document.getElementById('rings-val'),
      scoreVal: document.getElementById('score-val'),
      speedVal: document.getElementById('speed-val'),
      zoneBadge: document.getElementById('zone-badge'),
      missionFill: document.getElementById('mission-fill'),
      missionLabel: document.getElementById('mission-label'),
      superFill: document.getElementById('super-fill'),
      superLabel: document.getElementById('super-label'),
      bannerToast: document.getElementById('banner-toast'),
      speedOverlay: document.getElementById('speed-overlay'),
      gamepadBadge: document.getElementById('gamepad-badge'),
      buildHotbar: document.getElementById('build-hotbar'),
      hotbarSlots: document.getElementById('hotbar-slots'),
      placeBlockBtn: document.getElementById('btn-place-block'),
      breakBlockBtn: document.getElementById('btn-break-block'),
    };

    this.ui.playBtn.addEventListener('click', () => this.startStage(this.selectedStageIdx));
    this.ui.raceBtn?.addEventListener('click', () => this.startFriendsRace(this.selectedStageIdx));
    this.ui.freeWorldBtn?.addEventListener('click', () => this.startFreeWorld());
    this.ui.restartBtn.addEventListener('click', () => {
      if (this.state === 'freeWorld') this.startFreeWorld();
      else if (this.state === 'race') this.startFriendsRace(this.stageIndex);
      else this.startStage(this.stageIndex);
    });
    this.ui.mapBtn.addEventListener('click', () => this.openStageMenu());
    this.ui.stagesMenuBtn.addEventListener('click', () => this.openStageMenu());
    this.ui.replayStageBtn.addEventListener('click', () => {
      if (this.lastClearedWasRace) this.startFriendsRace(this.stageIndex);
      else this.startStage(this.stageIndex);
    });
    this.ui.nextStageBtn.addEventListener('click', () => {
      if (this.lastClearedWasRace) {
        this.startFriendsRace((this.stageIndex + 1) % ZONES.length);
      } else {
        const nextIdx = (this.stageIndex + 1) % ZONES.length;
        this.startStage(nextIdx);
      }
    });

    this.ui.muteBtn.addEventListener('click', () => {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      this.ui.muteBtn.textContent = muted ? '🔇' : '🔊';
    });

    this.ui.placeBlockBtn?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.audio.unlock();
      if (this.state === 'freeWorld') this._doPlaceBlock();
    });
    this.ui.breakBlockBtn?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.audio.unlock();
      if (this.state === 'freeWorld') this._doBreakBlock();
    });
    this._renderHotbar();

    const bindBtn = (id, fn) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.unlock();
        if (this.state === 'playing' || this.state === 'race' || this.state === 'freeWorld') fn();
      });
    };
    bindBtn('btn-left', () => {
      if (this.state === 'freeWorld') this.freeCamYaw += 0.35;
      else this.changeLane(-1);
    });
    bindBtn('btn-right', () => {
      if (this.state === 'freeWorld') this.freeCamYaw -= 0.35;
      else this.changeLane(1);
    });
    bindBtn('btn-jump', () => this.doJump());
    bindBtn('btn-roll', () => this.doRoll());
    bindBtn('btn-boost', () => this.triggerManualBoost());
  }

  _renderStageGrid() {
    this.ui.stageGrid.innerHTML = '';
    ZONES.forEach((z, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `stage-card${idx === this.selectedStageIdx ? ' selected' : ''}`;
      card.dataset.stage = String(idx);
      const stars = this.completedStages.has(z.id) ? '⭐⭐⭐' : '☆☆☆';
      card.innerHTML = `
        <span class="stage-num">المرحلة ${z.stageNum}</span>
        <span class="stage-icon">${z.icon}</span>
        <span class="stage-name">${z.nameAr}</span>
        <span class="stage-mission">${z.missionIcon} ${z.missionAr}</span>
        <span class="stage-sound">🎵 ${z.soundDescAr}</span>
        <span class="stage-stars">${stars}</span>
      `;
      card.addEventListener('click', () => {
        this.selectedStageIdx = idx;
        this.world.applyZoneImmediate(idx);
        this.audio.playStageSelectPreview(z.id);
        this._renderStageGrid();
      });
      this.ui.stageGrid.appendChild(card);
    });

    const sel = ZONES[this.selectedStageIdx];
    this.ui.playBtnText.textContent = `🚀 ابدأ المرحلة ${sel.stageNum}: ${sel.nameAr}!`;
  }

  _renderHotbar() {
    if (!this.ui.hotbarSlots) return;
    this.ui.hotbarSlots.innerHTML = '';
    BLOCK_PALETTE.forEach((b, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `hotbar-slot${idx === this.freeWorld.selectedBlockIdx ? ' active' : ''}`;
      btn.innerHTML = `<span class="slot-icon">${b.icon}</span><span class="slot-name">${b.nameAr}</span>`;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.unlock();
        this._selectBlockSlot(idx);
      });
      this.ui.hotbarSlots.appendChild(btn);
    });
  }

  _selectBlockSlot(idx) {
    this.freeWorld.selectedBlockIdx = (idx + BLOCK_PALETTE.length) % BLOCK_PALETTE.length;
    this._renderHotbar();
    this.audio.playBlockPlace();
  }

  _doPlaceBlock() {
    const placed = this.freeWorld.placeBlockAtCursor(this.freePos);
    if (placed) {
      this.audio.playBlockPlace();
      this.gamepad?.rumble(65, 0.28, 0.15);
      this.score += 10;
    }
  }

  _doBreakBlock() {
    const res = this.freeWorld.destroyBlockAtCursor();
    if (!res) return;
    if (res.exploded) {
      this.audio.playTntBoom();
      this.gamepad?.rumble(320, 0.85, 0.9);
      this.score += 100;
      this._showToast('💥 بووم!! انفجار TNT رائع! 💥', '#ff5e5e');
    } else {
      this.audio.playBlockBreak();
      this.gamepad?.rumble(90, 0.35, 0.3);
      this.score += 15;
    }
  }

  openStageMenu() {
    this.audio.stopMusic();
    this.state = 'title';
    this.freeWorld.setActive(false);
    this.raceManager.setActive(false);
    this.world.setRunnerVisible(true);
    this.sonic.root.rotation.set(0, 0, 0);
    this.sonic.root.position.set(0, 0, 0);
    this.selectedStageIdx = this.stageIndex;
    this.world.applyZoneImmediate(this.selectedStageIdx);
    this._renderStageGrid();

    this.ui.hud.classList.add('hidden');
    this.ui.touchControls.classList.add('hidden');
    this.ui.buildHotbar?.classList.add('hidden');
    this.ui.stageClearOverlay.classList.add('hidden');
    this.ui.titleOverlay.classList.remove('hidden');
  }

  startFreeWorld() {
    this.audio.unlock();
    this.audio.stopMusic();
    this.state = 'freeWorld';

    // Hide endless runner chunks & entities, show lush Minecraft Free World!
    this.entities.reset('rings');
    for (const it of this.entities.items) this.scene.remove(it.mesh);
    this.entities.items = [];
    this.world.applyZoneImmediate(4); // Sunny Minecraft Sky & lighting!
    this.world.setRunnerVisible(false);
    this.raceManager.setActive(false);
    this.freeWorld.setActive(true);
    this.freeWorld.resetExploration();

    this.freePos = new THREE.Vector3(0, 0, 2);
    this.freeYaw = 0; // Sonic facing -Z initially
    this.freeCamYaw = 0;
    this.freeSpeed = 0;
    this.velY = 0;
    this.jumpsLeft = 2;
    this.rollTimer = 0;
    this.rings = 0;
    this.freeDiamonds = 0;
    this.friendsFound = 0;
    this.score = 0;

    this.sonic.setSuperMode(false);
    this.sonic.root.position.copy(this.freePos);
    this.sonic.root.rotation.set(0, 0, 0);
    this.trail.reset(this.freePos);

    this.audio.setStage('blockWorld');
    this.audio.playBoost();
    this.audio.startMusic();

    this.ui.titleOverlay.classList.add('hidden');
    this.ui.stageClearOverlay.classList.add('hidden');
    this.ui.hud.classList.remove('hidden');
    this.ui.touchControls.classList.add('hidden');
    this.ui.buildHotbar?.classList.remove('hidden');
    this._renderHotbar();
    this._updateFreeWorldHUD();
    this._showToast('🌍 ابني (▢ / F) • كسّر (△ / G) • رجوع (◯)! 🧱⛏️', '#4dff73');
  }

  _updateFreeWorldHUD() {
    this.ui.ringsVal.textContent = this.rings;
    this.ui.scoreVal.textContent = Math.floor(this.score);
    const kmh = Math.round(this.freeSpeed * 4.5);
    this.ui.speedVal.textContent = `${kmh} كم/س`;
    this.ui.zoneBadge.textContent = `🌍 عالم المكعبات المفتوح • 💎 ${this.freeDiamonds}`;

    const totalFriends = this.freeWorld.friends.length;
    const pct = Math.min(100, (this.friendsFound / totalFriends) * 100);
    this.ui.missionFill.style.width = `${pct}%`;
    this.ui.missionFill.classList.toggle('mission-done', this.friendsFound >= totalFriends);
    this.ui.missionLabel.textContent = this.friendsFound >= totalFriends
      ? '🎉 وجدت جميع أصدقاء سونيك! استمتع بالتجول! 🎉'
      : `🤝 أصدقاء سونيك معك: ${this.friendsFound}/${totalFriends} (تيلز، ناكلز، إيمي، شادو)`;

    this.ui.superFill.style.width = `${Math.min(100, (this.freeDiamonds / 11) * 100)}%`;
    this.ui.superFill.classList.remove('super-active');
    this.ui.superLabel.textContent = `💎 جواهر القرية: ${this.freeDiamonds}/11`;
  }

  _initControls() {
    this.keys = new Set();
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (this.state === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        this.startStage(this.selectedStageIdx);
        return;
      }
      if (this.state === 'stageClear' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        if (this.lastClearedWasRace) this.startFriendsRace((this.stageIndex + 1) % ZONES.length);
        else this.startStage((this.stageIndex + 1) % ZONES.length);
        return;
      }
      if (this.state === 'freeWorld') {
        if (e.code === 'Space') {
          e.preventDefault();
          this.doJump();
        } else if (e.code === 'KeyF' || e.code === 'KeyB') {
          e.preventDefault();
          this._doPlaceBlock();
        } else if (e.code === 'KeyG' || e.code === 'KeyX') {
          e.preventDefault();
          this._doBreakBlock();
        } else if (e.code === 'KeyC' || e.code === 'ControlLeft') {
          e.preventDefault();
          this.doRoll();
        } else if (e.code.startsWith('Digit')) {
          const num = parseInt(e.code.replace('Digit', ''), 10);
          if (num >= 1 && num <= BLOCK_PALETTE.length) {
            this._selectBlockSlot(num - 1);
          }
        } else if (e.code === 'Escape') {
          this.openStageMenu();
        }
        return;
      }
      if (this.state !== 'playing' && this.state !== 'race') return;
      if (this.state === 'race' && this.raceCountdown > 0) return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        this.changeLane(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        this.changeLane(1);
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        this.doJump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        this.doRoll();
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyB') {
        e.preventDefault();
        this.triggerManualBoost();
      }
    });

    // Mouse click build/destroy directly on canvas in Free World!
    this.canvas.addEventListener('contextmenu', (e) => {
      if (this.state === 'freeWorld') e.preventDefault();
    });
    this.canvas.addEventListener('mousedown', (e) => {
      if (this.state !== 'freeWorld') return;
      this.audio.unlock();
      if (e.button === 2) this._doPlaceBlock();
      else if (e.button === 0) this._doBreakBlock();
    });

    let startX = 0;
    let startY = 0;
    this.canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 0) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, { passive: true });

    this.canvas.addEventListener('touchend', (e) => {
      if (this.state !== 'playing' || e.changedTouches.length === 0) return;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) < 25 && Math.abs(dy) < 25) {
        this.doJump();
        return;
      }
      if (Math.abs(dx) > Math.abs(dy)) {
        this.changeLane(dx > 0 ? 1 : -1);
      } else if (dy < 0) {
        this.doJump();
      } else {
        this.doRoll();
      }
    }, { passive: true });
  }

  _initGamepad() {
    this.gamepad = new GamepadController({
      onConnectionChange: (isConnected) => {
        if (this.ui.gamepadBadge) {
          this.ui.gamepadBadge.classList.toggle('hidden', !isConnected);
        }
        if (isConnected) {
          this._showToast('🎮 يد التحكم PS5 متصلة! استمتع باللعب!', '#00e5ff');
        }
      },
      onAnyInput: () => {
        this.audio.unlock();
      },
      onLeft: () => {
        if (this.state === 'playing' || (this.state === 'race' && this.raceCountdown <= 0)) {
          this.changeLane(-1);
        } else if (this.state === 'title') {
          this._selectStageWithPreview((this.selectedStageIdx + 1) % ZONES.length);
        }
      },
      onRight: () => {
        if (this.state === 'playing' || (this.state === 'race' && this.raceCountdown <= 0)) {
          this.changeLane(1);
        } else if (this.state === 'title') {
          this._selectStageWithPreview((this.selectedStageIdx - 1 + ZONES.length) % ZONES.length);
        }
      },
      onJumpOrConfirm: (isCross) => {
        if (this.state === 'playing' || (this.state === 'race' && this.raceCountdown <= 0) || (this.state === 'freeWorld' && isCross)) {
          this.doJump();
        } else if (this.state === 'title' && isCross) {
          this.startStage(this.selectedStageIdx);
        } else if (this.state === 'stageClear' && isCross) {
          if (this.lastClearedWasRace) this.startFriendsRace((this.stageIndex + 1) % ZONES.length);
          else this.startStage((this.stageIndex + 1) % ZONES.length);
        }
      },
      onBack: () => {
        // PS5 Circle (◯) ALWAYS goes back to the Main Menu from any mode or result screen!
        if (this.state !== 'title') {
          this.openStageMenu();
        }
      },
      onSquareOrDown: (isSquare) => {
        if (this.state === 'freeWorld' && isSquare) {
          this._doPlaceBlock();
        } else if (this.state === 'playing' || (this.state === 'race' && this.raceCountdown <= 0)) {
          this.doRoll();
        } else if (this.state === 'title' && isSquare) {
          this.startFriendsRace(this.selectedStageIdx);
        } else if (this.state === 'stageClear' && isSquare) {
          if (this.lastClearedWasRace) this.startFriendsRace(this.stageIndex);
          else this.startStage(this.stageIndex);
        }
      },
      onTriangle: () => {
        if (this.state === 'freeWorld') {
          // PS5 Triangle (△) breaks blocks / detonates TNT in Open World!
          this._doBreakBlock();
        } else if (this.state === 'playing' || (this.state === 'race' && this.raceCountdown <= 0)) {
          this.triggerManualBoost();
        } else if (this.state === 'title') {
          this.startFreeWorld();
        }
      },
      onTrigger: (isR2, isL2) => {
        if (this.state === 'freeWorld' && isL2) {
          this._doBreakBlock();
        } else if (this.state === 'playing' || (this.state === 'race' && this.raceCountdown <= 0)) {
          if (isR2 || isL2) this.triggerManualBoost();
        }
      },
      onPrevSlot: () => {
        if (this.state === 'freeWorld') {
          this._selectBlockSlot(this.freeWorld.selectedBlockIdx - 1);
        }
      },
      onNextSlot: () => {
        if (this.state === 'freeWorld') {
          this._selectBlockSlot(this.freeWorld.selectedBlockIdx + 1);
        }
      },
      onMenu: () => {
        if (this.state === 'playing' || this.state === 'race' || this.state === 'freeWorld') {
          this.openStageMenu();
        } else if (this.state === 'title') {
          this.startStage(this.selectedStageIdx);
        } else if (this.state === 'stageClear') {
          if (this.lastClearedWasRace) this.startFriendsRace((this.stageIndex + 1) % ZONES.length);
          else this.startStage((this.stageIndex + 1) % ZONES.length);
        }
      },
    });
  }

  _selectStageWithPreview(idx) {
    this.selectedStageIdx = idx;
    this.world.applyZoneImmediate(idx);
    this.audio.playStageSelectPreview(ZONES[idx].id);
    this._renderStageGrid();
  }

  get currentStage() {
    return ZONES[this.stageIndex % ZONES.length];
  }

  _resetGameState(stageIdx) {
    this.stageIndex = stageIdx % ZONES.length;
    const stage = this.currentStage;

    this.lane = 0;
    this.sonicX = 0;
    this.sonicY = 0;
    this.velY = 0;
    this.jumpsLeft = 2;
    this.rollTimer = 0;
    this.boostTimer = 0;
    this.manualBoostCooldown = 0;
    this.invulnTimer = 0;
    this.cameraShake = 0;

    this.baseStageSpeed = stage.baseSpeed;
    this.speed = stage.baseSpeed;
    this.distance = 0;
    this.rings = 0;
    this.superProgress = 0;
    this.superTimer = 0;
    this.score = 0;

    // Mission & 4-5 minute stage timer progress!
    this.stageElapsed = 0;
    this.lastMinuteMilestone = 0;
    this.missionCount = 0;
    this.missionComplete = false;
    this.halfwayShown = false;
    this.finishArchRequested = false;

    this.sonic.setSuperMode(false);
    this.sonic.root.position.set(0, 0, 0);
    this.trail.reset(new THREE.Vector3(0, 1, 0));
    this.world.applyZoneImmediate(this.stageIndex);
    this.entities.reset(stage.missionType);
    this.audio.setStage(stage.id);

    this._updateHUD();
  }

  startStage(stageIdx) {
    this.audio.unlock();
    this.audio.stopMusic();
    this.freeWorld.setActive(false);
    this.raceManager.setActive(false);
    this.world.setRunnerVisible(true);
    this.sonic.root.rotation.set(0, 0, 0);
    this.lastClearedWasRace = false;
    this._resetGameState(stageIdx);
    this.state = 'playing';

    const stage = this.currentStage;
    this.audio.playBoost();
    this.audio.startMusic();

    this.ui.titleOverlay.classList.add('hidden');
    this.ui.stageClearOverlay.classList.add('hidden');
    this.ui.buildHotbar?.classList.add('hidden');
    this.ui.hud.classList.remove('hidden');
    this.ui.touchControls.classList.remove('hidden');
    this._showToast(`${stage.icon} المرحلة ${stage.stageNum}: ${stage.missionAr}!`, '#4dff73');
  }

  startFriendsRace(stageIdx = 0) {
    this.audio.unlock();
    this.audio.stopMusic();
    this.freeWorld.setActive(false);
    this.world.setRunnerVisible(true);
    this.sonic.root.rotation.set(0, 0, 0);
    this.lastClearedWasRace = false;

    this._resetGameState(stageIdx);
    // Use boost-rich track layout for exhilarating head-to-head racing!
    this.entities.reset('boosts');
    this.raceManager.reset();
    this.raceManager.setActive(true);

    this.state = 'race';
    this.raceCountdown = 3.2;
    this.lastCountdownNum = 4;
    this.raceElapsed = 0;
    this.prevRaceRank = 3;
    this.baseStageSpeed = 54; // Super exciting Grand Prix race pace!
    this.speed = 0;

    this.ui.titleOverlay.classList.add('hidden');
    this.ui.stageClearOverlay.classList.add('hidden');
    this.ui.buildHotbar?.classList.add('hidden');
    this.ui.hud.classList.remove('hidden');
    this.ui.touchControls.classList.remove('hidden');
    this._updateHUD();
  }

  _onRaceFinished() {
    this.lastClearedWasRace = true;
    this.state = 'stageClear';
    this.audio.stopMusic();
    this.audio.playStageClearFanfare();
    this.gamepad?.rumble(260, 0.65, 0.55);
    this.entities.spawnFireworks(this.sonic.root.position);

    const standings = this.raceManager.getStandings(this.distance);
    const sonicRank = standings.findIndex((s) => s.isPlayer) + 1;
    const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
    const titles = [
      '🏆 بطل السباق! المركز الأول! 🏆',
      '🥈 سباق رائع! المركز الثاني!',
      '🥉 أحسنت! المركز الثالث!',
      '⚡ سباق ممتع! المركز الرابع!',
      '💫 حاول مجدداً يا بطل!',
    ];

    this.ui.clearTitle.textContent = titles[sonicRank - 1] || titles[0];
    this.ui.clearSubtitle.textContent = `سباق ${this.currentStage.icon} ${this.currentStage.nameAr} مع أصدقاء سونيك!`;
    this.ui.clearRings.textContent = this.rings;
    this.ui.clearScore.textContent = Math.floor(this.score);

    const rowsHtml = standings
      .map(
        (s, i) =>
          `<div class="podium-row${s.isPlayer ? ' player-row' : ''}"><span>${medals[i]} ${s.icon} ${s.nameAr}</span><span>${i === 0 ? '🏆 الفائز' : `#${i + 1}`}</span></div>`
      )
      .join('');

    this.ui.nextPreview.innerHTML = `<div class="podium-list">${rowsHtml}</div>`;
    const nextStage = ZONES[(this.stageIndex + 1) % ZONES.length];
    this.ui.nextStageBtn.textContent = `🏁 سباق جديد في ${nextStage.icon} ${nextStage.nameAr}!`;

    this.ui.touchControls.classList.add('hidden');
    this.ui.stageClearOverlay.classList.remove('hidden');
  }

  _advanceMission(type, amount = 1) {
    const stage = this.currentStage;
    if (this.missionComplete || stage.missionType !== type) return;
    this.missionCount = Math.min(stage.missionTarget, this.missionCount + amount);

    if (!this.halfwayShown && this.missionCount >= Math.ceil(stage.missionTarget * 0.5)) {
      this.halfwayShown = true;
      this._showToast('🔥 رائع! وصلت لنصف المهمة! 🔥', '#00e5ff');
    }

    if (this.missionCount >= stage.missionTarget) {
      this.missionComplete = true;
      this.audio.playSuperSonic();
      if (this.stageElapsed >= stage.minDurationSec) {
        this._triggerFinishArch();
      } else {
        this._showToast('🎯 أنهيت المهمة! واصل الجري حتى تفتح بوابة الفوز! 🏁', '#4dff73');
      }
    }
  }

  _triggerFinishArch() {
    if (this.finishArchRequested) return;
    this.finishArchRequested = true;
    this.entities.spawnGoalArchAhead();
    this._showToast('🏁 بوابة الفوز أمامك! انطلق! 🏁', '#ffd700');
  }

  _onStageCleared() {
    const stage = this.currentStage;
    this.completedStages.add(stage.id);
    this.state = 'stageClear';
    this.audio.stopMusic();
    this.audio.playStageClearFanfare();
    this.entities.spawnFireworks(this.sonic.root.position);
    this.rings += 15;
    this.score += 500;

    const nextIdx = (this.stageIndex + 1) % ZONES.length;
    const nextStage = ZONES[nextIdx];

    this.ui.clearTitle.textContent = `🎉 فزت بـ ${stage.nameAr}! 🎉`;
    this.ui.clearSubtitle.textContent = `أنجزت المهمة: ${stage.missionIcon} ${stage.missionAr}`;
    this.ui.clearRings.textContent = this.rings;
    this.ui.clearScore.textContent = Math.floor(this.score);

    const isFinalStage = this.stageIndex === ZONES.length - 1;
    this.ui.nextStageBtn.textContent = isFinalStage
      ? '🏆 العب من المرحلة 1 مجدداً!'
      : `🚀 المرحلة ${nextStage.stageNum}: ${nextStage.nameAr}!`;

    this.ui.nextPreview.innerHTML = `
      <div>${nextStage.icon} <strong>المرحلة القادمة: ${nextStage.nameAr}</strong></div>
      <div>🎯 المهمة الجديدة: ${nextStage.missionIcon} ${nextStage.missionAr}</div>
      <div>🎵 أصوات جديدة: ${nextStage.soundDescAr}</div>
    `;

    this.ui.touchControls.classList.add('hidden');
    this.ui.stageClearOverlay.classList.remove('hidden');
    this._updateHUD();
  }

  changeLane(delta) {
    const next = THREE.MathUtils.clamp(this.lane + delta, -1, 1);
    if (next !== this.lane) this.lane = next;
  }

  doJump() {
    if (this.jumpsLeft > 0) {
      this.velY = this.jumpsLeft === 2 ? 16.8 : 15.2;
      this.jumpsLeft--;
      this.rollTimer = 0;
      this.audio.playJump();
      if (this.state === 'freeWorld') {
        this.freeWorld.spawnVoxelBurst(this.freePos.clone().add(new THREE.Vector3(0, 0.4, 0)), 0x38d8ff, 8);
      } else {
        this.entities.spawnBurst(
          new THREE.Vector3(this.sonicX, this.sonicY + 0.4, 0),
          this.superTimer > 0 ? 0xffe44d : 0x38d8ff,
          8,
          6
        );
      }
    }
  }

  doRoll() {
    const curY = this.state === 'freeWorld' ? this.freePos.y : this.sonicY;
    if (curY > 0.3 && this.state !== 'freeWorld') this.velY = -26;
    this.rollTimer = 0.85;
    this.audio.playRoll();
  }

  triggerManualBoost() {
    if (this.manualBoostCooldown > 0) return;
    this.boostTimer = Math.max(this.boostTimer, 2.2);
    this.manualBoostCooldown = 3.5;
    this.cameraShake = 0.25;
    this.audio.playBoost();
    this.gamepad?.rumble(180, 0.55, 0.45);
    this.entities.spawnShockwave(this.sonic.root.position, 0x4dfcff);
    this._showToast('🚀 سرعة صاروخية!', '#00f6ff');
  }

  _activateSuperSonic() {
    this.superTimer = 10.0;
    this.superProgress = 0;
    this.sonic.setSuperMode(true);
    this.cameraShake = 0.35;
    this.audio.playSuperSonic();
    this.gamepad?.rumble(260, 0.7, 0.6);
    this.entities.spawnShockwave(this.sonic.root.position, 0xffe033);
    this.entities.spawnFireworks(this.sonic.root.position);
    this._showToast('⭐ سوبر سونيك الذهبي! ⭐', '#ffd700');
  }

  _showToast(text, accentColor = '#ffe033') {
    const el = this.ui.bannerToast;
    el.textContent = text;
    el.style.borderColor = accentColor;
    el.style.boxShadow = `0 8px 28px ${accentColor}66`;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  _formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r < 10 ? '0' : ''}${r}`;
  }

  _updateHUD() {
    const stage = this.currentStage;
    this.ui.ringsVal.textContent = this.rings;
    this.ui.scoreVal.textContent = Math.floor(this.score);
    const kmh = Math.round(this.speed * 5.2);
    this.ui.speedVal.textContent = `${kmh} كم/س`;

    if (this.state === 'race') {
      const rank = this.raceManager.getSonicRank(this.distance);
      const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
      this.ui.zoneBadge.textContent = `${medals[rank - 1]} المركز ${rank} من 5 • ${stage.icon} ${stage.nameAr}`;

      const rPct = Math.min(100, (this.distance / RACE_LENGTH) * 100);
      this.ui.missionFill.style.width = `${rPct}%`;
      this.ui.missionFill.classList.toggle('mission-done', this.finishArchRequested);
      this.ui.missionLabel.textContent = this.raceCountdown > 0
        ? `🏁 استعد للسباق... ${Math.ceil(this.raceCountdown)}`
        : `🏁 سباق الأصدقاء: ${Math.round(rPct)}% حتى خط النهاية`;
    } else {
      const remSec = Math.max(0, stage.minDurationSec - this.stageElapsed);
      this.ui.zoneBadge.textContent = `المرحلة ${stage.stageNum} • ${stage.icon} ${stage.nameAr} • ⏱️ ${this._formatTime(remSec)}`;

      const timePct = Math.min(100, (this.stageElapsed / stage.minDurationSec) * 100);
      const mPct = this.missionComplete
        ? timePct
        : Math.min(100, (this.missionCount / stage.missionTarget) * 100);
      this.ui.missionFill.style.width = `${mPct}%`;
      this.ui.missionFill.classList.toggle('mission-done', this.finishArchRequested);
      if (this.finishArchRequested) {
        this.ui.missionLabel.textContent = '🏁 اعبر بوابة الفوز أمامك!';
      } else if (this.missionComplete) {
        this.ui.missionLabel.textContent = `🏁 المهمة تمت! باقي ${this._formatTime(remSec)} للبوابة`;
      } else {
        this.ui.missionLabel.textContent = `${stage.missionIcon} ${stage.missionAr} (${this.missionCount}/${stage.missionTarget})`;
      }
    }

    // Super Sonic Bar
    if (this.superTimer > 0) {
      const pct = Math.max(0, (this.superTimer / 10.0) * 100);
      this.ui.superFill.style.width = `${pct}%`;
      this.ui.superFill.classList.add('super-active');
      this.ui.superLabel.textContent = '⭐ سوبر سونيك!';
    } else {
      const pct = Math.min(100, (this.superProgress / SUPER_RING_TARGET) * 100);
      this.ui.superFill.style.width = `${pct}%`;
      this.ui.superFill.classList.remove('super-active');
      this.ui.superLabel.textContent = `⭐ سوبر: ${this.superProgress}/${SUPER_RING_TARGET}`;
    }

    if (this.ui.boostBtn) {
      this.ui.boostBtn.classList.toggle('ready', this.manualBoostCooldown <= 0);
    }
  }

  _handleCollisions() {
    const sonicPos = this.sonic.root.position;
    const isAttacking = this.sonicY > 0.35 || this.rollTimer > 0 || this.boostTimer > 0 || this.superTimer > 0;

    // Scattered rings pickup
    for (let i = this.entities.scatteredRings.length - 1; i >= 0; i--) {
      const sr = this.entities.scatteredRings[i];
      if (sr.pickupDelay > 0) continue;
      if (sr.mesh.position.distanceTo(new THREE.Vector3(sonicPos.x, sonicPos.y + 1.0, sonicPos.z)) < 2.1) {
        this.rings++;
        this.score += 10;
        this.audio.playRing();
        this.entities.spawnBurst(sr.mesh.position, 0xffe033, 6, 5);
        this.scene.remove(sr.mesh);
        this.entities.scatteredRings.splice(i, 1);
      }
    }

    for (const it of this.entities.items) {
      const p = it.mesh.position;
      const dz = Math.abs(p.z - sonicPos.z);
      if (dz > 3.2) continue;

      if (it.type === 'diamond' && !it.collected) {
        const dx = Math.abs(p.x - sonicPos.x);
        const dy = Math.abs(p.y - (sonicPos.y + 1.05));
        const collectRad = this.superTimer > 0 ? 2.8 : 1.9;
        if (dx < collectRad && dy < collectRad && dz < collectRad + 0.5) {
          it.collected = true;
          this.score += 120;
          this.rings += 3;
          this.audio.playDiamond();
          this.gamepad?.rumble(90, 0.3, 0.15);
          this.entities.spawnBurst(p, 0x26f5ff, 14, 9);
          this._advanceMission('diamonds', 1);
        }
      } else if (it.type === 'ring' && !it.collected) {
        const dx = Math.abs(p.x - sonicPos.x);
        const dy = Math.abs(p.y - (sonicPos.y + 1.05));
        const collectRad = this.superTimer > 0 ? 2.6 : 1.65;
        if (dx < collectRad && dy < collectRad && dz < collectRad + 0.5) {
          it.collected = true;
          this.rings++;
          this.score += 15;
          this.audio.playRing();
          this.entities.spawnBurst(p, 0xffea4d, 7, 6);
          this._advanceMission('rings', 1);

          if (this.superTimer <= 0) {
            this.superProgress++;
            if (this.superProgress >= SUPER_RING_TARGET) {
              this._activateSuperSonic();
            }
          }
        }
      } else if (it.type === 'spring' && !it.triggered) {
        const dx = Math.abs(p.x - sonicPos.x);
        if (dx < 1.65 && dz < 1.8 && this.sonicY < 1.8) {
          it.triggered = true;
          this.velY = 23.5;
          this.jumpsLeft = 1;
          this.rollTimer = 0;
          this.score += 50;
          this.audio.playSpring();
          this.entities.spawnShockwave(p, 0xff3344);
          this.entities.spawnBurst(p, 0xffe033, 14, 9);
          this._advanceMission('springs', 1);
        }
      } else if (it.type === 'boost' && !it.triggered) {
        const dx = Math.abs(p.x - sonicPos.x);
        if (dx < 1.75 && dz < 3.0 && this.sonicY < 1.3) {
          it.triggered = true;
          this.boostTimer = Math.max(this.boostTimer, 2.6);
          this.score += 80;
          this.cameraShake = 0.26;
          this.audio.playBoost();
          this.entities.spawnShockwave(sonicPos, 0x00f6ff);
          this._advanceMission('boosts', 1);
          if (!this.missionComplete) {
            this._showToast('⚡ تيربو سونيك! ⚡', '#ffae00');
          }
        }
      } else if (it.type === 'goalArch' && !it.triggered) {
        if (dz < 2.4) {
          it.triggered = true;
          if (this.state === 'race') this._onRaceFinished();
          else this._onStageCleared();
          return;
        }
      } else if (it.type === 'badnik' && !it.hit) {
        const dx = Math.abs(p.x - sonicPos.x);
        const yOff = it.subtype === 'zombie' ? 1.35 : it.subtype === 'motobug' ? 0.9 : 0;
        const dy = Math.abs(p.y + yOff - (sonicPos.y + 0.95));
        if (dx < 1.55 && dz < 1.65 && dy < 1.95) {
          if (isAttacking) {
            it.hit = true;
            this.score += 150;
            this.gamepad?.rumble(130, 0.45, 0.35);
            if (it.subtype === 'zombie') {
              this.audio.playZombiePop();
              this.entities.spawnBurst(p.clone().add(new THREE.Vector3(0, 1.3, 0)), 0x52cc3d, 18, 11);
              this.entities.spawnBurst(p.clone().add(new THREE.Vector3(0, 1.3, 0)), 0x1ba8bd, 12, 9);
            } else {
              this.audio.playPop();
              this.entities.spawnBurst(p, 0xffdd33, 16, 10);
              this.entities.spawnBurst(p, 0x33e6ff, 10, 9);
            }
            this.entities.spawnRescuedCritter(p);
            this._advanceMission('badniks', 1);
            if (this.sonicY > 0.35 && this.velY < 0) {
              this.velY = 14.5;
              this.jumpsLeft = 1;
            }
          } else {
            this._onFriendlyBump(it);
          }
        }
      } else if (it.type === 'roller' && !it.hit) {
        const dx = Math.abs(p.x - sonicPos.x);
        if (dx < 1.45 && dz < 1.35 && this.sonicY < 1.55) {
          if (this.superTimer > 0 || this.boostTimer > 0) {
            it.hit = true;
            this.score += 90;
            this.audio.playPop();
            this.entities.spawnBurst(p, 0xff2e55, 18, 12);
          } else {
            this._onFriendlyBump(it);
          }
        }
      } else if (it.type === 'lowBarrier' && !it.hit) {
        const dx = Math.abs(p.x - sonicPos.x);
        if (dx < 1.45 && dz < 1.2 && this.sonicY < 1.15) {
          if (this.superTimer > 0 || this.boostTimer > 0) {
            it.hit = true;
            this.score += 60;
            this.audio.playPop();
            this.entities.spawnBurst(p, 0xff7722, 16, 11);
          } else {
            this._onFriendlyBump(it);
          }
        }
      } else if (it.type === 'rollGate' && !it.hit) {
        const dx = Math.abs(p.x - sonicPos.x);
        if (dx < 1.45 && dz < 1.2 && this.rollTimer <= 0 && this.sonicY < 3.1) {
          if (this.superTimer > 0 || this.boostTimer > 0) {
            it.hit = true;
            this.score += 60;
            this.audio.playPop();
            this.entities.spawnBurst(p, 0x33aaff, 16, 11);
          } else {
            this._onFriendlyBump(it);
          }
        }
      }
    }
  }

  _onFriendlyBump(obstacle) {
    obstacle.hit = true;
    if (this.invulnTimer > 0) return;

    this.invulnTimer = 2.0;
    this.cameraShake = 0.32;
    this.audio.playBump();
    this.gamepad?.rumble(170, 0.25, 0.65);
    this.entities.spawnBurst(this.sonic.root.position, 0xffffff, 10, 7);

    if (this.rings > 0) {
      const lost = Math.min(this.rings, 10);
      this.rings -= lost;
      this.entities.spawnScatterRings(this.sonic.root.position, lost);
    }
    this.speed = Math.max(this.baseStageSpeed * 0.72, this.speed * 0.7);
  }

  animate() {
    requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.gamepad?.poll();

    if (this.state === 'freeWorld') {
      this._updateFreeWorld(dt);
      this.composer.render();
      return;
    }

    if (this.state === 'title' || this.state === 'stageClear') {
      const t = performance.now() * 0.0008;
      this.world.update(dt, this.state === 'stageClear' ? 8 : 0, 0, false, false);
      if (this.state === 'stageClear') {
        this.entities.update(dt, 8, this.distance, this.sonic.root.position, false);
      }
      this.sonic.update(dt, {
        state: 'title',
        speed: 0,
        maxSpeed: MAX_NORMAL_SPEED,
        laneTilt: 0,
        isRolling: false,
        isJumping: false,
        isBoosting: false,
        blinkInvuln: 0,
      });
      this.trail.update(this.sonic.root.position, 0, false, 'normal');

      this.camera.position.set(Math.sin(t) * 2.0 + 1.2, 2.05 + Math.sin(t * 1.4) * 0.12, -4.5);
      this.camera.lookAt(0, 0.85, 0);
      this.composer.render();
      return;
    }

    // --- RACE COUNTDOWN PHASE (3... 2... 1... GO!) ---
    if (this.state === 'race' && this.raceCountdown > 0) {
      this.raceCountdown -= dt;
      const curNum = Math.ceil(this.raceCountdown);
      if (curNum < this.lastCountdownNum && curNum >= 1) {
        this.lastCountdownNum = curNum;
        this.audio.playCountdownBeep(false);
        this.gamepad?.rumble(80, 0.25, 0.2);
        const icons = { 3: '3️⃣ استعد...', 2: '2️⃣ تهيّأ...', 1: '1️⃣ انطلاق قريب!' };
        this._showToast(icons[curNum] || `${curNum}`, '#ffe033');
      }
      if (this.raceCountdown <= 0) {
        this.raceCountdown = 0;
        this.speed = this.baseStageSpeed;
        this.audio.playCountdownBeep(true);
        this.audio.startMusic();
        this.gamepad?.rumble(180, 0.5, 0.45);
        this._showToast('🏁 انطلق السباق! 🏁', '#4dff73');
      }

      this.world.update(dt, 0, 0, false, false);
      this.raceManager.updateCountdown(dt);
      this.sonic.update(dt, {
        state: 'title',
        speed: 0,
        maxSpeed: MAX_NORMAL_SPEED,
        laneTilt: 0,
        isRolling: false,
        isJumping: false,
        isBoosting: false,
        blinkInvuln: 0,
      });
      this.camera.position.lerp(new THREE.Vector3(0, 4.35, 8.6), Math.min(1, dt * 6));
      this.camera.lookAt(0, 1.55, -14);
      this._updateHUD();
      this.composer.render();
      return;
    }

    // --- PLAYING & RACE LOOP ---
    if (this.rollTimer > 0) this.rollTimer = Math.max(0, this.rollTimer - dt);
    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);
    if (this.manualBoostCooldown > 0) this.manualBoostCooldown = Math.max(0, this.manualBoostCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.cameraShake > 0) this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);

    if (this.superTimer > 0) {
      this.superTimer -= dt;
      if (this.superTimer <= 0) {
        this.superTimer = 0;
        this.sonic.setSuperMode(false);
      }
    }

    const isSuper = this.superTimer > 0;
    const isBoosting = this.boostTimer > 0;

    const progressiveBase = Math.min(MAX_NORMAL_SPEED, this.baseStageSpeed + this.distance * 0.012);
    const targetSpeed = isSuper ? SUPER_SPEED : isBoosting ? BOOST_SPEED : progressiveBase;
    this.speed = THREE.MathUtils.lerp(this.speed, targetSpeed, dt * (isBoosting || isSuper ? 5.5 : 2.2));

    const moveZ = this.speed * dt;
    this.distance += moveZ;
    this.stageElapsed += dt;
    this.score += moveZ * (isSuper ? 2.5 : isBoosting ? 1.8 : 1.0);

    if (this.state === 'race') {
      this.raceElapsed += dt;
      this.raceManager.update(dt, this.distance, this.raceElapsed);

      const rank = this.raceManager.getSonicRank(this.distance);
      if (rank === 1 && this.prevRaceRank > 1) {
        this._showToast('🥇 رائع! أصبحت في المركز الأول! 🔥', '#ffd700');
      }
      this.prevRaceRank = rank;

      if (!this.finishArchRequested && this.distance >= RACE_LENGTH - 190) {
        this._triggerFinishArch();
      }
    } else {
      // Fun celebratory mini-milestone every 60 seconds during a 4-5 minute stage!
      const mins = Math.floor(this.stageElapsed / 60);
      if (mins > this.lastMinuteMilestone && !this.finishArchRequested) {
        this.lastMinuteMilestone = mins;
        this.rings += 15;
        this.score += 300;
        this.entities.spawnFireworks(this.sonic.root.position);
        this.audio.playBoost();
        this._showToast(`🎉 بطل! أكملت ${mins} دقيقة! +15 حلقة مكافأة! 🎉`, '#ffd700');
      }

      // Spawn the finish arch once BOTH the mission is complete AND 4-5 minute stage timer is reached!
      if (this.missionComplete && !this.finishArchRequested && this.stageElapsed >= this.currentStage.minDurationSec) {
        this._triggerFinishArch();
      }
    }

    const targetX = this.lane * LANE_WIDTH;
    const prevX = this.sonicX;
    this.sonicX = THREE.MathUtils.lerp(this.sonicX, targetX, Math.min(1, dt * 15));
    const laneTilt = THREE.MathUtils.clamp((this.sonicX - prevX) / Math.max(dt, 0.001) / 14, -1.2, 1.2);

    const gravity = 46;
    this.velY -= gravity * dt;
    this.sonicY += this.velY * dt;
    if (this.sonicY <= 0) {
      this.sonicY = 0;
      this.velY = 0;
      this.jumpsLeft = 2;
    }

    this.sonic.root.position.set(this.sonicX, this.sonicY, 0);

    this.sonic.update(dt, {
      state: 'playing',
      speed: this.speed,
      maxSpeed: MAX_NORMAL_SPEED,
      laneTilt,
      isRolling: this.rollTimer > 0,
      isJumping: this.sonicY > 0.25,
      isBoosting,
      blinkInvuln: this.invulnTimer,
    });

    const trailMode = isSuper ? 'super' : isBoosting ? 'boost' : 'normal';
    this.trail.update(this.sonic.root.position, moveZ, this.speed > 38 || isBoosting || isSuper, trailMode);

    const difficulty = Math.min(1, this.stageElapsed / this.currentStage.minDurationSec);
    this.world.update(dt, this.speed, this.sonicX, isSuper, isBoosting);
    this.entities.update(dt, this.speed, this.distance, this.sonic.root.position, isSuper, difficulty);

    this._handleCollisions();

    const targetFov = isSuper ? 82 : isBoosting ? 78 : 62 + ((this.speed - this.baseStageSpeed) / Math.max(1, MAX_NORMAL_SPEED - this.baseStageSpeed)) * 11;
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, dt * 5);
    this.camera.updateProjectionMatrix();

    const shakeX = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake * 1.4 : 0;
    const shakeY = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake * 1.1 : 0;
    const desiredCamX = this.sonicX * 0.62 + shakeX;
    const desiredCamY = 4.35 + this.sonicY * 0.42 + shakeY;
    const desiredCamZ = (isBoosting || isSuper) ? 9.6 : 8.4;

    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, desiredCamX, Math.min(1, dt * 10));
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, desiredCamY, Math.min(1, dt * 8));
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, desiredCamZ, Math.min(1, dt * 6));
    this.camera.lookAt(this.sonicX * 0.45, 1.55 + this.sonicY * 0.35, -14);

    this.bloomPass.strength = THREE.MathUtils.lerp(
      this.bloomPass.strength,
      isSuper ? 0.30 : isBoosting ? 0.25 : 0.18,
      dt * 5
    );
    this.ui.speedOverlay.style.opacity = isSuper || isBoosting ? '0.65' : Math.max(0, (this.speed - 56) / 40).toFixed(2);

    this._updateHUD();
    this.composer.render();
  }

  _updateFreeWorld(dt) {
    if (this.rollTimer > 0) this.rollTimer = Math.max(0, this.rollTimer - dt);

    // Camera orbit via PS5 Right Stick or Q / E keys
    let camTurn = this.gamepad ? -this.gamepad.camX : 0;
    if (this.keys.has('KeyQ')) camTurn += 1;
    if (this.keys.has('KeyE')) camTurn -= 1;
    this.freeCamYaw += camTurn * dt * 2.2;

    // 360° analog movement from PS5 Left Stick / D-Pad OR WASD / Arrows!
    let inX = this.gamepad ? this.gamepad.moveX : 0;
    let inY = this.gamepad ? this.gamepad.moveY : 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) inX = -1;
    else if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) inX = 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) inY = -1;
    else if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) inY = 1;

    const mag = Math.min(1, Math.hypot(inX, inY));
    const sprintHeld = Boolean(this.gamepad?.sprintHeld) || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const maxWalkSpeed = sprintHeld ? 36 : 21;

    if (mag > 0.08) {
      const nx = inX / mag;
      const ny = inY / mag;
      // Rotate input relative to camera yaw so Up always moves away from camera!
      const cos = Math.cos(this.freeCamYaw);
      const sin = Math.sin(this.freeCamYaw);
      const worldDirX = nx * cos + ny * sin;
      const worldDirZ = -nx * sin + ny * cos;

      const targetSpd = mag * maxWalkSpeed + (this.rollTimer > 0 ? 12 : 0);
      this.freeSpeed = THREE.MathUtils.lerp(this.freeSpeed, targetSpd, Math.min(1, dt * 10));

      this.freePos.x += worldDirX * this.freeSpeed * dt;
      this.freePos.z += worldDirZ * this.freeSpeed * dt;

      // Keep Sonic safely inside the lush Minecraft island!
      const lim = this.freeWorld.worldRadius;
      this.freePos.x = THREE.MathUtils.clamp(this.freePos.x, -lim, lim);
      this.freePos.z = THREE.MathUtils.clamp(this.freePos.z, -lim, lim);

      // Smoothly face movement direction (-Z is Sonic's front!)
      const desiredYaw = Math.atan2(-worldDirX, -worldDirZ);
      let diff = desiredYaw - this.freeYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.freeYaw += diff * Math.min(1, dt * 14);
    } else {
      this.freeSpeed = THREE.MathUtils.lerp(this.freeSpeed, 0, Math.min(1, dt * 12));
    }

    // Gravity & Voxel Block / House / Stair platform landing!
    const groundY = this.freeWorld.getGroundHeightAt(this.freePos.x, this.freePos.z, this.freePos.y);
    this.velY -= 44 * dt;
    this.freePos.y += this.velY * dt;
    if (this.freePos.y <= groundY) {
      this.freePos.y = groundY;
      this.velY = 0;
      this.jumpsLeft = 2;
    }

    this.sonic.root.position.copy(this.freePos);
    this.sonic.root.rotation.y = this.freeYaw;
    this.freeWorld.updateBuildCursor(this.freePos, this.freeYaw);

    const isMoving = this.freeSpeed > 1.2;
    const isJumping = this.freePos.y > groundY + 0.25;
    this.sonic.update(dt, {
      state: isMoving || isJumping || this.rollTimer > 0 ? 'playing' : 'title',
      speed: this.freeSpeed * 1.85,
      maxSpeed: 55,
      laneTilt: 0,
      isRolling: this.rollTimer > 0,
      isJumping,
      isBoosting: sprintHeld && isMoving,
      blinkInvuln: 0,
    });
    this.trail.update(this.freePos, 0, false, 'normal');

    // Update Minecraft village, friends, springs, diamonds & wandering zombies!
    const isAttacking = isJumping || this.rollTimer > 0 || sprintHeld;
    this.freeWorld.update(dt, this.freePos, this.velY, isAttacking, {
      onSpring: () => {
        this.velY = 23.5;
        this.jumpsLeft = 1;
        this.audio.playSpring();
        this.gamepad?.rumble(120, 0.35, 0.25);
      },
      onCollect: (type) => {
        if (type === 'diamond') {
          this.freeDiamonds++;
          this.score += 150;
          this.audio.playDiamond();
          this.gamepad?.rumble(90, 0.3, 0.15);
        } else {
          this.rings++;
          this.score += 15;
          this.audio.playRing();
        }
      },
      onMeetFriend: (friend) => {
        this.friendsFound++;
        this.score += 250;
        this.audio.playSuperSonic();
        this.gamepad?.rumble(160, 0.4, 0.35);
        this._showToast(friend.greetingAr, '#ff75b5');
      },
      onSmashZombie: () => {
        this.score += 150;
        this.velY = Math.max(this.velY, 13.5);
        this.audio.playZombiePop();
        this.gamepad?.rumble(130, 0.45, 0.35);
      },
    });

    // Smooth third-person orbit chase camera behind Sonic!
    const camDist = sprintHeld && isMoving ? 10.6 : 9.2;
    const camHeight = 4.6;
    const desiredCamPos = new THREE.Vector3(
      this.freePos.x + Math.sin(this.freeCamYaw) * camDist,
      this.freePos.y + camHeight,
      this.freePos.z + Math.cos(this.freeCamYaw) * camDist
    );
    this.camera.position.lerp(desiredCamPos, Math.min(1, dt * 8));
    this.camera.lookAt(this.freePos.x, this.freePos.y + 1.6, this.freePos.z);

    const targetFov = sprintHeld && isMoving ? 72 : 62;
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, dt * 5);
    this.camera.updateProjectionMatrix();
    this.ui.speedOverlay.style.opacity = sprintHeld && isMoving ? '0.45' : '0';

    this._updateFreeWorldHUD();
  }
}

new SonicGame();
