import { Phaser } from '../../types';
import { DesignSystem } from '../utils/DesignSystem';

export default class DefenseModule {
    private scene: any;
    private blastRadius: number = 300; // Rayon augmenté pour l'effet dramatique
    private cooldownLevelsRemaining: number = 0;
    private readonly RECHARGE_TIME = 2;
    private energyBarContainer: any;
    private energyBarFill: any;
    private energyIcon: any;
    private scanLine: any;
    private scanTween: any;
    private playerRef: any;
    private readyAura: any;
    private readyTimer: any = null;
    private isErrorAnim: boolean = false;
    private lastInputType: 'KEYBOARD' | 'GAMEPAD' = 'KEYBOARD';
    private shiftKey: any;
    
    // Nouveaux graphismes pour les éclairs
    private lightningGraphics: any;

    constructor(scene: any, initialCooldown: number = 0) {
        this.scene = scene;
        this.cooldownLevelsRemaining = initialCooldown;
    }

    public create(playerRef?: any, uiContainer?: any) {
        this.playerRef = playerRef;
        this.shiftKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);

        // Graphics pour les éclairs (Z-index élevé)
        this.lightningGraphics = this.scene.add.graphics();
        this.lightningGraphics.setDepth(60);

        const x = 20, y = 80;
        this.energyBarContainer = this.scene.add.rectangle(x, y, 104, 20, 0x000000).setOrigin(0, 0.5).setStrokeStyle(2, 0xffffff).setScrollFactor(0).setDepth(100);
        this.energyBarFill = this.scene.add.rectangle(x + 2, y, 0, 16, DesignSystem.COLORS.HEX.SECONDARY).setOrigin(0, 0.5).setScrollFactor(0).setDepth(100);
        this.scanLine = this.scene.add.rectangle(x + 2, y, 2, 16, 0xffffff, 0.8).setOrigin(0, 0.5).setScrollFactor(0).setDepth(101).setVisible(false);
        this.energyIcon = this.scene.add.text(x + 110, y, 'EMP READY', { ...DesignSystem.TEXT_STYLES.DEFENSE_ICON, color: DesignSystem.COLORS.SECONDARY }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(100);

        // Reset Pipeline pour éviter le ghosting
        this.energyIcon.resetPipeline(); 
        this.energyBarContainer.resetPipeline();
        this.energyBarFill.resetPipeline();

        if (uiContainer) {
            uiContainer.add([this.energyBarContainer, this.energyBarFill, this.scanLine, this.energyIcon]);
        }

        if (this.playerRef) {
            this.readyAura = this.scene.add.particles(0, 0, 'particle', { 
                speed: { min: 10, max: 30 }, 
                scale: { start: 0.5, end: 0 }, 
                alpha: { start: 0.6, end: 0 }, 
                lifespan: 600, 
                blendMode: 'ADD', // Plus lumineux
                tint: DesignSystem.COLORS.HEX.SECONDARY, 
                follow: this.playerRef, 
                emitting: false, 
                frequency: 200 
            });
            this.readyAura.setDepth(8);
        }

        this.updateUI(false);
        if (this.cooldownLevelsRemaining === 0) this.readyTimer = this.scene.time.delayedCall(1500, () => this.triggerReadySequence());
    }

    public update(player: any, droneModule: any, mechanismModule: any) {
        let empTriggered = false;
        if (Phaser.Input.Keyboard.JustDown(this.shiftKey)) { empTriggered = true; this.updateInputPrompt('KEYBOARD'); }

        if (this.scene.input.gamepad && this.scene.input.gamepad.total > 0) {
            const pads = this.scene.input.gamepad.getAll();
            for (const pad of pads) {
                if (!pad || !pad.isConnected) continue;
                const isSquare = pad.buttons[2] && pad.buttons[2].pressed;
                const isR1 = pad.buttons[5] && pad.buttons[5].pressed;
                
                if (isSquare || isR1) {
                    if (!player.getData('pad_emp_locked')) {
                         empTriggered = true;
                         player.setData('pad_emp_locked', true);
                         this.scene.time.delayedCall(250, () => player.setData('pad_emp_locked', false));
                    }
                    this.updateInputPrompt('GAMEPAD');
                    break; 
                }
            }
        }
        if (empTriggered) this.triggerDefense(player, droneModule, mechanismModule);
    }

    private updateInputPrompt(type: 'KEYBOARD' | 'GAMEPAD') {
        if (this.lastInputType === type) return;
        this.lastInputType = type;
        if (this.cooldownLevelsRemaining === 0) this.energyIcon.setText(type === 'GAMEPAD' ? 'EMP: [SQUARE] / [R1]' : 'EMP: [SHIFT]');
    }

