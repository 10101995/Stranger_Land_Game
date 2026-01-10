

import { Phaser } from '../../types';
import { ASSETS } from '../constants/assets';
import { DesignSystem } from '../utils/DesignSystem';

export default class PreloadScene extends Phaser.Scene {
    private progressBar: any;
    private progressBox: any;
    private loadingText: any;
    private percentText: any;
    private assetText: any;
    private slowNetworkText: any;
    private dataEmitter: any;

    constructor() {
        super({ key: 'PreloadScene' });
    }

    preload() {
        const { width, height } = this.scale;

        // --- 1. PRE-LOADING CRITICAL ASSETS FOR UI ---
        // We need these immediately to show the pretty UI
        this.load.image('bg_preload', ASSETS.ENVIRONMENT.BG_ENEMY_HUGE);
        
        // --- 2. LAYOUT CONSTANTS ---
        const centerX = width / 2;
        const boxW = 400;
        const boxH = 12;
        const boxX = centerX - boxW / 2;
        const centerY = height / 2 - 20;

        // --- 3. BACKGROUND & PARTICLES ---
        this.add.rectangle(0, 0, width, height, 0x050505).setOrigin(0);
        
        // Creating a simple pixel texture for particles if not exists
        if (!this.textures.exists('loading_pixel')) {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(0xffffff);
            g.fillRect(0, 0, 2, 2);
            g.generateTexture('loading_pixel', 2, 2);
            g.destroy();
        }

        this.dataEmitter = this.add.particles(0, 0, 'loading_pixel', {
            x: { min: 0, max: width },
            y: height + 10,
            lifespan: 4000,
            speedY: { min: -20, max: -60 },
            scale: { start: 1, end: 0 },
            alpha: { start: 0.5, end: 0 },
            tint: [0x10b981, 0x00ffff],
            frequency: 50,
            blendMode: 'ADD'
        });

        // --- 4. PROGRESS BAR DESIGN ---
        this.progressBox = this.add.graphics();
        this.progressBar = this.add.graphics();
        
        // Subtle glow behind the bar
        this.progressBox.lineStyle(2, 0x10b981, 0.3);
        this.progressBox.strokeRect(boxX - 4, centerY - 4, boxW + 8, boxH + 8);
        this.progressBox.fillStyle(0x111111, 0.8);
        this.progressBox.fillRect(boxX, centerY, boxW, boxH);

        this.loadingText = this.add.text(centerX, centerY - 50, 'SYNCHRONIZING NEURAL LINK...', {
            fontFamily: 'monospace',
            fontSize: '20px',
            color: '#10b981',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.percentText = this.add.text(boxX + boxW + 20, centerY + boxH / 2, '0%', {
            fontFamily: 'monospace',
            fontSize: '16px',
            color: '#ffffff'
        }).setOrigin(0, 0.5);

        this.assetText = this.add.text(centerX, centerY + 30, 'READYING SYSTEM...', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#666666'
        }).setOrigin(0.5);

        // --- 5. TACTICAL BRIEFING (INSTRUCTIONS) ---
        const instructionsY = height - 100;
        
        this.add.rectangle(centerX, instructionsY + 10, width - 100, 100, 0x111111, 0.5)
            .setStrokeStyle(1, 0x333333);

        this.add.text(centerX, instructionsY - 30, 'TACTICAL BRIEFING', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#10b981',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        const instructionStyle = {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#aaaaaa',
            align: 'center',
            lineSpacing: 8
        };

        const controlsText = 
            "OBJECTIVE: ACTIVATE MECHANISMS TO REVEAL THE VORTEX EXIT.\n" +
            "MOVE: [ARROWS] or [L-STICK]  |  JUMP: [SPACE/UP] or [A/CROSS]\n" +
            "DEFENSE: [SHIFT] or [SQUARE/X] triggers EMP Blast (Lvl based recharge)";

        this.add.text(centerX, instructionsY + 15, controlsText, instructionStyle).setOrigin(0.5);

        // Network warning
        this.slowNetworkText = this.add.text(centerX, height - 20, 'Heavy data detected. Please remain patient...', {
            fontFamily: 'monospace',
            fontSize: '10px',
            color: '#444444'
        }).setOrigin(0.5).setAlpha(0);

        this.time.delayedCall(3000, () => {
            this.tweens.add({ targets: this.slowNetworkText, alpha: 1, duration: 1000 });
        });

        // --- 6. LOADING EVENTS ---
        this.load.on('progress', (value: number) => {
            this.percentText.setText(Math.round(value * 100) + '%');
            this.progressBar.clear();
            
            // Outer glow
            this.progressBar.fillStyle(0x10b981, 0.3);
            this.progressBar.fillRect(boxX - 2, centerY - 2, (boxW + 4) * value, boxH + 4);
            
            // Core bar
            this.progressBar.fillStyle(0x10b981, 1);
            this.progressBar.fillRect(boxX, centerY, boxW * value, boxH);
            
            // Scan line at the tip
            if (value > 0 && value < 1) {
                this.progressBar.fillStyle(0xffffff, 0.8);
                this.progressBar.fillRect(boxX + (boxW * value) - 2, centerY - 2, 4, boxH + 4);
            }
        });

        this.load.on('fileprogress', (file: any) => {
            const key = file.key.toUpperCase();
            this.assetText.setText(`FETCHING: ${key}`);
            
            // Little text glitch effect
            if (Math.random() > 0.8) {
                this.loadingText.setAlpha(0.5);
                this.time.delayedCall(50, () => this.loadingText.setAlpha(1));
            }
        });

        this.load.on('complete', () => {
            this.assetText.setText('SYNCHRONIZATION COMPLETE');
            this.loadingText.setText('ALL SYSTEMS OPERATIONAL');
            this.loadingText.setColor('#00ffff');
            
            this.tweens.add({
                targets: this.progressBar,
                alpha: 0,
                duration: 200,
                repeat: 3,
                yoyo: true,
                onComplete: () => {
                    this.time.delayedCall(500, () => {
                        this.game.events.emit('PHASER_READY');
                        this.scene.start('PlayScene', this.game.registry.get('initialDifficulty'));
                    });
                }
            });
        });

        // --- 7. ACTUAL LOADING ---
        this.loadAssets();
    }

    private loadAssets() {
        // Images
        this.safeLoadImage('bg_enemy_huge', ASSETS.ENVIRONMENT.BG_ENEMY_HUGE);
        this.safeLoadImage('player', ASSETS.GAMEPLAY.PLAYER);
        this.safeLoadImage('drone', ASSETS.GAMEPLAY.DRONE);
        
        ['HEALTH_100', 'HEALTH_80', 'HEALTH_60', 'HEALTH_40', 'HEALTH_20', 'HEALTH_0'].forEach(k => {
             // @ts-ignore
             this.safeLoadImage(k.toLowerCase(), ASSETS.UI[k]);
        });

        // --- UI Icons ---
        if (!this.textures.exists('volume_icon')) {
            const svgString = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="white"><path stroke-linecap="round" stroke-linejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" /></svg>';
            const dataUri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString);
            this.load.image('volume_icon', dataUri);
        }

        // Audio
        const audioAssets = {
            jump: ASSETS.AUDIO.JUMP,
            laser: ASSETS.AUDIO.LASER,
            alert: ASSETS.AUDIO.ALERT,
            death: ASSETS.AUDIO.DEATH,
            click: ASSETS.AUDIO.CLICK,
            pause: ASSETS.AUDIO.PAUSE,
            gameover: ASSETS.AUDIO.GAME_OVER,
            vortex_suck: ASSETS.AUDIO.VORTEX_SUCK,
            warp_sound: ASSETS.AUDIO.WARP,
            emp_blast: ASSETS.AUDIO.EMP_BLAST,
            emp_ready: ASSETS.AUDIO.EMP_READY,
            short_circuit: ASSETS.AUDIO.SHORT_CIRCUIT,
            drone_patrol: ASSETS.AUDIO.DRONE_PATROL,
            drone_detect: ASSETS.AUDIO.DRONE_DETECT,
            drone_attack: ASSETS.AUDIO.DRONE_ATTACK,
            // FIX: Corrected typo from MUSIC_Vortex to MUSIC_VORTEX
            music_vortex: ASSETS.AUDIO.MUSIC_VORTEX,
            button_ok: ASSETS.AUDIO.BUTTON_OK,
            vortex_open: ASSETS.AUDIO.VORTEX_OPEN,
            gamepad_connect: ASSETS.AUDIO.GAMEPAD_CONNECT
        };

        Object.entries(audioAssets).forEach(([key, path]) => {
            if (!this.cache.audio.exists(key)) {
                this.load.audio(key, path);
            }
        });

        // --- 8. PROCEDURAL TEXTURES ---
        // This ensures that all generated textures are ready before the game starts,
        // preventing visual bugs like missing textures.

        // Drone Vision Cone
        if (!this.textures.exists('vision_cone_gradient')) {
            const w = 200; // TEXTURE_BASE_LENGTH
            const h = 200; // TEXTURE_BASE_HALF_WIDTH * 2
            const canvas = this.textures.createCanvas('vision_cone_gradient', w, h);
            if (canvas) {
                const ctx = canvas.context;
                const gradient = ctx.createLinearGradient(0, h / 2, w, h / 2);
                gradient.addColorStop(0, 'rgba(0, 255, 255, 0.6)');
                gradient.addColorStop(0.7, 'rgba(138, 43, 226, 0.2)');
                gradient.addColorStop(1, 'rgba(138, 43, 226, 0.0)');

                ctx.beginPath();
                ctx.moveTo(0, h / 2);
                ctx.lineTo(w, 0);
                ctx.lineTo(w, h);
                ctx.closePath();
                
                ctx.fillStyle = gradient;
                ctx.fill();
                
                canvas.refresh();
            }
        }

        // Drone Laser Bolt
        if (!this.textures.exists('laser_bolt_tex')) {
            const w = 50, h = 10;
            const canvas = this.textures.createCanvas('laser_bolt_tex', w, h);
            if (canvas) {
                const ctx = canvas.context;
                const grdGlow = ctx.createLinearGradient(0, 0, 0, h);
                grdGlow.addColorStop(0, 'rgba(0, 255, 255, 0)');
                grdGlow.addColorStop(0.5, 'rgba(0, 255, 255, 0.5)');
                grdGlow.addColorStop(1, 'rgba(0, 255, 255, 0)');
                ctx.fillStyle = grdGlow;
                ctx.fillRect(0, 0, w, h);

                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, h / 2 - 1, w, 2);

                canvas.refresh();
            }
        }

