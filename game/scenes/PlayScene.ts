
import { Phaser } from '../../types';
import { ASSETS } from '../constants/assets';
import { DesignSystem } from '../utils/DesignSystem';

// Import des modules métiers
import PlayerModule from '../modules/PlayerModule';
import DroneModule from '../modules/DroneModule';
import MechanismModule from '../modules/MechanismModule';
import HealthModule from '../modules/HealthModule';
import SaveModule from '../modules/SaveModule';
import DefenseModule from '../modules/DefenseModule';

export default class PlayScene extends Phaser.Scene {
  // --- MODULES ---
  private playerModule!: PlayerModule;
  private droneModule!: DroneModule;
  private mechanismModule!: MechanismModule;
  private healthModule!: HealthModule;
  private saveModule!: SaveModule;
  private defenseModule!: DefenseModule;

  // --- ÉLÉMENTS SCÈNE ---
  private platforms: any; 
  private platformRects: any[] = []; 
  private floorY: number = 0;
  
  // --- BACKGROUNDS & PARALLAXE ---
  private bgLayerFar: any; 
  private bgLayerMid: any; 
  private dustParticles: any; 

  // --- CAMERAS ---
  public uiCamera: any; 
  private uiContainer: any; 

  // --- ETAT JEU ---
  public isGameOver: boolean = false;
  private isVictory: boolean = false;
  private currentLevel: number = 1;
  private empCooldownState: number = 0;
  
  // Score Tracking
  private currentScore: number = 0;
  private hasDiedInThisLevel: boolean = false;

  // --- UI / DEBUG ---
  private fpsText: any;
  private hudText: any; 
  private gamepadIndicator: any;
  private escKey: any;
  private padStartLocked: boolean = false;
  
  // --- MANUEL VIGNETTE ---
  private vignetteOverlay: any;
  
  // --- NAVIGATION MENU FIN ---
  private endScreenContainer: any;
  private endScreenButtons: any[] = [];
  private endScreenSelectionIndex: number = 0;
  private cursors: any;
  private enterKey: any;
  
  // --- AUDIO GLOBAL ---
  private soundPause: any;
  private soundGameOver: any;
  private soundDeath: any;
  private soundAmbiance: any;

  private difficultySettings: any = { droneCount: 1, droneSpeed: 100, detectionRange: 1.0, ambushMode: false, buttonCount: 3, vortexDuration: 8000 };
  private baseDifficultyData: any = {};
  private currentGroundKey: string = 'ground_default';

  constructor() {
    super({ key: 'PlayScene' });
  }

  init(data: any) {
    if (data && data.hasDied) {
        this.currentScore = 0;
        this.registry.set('score', 0);
        this.currentLevel = data.level || 1; 
    } else {
        this.currentScore = this.registry.get('score') || 0;
        this.currentLevel = (data && data.level) ? data.level : 1;
    }

    this.empCooldownState = (data && data.empCooldown !== undefined) ? data.empCooldown : 0;
    this.hasDiedInThisLevel = (data && data.hasDied) ? true : false;

    if (data) {
        const { level, empCooldown, hasDied, ...rest } = data;
        if (rest.droneCount !== undefined) this.baseDifficultyData = rest;
    }
    if (Object.keys(this.baseDifficultyData).length === 0) this.baseDifficultyData = { ...this.difficultySettings };
    this.difficultySettings = { ...this.baseDifficultyData };

    if (this.currentLevel > 1) {
        const baseDrones = this.difficultySettings.droneCount || 1;
        const baseSpeed = this.difficultySettings.droneSpeed || 100;
        const extraDrones = Math.floor((this.currentLevel - 1) / 2);
        this.difficultySettings.droneCount = Math.min(5, baseDrones + extraDrones); 
        const speedMultiplier = 1 + (this.currentLevel * 0.05);
        this.difficultySettings.droneSpeed = Math.min(350, baseSpeed * speedMultiplier);
    }
    
    this.saveModule = new SaveModule();
    this.currentGroundKey = `ground_lvl_${this.currentLevel}`;
  }

