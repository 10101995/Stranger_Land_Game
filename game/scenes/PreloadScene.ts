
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