        // Background Grid
        if (!this.textures.exists('bg_grid')) {
            const gridG = this.make.graphics({ x: 0, y: 0, add: false });
            gridG.lineStyle(1, 0x222222); 
            const w = this.scale.width, h = this.scale.height;
            for(let i=0; i < w*2; i+=120) { gridG.moveTo(i, 0); gridG.lineTo(i, h); }
            for(let j=0; j < h; j+=120) { gridG.moveTo(0, j); gridG.lineTo(w*2, j); }
            gridG.generateTexture('bg_grid', w, h);
            gridG.destroy();
        }

        // Generic Particle
        if (!this.textures.exists('particle')) {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(0xffffff); g.fillRect(0, 0, 4, 4);
            g.generateTexture('particle', 4, 4);
            g.destroy();
        }

        // Soft Glow for halos and lights
        if (!this.textures.exists('soft_glow')) {
            const size = 256; 
            const canvas = this.textures.createCanvas('soft_glow', size, size);
            if(canvas) {
                const ctx = canvas.context;
                const center = size / 2;
                const grd = ctx.createRadialGradient(center, center, 0, center, center, center);
                grd.addColorStop(0, 'rgba(255, 255, 255, 1)');
                grd.addColorStop(1, 'rgba(255, 255, 255, 0)');
                ctx.fillStyle = grd; ctx.fillRect(0, 0, size, size);
                canvas.refresh();
            }
        }

        // Mechanism Button
        if (!this.textures.exists('mechanism_btn')) {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(0xffffff); g.fillRect(0, 0, 32, 10);
            g.generateTexture('mechanism_btn', 32, 10);
            g.destroy();
        }

        // Vortex texture
        if (!this.textures.exists('vortex_tex')) {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(0xffffff); g.fillCircle(32, 32, 30);
            g.lineStyle(4, 0x000000); g.strokeCircle(32, 32, 30);
            g.generateTexture('vortex_tex', 64, 64);
            g.destroy();
        }
    }

    private safeLoadImage(key: string, path: string) {
        if (!this.textures.exists(key)) {
            this.load.image(key, path);
        }
    }

    update(time: number) {
        // Pulse effect for the main title
        if (this.loadingText) {
            const pulse = 0.8 + Math.sin(time * 0.005) * 0.2;
            this.loadingText.setAlpha(pulse);
        }
    }
}