  preload() {
    this.load.image('bg_enemy_huge', ASSETS.ENVIRONMENT.BG_ENEMY_HUGE);
    
    if (!this.textures.exists(this.currentGroundKey)) {
        const w = 200, h = 32;
        const g = this.make.graphics({ x: 0, y: 0, add: false });
        g.fillStyle(0x111111); g.fillRect(0, 0, w, h);
        if (this.currentLevel === 1) {
            g.fillStyle(0x333333); g.fillRect(0, 0, w, h);
            g.fillStyle(0xeab308, 0.6);
            for(let i = -20; i < w; i += 40) {
                g.beginPath(); g.moveTo(i, h); g.lineTo(i + 15, h); g.lineTo(i + 35, 0); g.lineTo(i + 20, 0); g.closePath(); g.fillPath();
            }
            g.lineStyle(3, 0x666666); g.strokeRect(0, 0, w, h);
            g.fillStyle(0x999999); g.fillCircle(8, 8, 3); g.fillCircle(w-8, 8, 3);
        } else if (this.currentLevel === 2) {
            g.fillStyle(0x1e293b); g.fillRect(0, 0, w, h);
            g.lineStyle(1, 0x334155, 0.5); for(let i=0; i<w; i+=20) { g.moveTo(i, 0); g.lineTo(i, h); } g.strokePath();
            g.lineStyle(2, 0x06b6d4, 1); g.strokeRect(0, 0, w, h);
        } else {
            g.fillStyle(0x0f0518); g.fillRect(0, 0, w, h);
            g.lineStyle(2, 0x9333ea, 0.8); g.strokeRect(0, 0, w, h);
        }
        g.generateTexture(this.currentGroundKey, w, h); g.destroy();
    }

    this.load.image('player', ASSETS.GAMEPLAY.PLAYER);
    this.load.image('drone', ASSETS.GAMEPLAY.DRONE); 
    ['health_100', 'health_80', 'health_60', 'health_40', 'health_20', 'health_0'].forEach(k => {
        // @ts-ignore
        this.load.image(k, ASSETS.UI[k.toUpperCase()]);
    });
    this.load.audio('jump', ASSETS.AUDIO.JUMP);
    this.load.audio('laser', ASSETS.AUDIO.LASER);
    this.load.audio('alert', ASSETS.AUDIO.ALERT);
    this.load.audio('death', ASSETS.AUDIO.DEATH);
    this.load.audio('click', ASSETS.AUDIO.CLICK);
    this.load.audio('pause', ASSETS.AUDIO.PAUSE);
    this.load.audio('gameover', ASSETS.AUDIO.GAME_OVER);
    this.load.audio('vortex_suck', ASSETS.AUDIO.VORTEX_SUCK); 
    this.load.audio('warp_sound', ASSETS.AUDIO.WARP); 
    this.load.audio('emp_blast', ASSETS.AUDIO.EMP_BLAST); 
    this.load.audio('emp_ready', ASSETS.AUDIO.EMP_READY);
    this.load.audio('short_circuit', ASSETS.AUDIO.SHORT_CIRCUIT);
    this.load.audio('drone_patrol', ASSETS.AUDIO.DRONE_PATROL);
    this.load.audio('drone_detect', ASSETS.AUDIO.DRONE_DETECT);
    this.load.audio('drone_attack', ASSETS.AUDIO.DRONE_ATTACK);
    this.load.audio('music_vortex', ASSETS.AUDIO.MUSIC_VORTEX);
    this.load.audio('button_ok', ASSETS.AUDIO.BUTTON_OK);
    this.load.audio('vortex_open', ASSETS.AUDIO.VORTEX_OPEN);
    this.load.audio('gamepad_connect', ASSETS.AUDIO.GAMEPAD_CONNECT);

    const graphics = this.make.graphics({ x: 0, y: 0, add: false });
    graphics.clear(); graphics.fillStyle(0xffffff); graphics.fillRect(0, 0, 32, 10);
    if (!this.textures.exists('mechanism_btn')) graphics.generateTexture('mechanism_btn', 32, 10);
    
    graphics.clear(); graphics.fillStyle(0xffffff); graphics.fillCircle(32, 32, 30);
    graphics.lineStyle(4, 0x000000); graphics.strokeCircle(32, 32, 30);
    if (!this.textures.exists('vortex_tex')) graphics.generateTexture('vortex_tex', 64, 64);
    
    graphics.clear(); graphics.fillStyle(0xffffff); graphics.fillRect(0, 0, 4, 4);
    if (!this.textures.exists('particle')) graphics.generateTexture('particle', 4, 4);
    
    if (!this.textures.exists('soft_glow')) {
        const size = 256; 
        const glowCanvas = this.textures.createCanvas('soft_glow', size, size);
        if(glowCanvas) {
            const ctx = glowCanvas.context;
            const center = size / 2;
            const grd = ctx.createRadialGradient(center, center, 0, center, center, center);
            grd.addColorStop(0, 'rgba(255, 255, 255, 1)');
            grd.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = grd; ctx.fillRect(0, 0, size, size);
            glowCanvas.refresh();
        }
    }

    const { width, height } = this.scale;
    if (!this.textures.exists('vignette_overlay')) {
        const vignCanvas = this.textures.createCanvas('vignette_overlay', width, height);
        if(vignCanvas) {
            const ctxV = vignCanvas.context;
            const grdV = ctxV.createRadialGradient(width/2, height/2, height * 0.5, width/2, height/2, height * 1.0);
            grdV.addColorStop(0, 'rgba(0,0,0,0)'); grdV.addColorStop(1, 'rgba(0,0,0,0.9)');
            ctxV.fillStyle = grdV; ctxV.fillRect(0, 0, width, height);
            vignCanvas.refresh();
        }
    }
  }