    private triggerReadySequence() {
        if (this.scene.cache.audio.exists('emp_ready')) this.scene.sound.play('emp_ready', { volume: 0.6 });
        this.scene.tweens.add({ targets: this.energyIcon, alpha: 0, duration: 100, yoyo: true, repeat: 3 });
        if (this.readyAura) this.readyAura.start();
        this.energyIcon.setText(this.lastInputType === 'GAMEPAD' ? 'EMP: [SQUARE] / [R1]' : 'EMP: [SHIFT]').setColor(DesignSystem.COLORS.SECONDARY);
    }

    private triggerDefense(player: any, droneModule: any, mechanismModule: any) {
        if (this.cooldownLevelsRemaining > 0) { this.triggerErrorFeedback(); return; }
        if (this.readyTimer) { this.readyTimer.remove(); this.readyTimer = null; }

        this.cooldownLevelsRemaining = this.RECHARGE_TIME;
        this.updateUI(false);

        // --- PHASE 1 : ANTICIPATION (IMPLOSION) ---
        // On aspire l'aura vers le joueur très vite
        if (this.readyAura) {
            this.readyAura.stop();
            // Petit effet d'aspiration visuel (Tween inverse)
            const suckEffect = this.scene.add.circle(player.x, player.y, this.blastRadius, 0x00ffff, 0.1);
            suckEffect.setBlendMode(Phaser.BlendModes.ADD);
            this.scene.tweens.add({
                targets: suckEffect,
                radius: 0,
                alpha: 1,
                duration: 150,
                ease: 'Expo.in',
                onComplete: () => {
                    suckEffect.destroy();
                    // Une fois l'implosion finie, on déclenche l'explosion
                    this.executeBlast(player, droneModule, mechanismModule);
                }
            });
        } else {
            // Fallback si pas d'aura
            this.executeBlast(player, droneModule, mechanismModule);
        }
    }

    private executeBlast(player: any, droneModule: any, mechanismModule: any) {
        const { width, height } = this.scene.scale;

        this.playSoundSafe('emp_blast', { volume: 0.8 });
        
        // --- HITSTOP (ARRÊT DU TEMPS) ---
        // Fige le jeu pendant 80ms pour donner du poids à l'impact
        this.scene.physics.world.pause();
        this.scene.time.delayedCall(80, () => this.scene.physics.world.resume());

        // --- CAMÉRA ---
        this.scene.cameras.main.shake(400, 0.03); // Secousse violente
        this.scene.cameras.main.flash(100, 0, 255, 255); // Flash Cyan

        // --- EFFETS VISUELS : ONDE DE CHOC ---
        const shockwave = this.scene.add.circle(player.x, player.y, 10);
        shockwave.setStrokeStyle(8, 0x00ffff);
        shockwave.setDepth(50);
        shockwave.setBlendMode(Phaser.BlendModes.ADD);

        this.scene.tweens.add({
            targets: shockwave,
            radius: this.blastRadius,
            alpha: { from: 1, to: 0 },
            lineWidth: 0,
            duration: 500,
            ease: 'Quad.out',
            onComplete: () => shockwave.destroy()
        });

        // --- EFFETS VISUELS : ORAGE TESLA (ÉCLAIRS) ---
        this.drawLightning(player.x, player.y);

        // --- PARTICULES EXPLOSIVES ---
        const sparks = this.scene.add.particles(0, 0, 'particle', {
            x: player.x,
            y: player.y,
            speed: { min: 200, max: 600 },
            angle: { min: 0, max: 360 },
            scale: { start: 0.8, end: 0 },
            lifespan: 400,
            quantity: 30,
            blendMode: 'ADD',
            tint: 0xffffff
        });
        sparks.explode();
        // Nettoyage manuel de l'émetteur après usage
        this.scene.time.delayedCall(500, () => sparks.destroy());


        // --- LOGIQUE GAMEPLAY ---
        droneModule.group.children.iterate((drone: any) => {
            if (drone.active && Phaser.Math.Distance.Between(player.x, player.y, drone.x, drone.y) < this.blastRadius) {
                droneModule.stunDrone(drone, player.x, player.y);
                // Petit éclair connectant le joueur au drone touché
                this.drawConnectionBolt(player.x, player.y, drone.x, drone.y);
            }
        });

        mechanismModule.buttonsGroup.children.iterate((btn: any) => {
             if (btn.active && Phaser.Math.Distance.Between(player.x, player.y, btn.x, btn.y) < this.blastRadius) {
                 mechanismModule.disableButton(btn);
                 this.drawConnectionBolt(player.x, player.y, btn.x, btn.y);
             }
        });
    }