  public playSoundSafe(key: string, config?: any) {
    if (this.cache.audio.exists(key)) { try { return this.sound.play(key, config); } catch (e) { } }
    return null;
  }

  private addSoundSafe(key: string, config?: any) {
      if (this.cache.audio.exists(key)) return this.sound.add(key, config);
      return { play: () => {}, stop: () => {}, destroy: () => {}, setVolume: () => {}, volume: 0, isPlaying: false, loop: false };
  }

  create() {
    const { width, height } = this.scale;
    this.lights.enable(); this.lights.setAmbientColor(0x333333); 
    this.input.setDefaultCursor('none');
    this.floorY = height - 32;
    this.isGameOver = false; this.isVictory = false;

    this.cameras.main.setBounds(0, 0, width, height);
    this.uiCamera = this.cameras.add(0, 0, width, height).setName('UICam');
    this.uiContainer = this.add.container(0, 0).setDepth(9999); 

    this.createBackgrounds(width, height);

    this.vignetteOverlay = this.add.image(width/2, height/2, 'vignette_overlay').setScrollFactor(0).setDepth(99);

    this.soundAmbiance = this.addSoundSafe('drone_patrol', { volume: 0.3, loop: true });
    if (this.soundAmbiance.play) this.soundAmbiance.play();
    this.soundPause = this.addSoundSafe('pause', { volume: 0.5 });
    this.soundGameOver = this.addSoundSafe('gameover', { volume: 0.6 });
    this.soundDeath = this.addSoundSafe('death', { volume: 0.5 });

    this.createPlatforms(width, height);

    this.playerModule = new PlayerModule(this, this.floorY);
    this.playerModule.create();
    
    this.healthModule = new HealthModule(this, 100);
    this.healthModule.create(this.uiContainer); 
    
    this.droneModule = new DroneModule(this, this.difficultySettings);
    this.droneModule.create(this.platformRects);
    
    this.mechanismModule = new MechanismModule(this, this.difficultySettings.buttonCount, this.difficultySettings.vortexDuration, () => this.handleVictory());
    this.mechanismModule.create(this.platforms, this.uiContainer);
    
    this.defenseModule = new DefenseModule(this, this.empCooldownState);
    this.defenseModule.create(this.playerModule.sprite, this.uiContainer); 

    this.createUI(width, height);

    this.physics.add.collider(this.playerModule.sprite, this.platforms);
    this.physics.add.overlap(this.playerModule.sprite, this.mechanismModule.buttonsGroup, (p, b) => this.mechanismModule.handleButtonActivation(b), undefined, this);
    this.physics.add.overlap(this.playerModule.sprite, this.mechanismModule.vortex, () => {
         if (this.mechanismModule.isVortexOpen()) { this.mechanismModule.stopTimer(); this.handleVictory(); }
    }, undefined, this);

    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.cursors = this.input.keyboard.createCursorKeys();
    this.enterKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);

    // Gamepad Connection Event
    this.input.gamepad.once('down', () => {
        this.playSoundSafe('gamepad_connect', { volume: 0.5 });
    });

    this.cameras.main.ignore(this.uiContainer);
    this.cameras.main.ignore(this.vignetteOverlay);
    this.children.list.forEach((child: any) => { if (child !== this.uiContainer && child !== this.vignetteOverlay) this.uiCamera.ignore(child); });
  }

  private createBackgrounds(width: number, height: number) {
      this.add.rectangle(0, 0, width, height, 0x050505).setScrollFactor(0).setDepth(-10);
      
      // Ajustement : "Big Enemy" plus petit et plus sombre pour plus de profondeur
      this.bgLayerFar = this.add.image(width / 2, height / 2, 'bg_enemy_huge')
          .setScrollFactor(0.02)
          .setScale(0.5) // Plus petit (était ~0.8)
          .setAlpha(0.12) // Plus sombre (était ~0.4)
          .setDepth(-5)
          .setTint(0x222222); // Teinte beaucoup plus sombre

      this.tweens.add({ 
          targets: this.bgLayerFar, 
          scale: 0.52, 
          alpha: 0.15, 
          duration: 6000, 
          yoyo: true, 
          repeat: -1, 
          ease: 'Sine.easeInOut' 
      });

      this.dustParticles = this.add.particles(0, 0, 'particle', {
          x: { min: 0, max: width }, y: { min: 0, max: height }, quantity: 1, frequency: 100, lifespan: 10000, scale: { min: 0.5, max: 1.5 }, alpha: { min: 0.1, max: 0.3 }, tint: (this.currentLevel === 2) ? 0x00ffff : 0xffaa00, speedX: { min: -10, max: 10 }, speedY: { min: -10, max: 10 }, blendMode: 'ADD'
      });
      this.dustParticles.setScrollFactor(0.2).setDepth(-5);

      const gridG = this.make.graphics({ x: 0, y: 0, add: false });
      gridG.lineStyle(2, 0x222222);
      for(let i=0; i<width*2; i+=100) { gridG.moveTo(i, 0); gridG.lineTo(i, height); }
      for(let j=0; j<height; j+=100) { gridG.moveTo(0, j); gridG.lineTo(width*2, j); }
      gridG.generateTexture('bg_grid', width, height);
      this.bgLayerMid = this.add.tileSprite(width/2, height/2, width, height, 'bg_grid').setScrollFactor(0.5).setAlpha(0.3).setDepth(-2).setPipeline('Light2D');
  }

  private createUI(width: number, height: number) {
    this.fpsText = this.add.text(width - 20, 20, 'FPS: --', DesignSystem.TEXT_STYLES.FPS).setScrollFactor(0).setOrigin(1, 0);
    this.hudText = this.add.text(width / 2, 30, '', DesignSystem.TEXT_STYLES.HUD).setOrigin(0.5);
    
    this.gamepadIndicator = this.add.container(width - 40, height - 30).setScrollFactor(0).setAlpha(0.3);
    const indBg = this.add.graphics();
    indBg.fillStyle(DesignSystem.COLORS.HEX.BLACK, 0.5); indBg.fillRoundedRect(-20, -15, 40, 30, 5);
    indBg.lineStyle(2, DesignSystem.COLORS.HEX.WHITE, 1); indBg.strokeRoundedRect(-20, -15, 40, 30, 5);
    const indIcon = this.add.text(0, 0, '🎮', { fontSize: '20px' }).setOrigin(0.5);
    this.gamepadIndicator.add([indBg, indIcon]);

    this.endScreenContainer = this.add.container(width / 2, height / 2).setScrollFactor(0).setAlpha(0).setVisible(false);
    this.uiContainer.add([this.fpsText, this.hudText, this.gamepadIndicator, this.endScreenContainer]);
    this.updateHUD(); 
  }

  private createPlatforms(width: number, height: number) {
    this.platforms = this.physics.add.group({ immovable: true, allowGravity: false });
    const createPlatform = (x: number, y: number, scaleX: number, isFloor: boolean = false) => {
        const p = this.platforms.create(x, y, this.currentGroundKey).setScale(scaleX, 1).setPipeline('Light2D');
        p.body.updateFromGameObject(); p.setData('isFloor', isFloor);
        if (!isFloor) {
            p.setData('floatSpeed', Phaser.Math.FloatBetween(1.0, 2.0));
            p.setData('floatAmp', Phaser.Math.Between(10, 20));
            p.setData('floatOffset', Phaser.Math.FloatBetween(0, Math.PI * 2));
        }
        this.platformRects.push(new Phaser.Geom.Rectangle(x - (200*scaleX)/2, y - 16, 200*scaleX, 32));
    };
    createPlatform(width / 2, this.floorY, width / 200 * 1.2, true);
    createPlatform(width * 0.25, height * 0.75, 2); 
    createPlatform(width * 0.75, height * 0.55, 2);
    createPlatform(width * 0.5, height * 0.35, 1.5);
    this.uiCamera.ignore(this.platforms);
  }

  private updateHUD() {
      if (this.hudText) {
          const highScore = this.saveModule.getHighScore();
          this.hudText.setText(`LEVEL ${this.currentLevel}   •   SCORE ${this.currentScore}   •   BEST ${highScore}`);
      }
  }

  private updateGamepadIndicator(active: boolean) {
      if (this.gamepadIndicator) {
          this.gamepadIndicator.setAlpha(active ? 1 : 0.3);
          const icon = this.gamepadIndicator.getAt(1);
          icon.setColor(active ? DesignSystem.COLORS.PRIMARY : DesignSystem.COLORS.WHITE);
      }
  }

  update(time: number, delta: number) {
    if (this.fpsText) this.fpsText.setText('FPS: ' + Math.round(this.game.loop.actualFps));
    if (this.platforms) {
        let index = 0;
        const timeSec = time / 1000;
        this.platforms.children.iterate((plat: any) => {
            if (!plat.active) return;
            if (!plat.getData('isFloor')) {
                const speed = plat.getData('floatSpeed'), amp = plat.getData('floatAmp'), offset = plat.getData('floatOffset');
                plat.setVelocityY(Math.cos(timeSec * speed + offset) * amp);
            }
            if (this.platformRects[index]) {
                const r = this.platformRects[index];
                r.setPosition(plat.x - (plat.displayWidth / 2), plat.y - (plat.displayHeight / 2));
            }
            index++;
        });
    }
    if (this.bgLayerMid) this.bgLayerMid.tilePositionX = this.cameras.main.scrollX * 0.5;

    if (this.vignetteOverlay && this.healthModule) {
        const hp = this.healthModule.getCurrentHealth();
        if (hp <= 40) {
            const pulse = 0.5 + Math.sin(time * 0.01) * 0.2;
            this.vignetteOverlay.setTint(0xff0000).setAlpha(pulse);
        } else { this.vignetteOverlay.clearTint().setAlpha(1); }
    }

    if (this.isGameOver && this.endScreenContainer && this.endScreenContainer.visible) {
        if (Phaser.Input.Keyboard.JustDown(this.cursors.up)) this.changeEndScreenSelection(-1);
        else if (Phaser.Input.Keyboard.JustDown(this.cursors.down)) this.changeEndScreenSelection(1);
        else if (Phaser.Input.Keyboard.JustDown(this.enterKey)) this.triggerEndScreenAction();
        return; 
    }

    let pausePressed = Phaser.Input.Keyboard.JustDown(this.escKey);
    let anyPadInput = false;

    if (this.input.gamepad && this.input.gamepad.total > 0) {
        const pads = this.input.gamepad.getAll();
        for (const pad of pads) {
            if (pad && pad.isConnected) {
                if (pad.buttons.some((b:any) => b.pressed) || pad.axes.some((a:any) => Math.abs(a.getValue()) > 0.1)) anyPadInput = true;
                const isStart = pad.buttons[9] ? pad.buttons[9].pressed : false; 
                const isOptions = pad.buttons[8] ? pad.buttons[8].pressed : false; 
                if ((isStart || isOptions) && !this.padStartLocked) {
                    pausePressed = true; this.padStartLocked = true; this.time.delayedCall(500, () => this.padStartLocked = false); break; 
                }
            }
        }
    }
    if (anyPadInput) { this.updateGamepadIndicator(true); this.time.delayedCall(100, () => this.updateGamepadIndicator(false)); }

    if (pausePressed && !this.isGameOver && !this.isVictory) {
      this.playSoundSafe('pause', { volume: 0.5 }); this.input.setDefaultCursor('default'); 
      this.scene.pause(); this.scene.launch('PauseScene');
    }

    if (!this.isGameOver && !this.isVictory) {
        this.playerModule.update(delta, this.isGameOver);
        this.mechanismModule.update(delta); 
        this.droneModule.update(time, delta, this.playerModule.sprite, (dmg) => this.handleDamage(dmg), this.isGameOver);
        this.defenseModule.update(this.playerModule.sprite, this.droneModule, this.mechanismModule);
    }
  }

  private handleDamage(amount: number): boolean {
      if (this.isGameOver) return true;
      const isDead = this.healthModule.takeDamage(amount, this.playerModule.sprite);
      this.cameras.main.shake(100, 0.01);
      if (isDead) { this.handleGameOver(); return true; }
      return false;
  }

  private handleGameOver() {
      this.isGameOver = true; this.input.setDefaultCursor('default');
      this.droneModule.stopAllSounds(); this.mechanismModule.stopTimer(); 
      if (this.soundAmbiance && this.soundAmbiance.stop) this.soundAmbiance.stop(); 
      this.playSoundSafe('death', { volume: 0.5 });
      this.physics.pause(); this.playerModule.stopParticles(); this.playerModule.sprite.setVisible(false); this.playerModule.toggleLight(false);
      this.healthModule.triggerDeathEffect(this.playerModule.sprite.x, this.playerModule.sprite.y);
      
      this.saveModule.checkAndSaveHighScore(this.currentScore); 
      this.showEndScreen();
  }

  private handleVictory() {
      if (this.isVictory || this.isGameOver) return;
      this.isVictory = true; this.input.setDefaultCursor('default');
      if (this.soundAmbiance && this.soundAmbiance.stop) this.soundAmbiance.stop(); 
      this.droneModule.stopAllSounds(); this.playSoundSafe('music_vortex', { volume: 0.8 });
      this.physics.pause();
      
      let levelGain = 0; const { width, height } = this.scale;
      if (!this.hasDiedInThisLevel) levelGain += 25;
      if (this.mechanismModule.getVortexClosureCount() === 0) levelGain += 25;
      
      this.currentScore += levelGain;
      this.registry.set('score', this.currentScore);
      this.saveModule.checkAndSaveHighScore(this.currentScore); 
      this.updateHUD(); 

      if (levelGain > 0) {
        const scoreGainText = this.add.text(width / 2, height / 2, `+${levelGain}`, DesignSystem.TEXT_STYLES.VICTORY_SCORE).setOrigin(0.5).setScale(0);
        this.uiContainer.add(scoreGainText);
        this.tweens.add({ targets: scoreGainText, scale: 1, alpha: { from: 1, to: 0 }, y: { from: height / 2, to: height / 2 - 100 }, duration: 2000, ease: 'Back.out' });
      }

      this.playerModule.triggerDisintegration(this.mechanismModule.vortex.x, this.mechanismModule.vortex.y, () => {
              this.mechanismModule.triggerVortexCloseEffects();
              this.tweens.add({ targets: this.mechanismModule.vortex, scale: 0, duration: 300, ease: 'Back.in' });
      });

      let currentEmpState = this.defenseModule.getCooldownStatus();
      if (currentEmpState > 0) currentEmpState--;
      
      this.time.delayedCall(3000, () => {
          this.cameras.main.fadeOut(1000, 0, 0, 0);
          this.cameras.main.once('camerafadeoutcomplete', () => {
              this.scene.start('WarpScene', { ...this.baseDifficultyData, level: this.currentLevel + 1, empCooldown: currentEmpState });
          });
      });
  }

  private showEndScreen() {
    const { width, height } = this.scale;
    this.endScreenButtons = []; this.endScreenSelectionIndex = 0;
    this.endScreenContainer.removeAll(true).setVisible(true);

    this.time.delayedCall(1000, () => {
        this.playSoundSafe('gameover', { volume: 0.6 });
        const bg = this.add.rectangle(0, 0, width, height, DesignSystem.COLORS.HEX.BLACK, 0.85);
        this.endScreenContainer.add(bg);
        
        const title = this.add.text(0, -120, 'MISSION FAILED', DesignSystem.getTitleStyle(DesignSystem.COLORS.DANGER)).setOrigin(0.5);
        this.endScreenContainer.add(title);
        
        const levelStats = this.add.text(0, -60, `LEVEL REACHED: ${this.currentLevel}`, { ...DesignSystem.TEXT_STYLES.END_SCREEN_STATS, color: DesignSystem.COLORS.GRAY, fontSize: '28px' }).setOrigin(0.5);
        const scoreStats = this.add.text(0, -20, `FINAL SCORE: ${this.currentScore}`, DesignSystem.TEXT_STYLES.END_SCREEN_STATS).setOrigin(0.5);
        const bestStats = this.add.text(0, 30, `BEST SCORE: ${this.saveModule.getHighScore()}`, { ...DesignSystem.TEXT_STYLES.END_SCREEN_STATS, color: DesignSystem.COLORS.PRIMARY, fontSize: '24px' }).setOrigin(0.5);
        this.endScreenContainer.add([levelStats, scoreStats, bestStats]);

        const btnReplay = this.createMenuButton(0, 110, 'RETRY', () => {
            this.sound.stopAll();
            this.scene.restart({ ...this.baseDifficultyData, level: 1, empCooldown: 0, hasDied: true });
        });
        this.endScreenContainer.add(btnReplay); this.endScreenButtons.push(btnReplay);

        const btnMenu = this.createMenuButton(0, 180, 'MAIN MENU', () => {
            this.cameras.main.fadeOut(300, 0, 0, 0);
            this.cameras.main.once('camerafadeoutcomplete', () => { 
                this.sound.stopAll(); 
                this.registry.set('score', 0); 
                this.game.events.emit('QUIT_TO_MENU'); 
            });
        });
        this.endScreenContainer.add(btnMenu); this.endScreenButtons.push(btnMenu);

        this.endScreenContainer.setAlpha(0);
        this.tweens.add({ targets: this.endScreenContainer, alpha: 1, duration: 500 });
        this.highlightEndScreenButton(0);
    });
  }

  private changeEndScreenSelection(direction: number) {
      this.playSoundSafe('click', { volume: 0.3 });
      const len = this.endScreenButtons.length; if (len === 0) return;
      this.endScreenSelectionIndex = (this.endScreenSelectionIndex + direction + len) % len;
      this.highlightEndScreenButton(this.endScreenSelectionIndex);
  }

  private highlightEndScreenButton(index: number) {
      this.endScreenButtons.forEach((btn, i) => {
          if (i === index) { btn.setScale(DesignSystem.ANIM.BTN_SCALE).setColor(DesignSystem.COLORS.PRIMARY).setBackgroundColor(DesignSystem.COLORS.BTN_HOVER); }
          else { btn.setScale(1).setColor(DesignSystem.COLORS.WHITE).setBackgroundColor(DesignSystem.COLORS.BTN_BG); }
      });
  }

  private triggerEndScreenAction() { const btn = this.endScreenButtons[this.endScreenSelectionIndex]; if (btn) btn.emit('pointerdown'); }

  private createMenuButton(x: number, y: number, text: string, callback: () => void) {
      const btn = this.add.text(x, y, text, DesignSystem.getButtonStyle(DesignSystem.COLORS.WHITE)).setOrigin(0.5).setInteractive({ useHandCursor: true });
      btn.on('pointerover', () => { const idx = this.endScreenButtons.indexOf(btn); if (idx !== -1) { this.endScreenSelectionIndex = idx; this.highlightEndScreenButton(idx); } });
      btn.on('pointerdown', () => { callback(); });
      return btn;
  }
}