    private drawLightning(x: number, y: number) {
        this.lightningGraphics.clear();
        this.lightningGraphics.lineStyle(2, 0x00ffff, 1);
        
        const branches = 8;
        for (let i = 0; i < branches; i++) {
            const angle = (Math.PI * 2 / branches) * i;
            let currentX = x;
            let currentY = y;
            const length = this.blastRadius;
            const segments = 6;
            
            this.lightningGraphics.beginPath();
            this.lightningGraphics.moveTo(x, y);

            for (let j = 0; j < segments; j++) {
                const segLen = length / segments;
                // Ajout d'aléatoire (Jitter)
                const jitter = Phaser.Math.Between(-20, 20);
                
                currentX += Math.cos(angle) * segLen + Phaser.Math.Between(-10, 10);
                currentY += Math.sin(angle) * segLen + Phaser.Math.Between(-10, 10);
                
                this.lightningGraphics.lineTo(currentX, currentY);
            }
            this.lightningGraphics.strokePath();
        }

        // Effacer les éclairs après 100ms
        this.scene.time.delayedCall(100, () => {
            this.lightningGraphics.clear();
        });
    }

    private drawConnectionBolt(x1: number, y1: number, x2: number, y2: number) {
        const bolt = this.scene.add.graphics();
        bolt.setDepth(61);
        bolt.lineStyle(3, 0xffffff, 1);
        
        const dist = Phaser.Math.Distance.Between(x1, y1, x2, y2);
        const steps = Math.floor(dist / 20);
        const angle = Phaser.Math.Angle.Between(x1, y1, x2, y2);
        
        bolt.beginPath();
        bolt.moveTo(x1, y1);
        
        let cx = x1, cy = y1;
        for(let i=0; i<steps; i++) {
            cx += Math.cos(angle) * 20 + Phaser.Math.Between(-10, 10);
            cy += Math.sin(angle) * 20 + Phaser.Math.Between(-10, 10);
            bolt.lineTo(cx, cy);
        }
        bolt.lineTo(x2, y2);
        bolt.strokePath();

        this.scene.tweens.add({
            targets: bolt,
            alpha: 0,
            duration: 200,
            onComplete: () => bolt.destroy()
        });
    }

    private triggerErrorFeedback() {
        if (this.isErrorAnim) return;
        this.isErrorAnim = true;
        this.playSoundSafe('click', { rate: 0.5, volume: 0.5 });
        this.scene.tweens.add({ targets: [this.energyBarContainer, this.energyIcon], x: '+=4', duration: 40, yoyo: true, repeat: 3, onComplete: () => { this.isErrorAnim = false; this.updateUI(); } });
        this.energyIcon.setText("LOW ENERGY").setColor(DesignSystem.COLORS.DANGER);
    }

    private updateUI(triggerEffects: boolean = false) {
        if (this.isErrorAnim) return;
        this.scene.tweens.killTweensOf(this.energyBarFill);
        if (this.cooldownLevelsRemaining === 0) {
            this.scene.tweens.add({ targets: this.energyBarFill, width: 100, duration: 500 });
            this.energyBarFill.setFillStyle(DesignSystem.COLORS.HEX.SECONDARY);
            this.energyIcon.setText(this.lastInputType === 'GAMEPAD' ? 'EMP: [SQUARE] / [R1]' : 'EMP: [SHIFT]').setColor(DesignSystem.COLORS.SECONDARY);
            this.scanLine.setVisible(false);
        } else {
            const percent = 1 - (this.cooldownLevelsRemaining / this.RECHARGE_TIME); 
            this.energyBarFill.width = 100 * percent;
            this.energyBarFill.setFillStyle(0x555555);
            this.energyIcon.setText(`RECHARGE: ${this.cooldownLevelsRemaining} LVLS`).setColor('#555555');
            if (!this.scanLine.visible) {
                this.scanLine.setVisible(true);
                if (this.scanTween) this.scanTween.stop();
                this.scanTween = this.scene.tweens.add({ targets: this.scanLine, x: this.energyBarContainer.x + 102, duration: 1200, yoyo: true, repeat: -1 });
            }
        }
    }

    private playSoundSafe(key: string, config?: any) { if (this.scene.cache.audio.exists(key)) this.scene.sound.play(key, config); }
    public getCooldownStatus(): number { return this.cooldownLevelsRemaining; }
}