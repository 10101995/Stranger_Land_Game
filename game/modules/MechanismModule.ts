import { Phaser } from '../../types';
import { DesignSystem } from '../utils/DesignSystem';

export default class MechanismModule {
    private scene: any;
    public buttonsGroup: any;
    public vortex: any;
    private activeButtonsCount: number = 0;
    private totalButtonsNeeded: number = 0;
    private isVortexActive: boolean = false;
    private vortexDuration: number = 8000;
    private timerEvent: any = null;
    private countdownText: any;
    private onVictoryCallback: () => void;
    
    // Nouveau compteur pour le score
    private vortexClosureCount: number = 0;
    
    // Particules dédiées au vortex
    private vortexEmitter: any;

    constructor(scene: any, totalButtons: number, vortexDuration: number, onVictory: () => void) {
        this.scene = scene;
        this.totalButtonsNeeded = totalButtons;
        this.vortexDuration = vortexDuration;
        this.onVictoryCallback = onVictory;
    }

    public create(platformsGroup: any, uiContainer?: any) {
        const { width } = this.scene.scale;
        this.vortexClosureCount = 0; 

        this.buttonsGroup = this.scene.physics.add.group({
            allowGravity: false,
            immovable: true
        });

        this.spawnMechanisms(platformsGroup, width);
        const actualSpawnedCount = this.buttonsGroup.getLength();
        if (actualSpawnedCount < this.totalButtonsNeeded) this.totalButtonsNeeded = actualSpawnedCount;

        this.createVortex(width);
        
        this.vortexEmitter = this.scene.add.particles(0, 0, 'particle', {
            lifespan: { min: 300, max: 800 },
            speed: { min: 100, max: 300 },
            scale: { start: 1.5, end: 0 },
            gravityY: 100,
            rotate: { min: 0, max: 360 },
            tint: [0x00ffff, 0xff00ff, 0xffffff],
            blendMode: 'NORMAL',
            emitting: false
        });
        this.vortexEmitter.setDepth(95);

        this.countdownText = this.scene.add.text(width / 2, 70, '', DesignSystem.TEXT_STYLES.MECHANISM_COUNTDOWN).setOrigin(0.5).setDepth(100).setVisible(false);
        
        if (uiContainer) {
            uiContainer.add(this.countdownText);
        }
    }

    public update(delta: number) {
        if (this.isVortexActive && this.timerEvent && !this.timerEvent.hasDispatched) {
            const remaining = this.timerEvent.getRemainingSeconds();
            this.countdownText.setText(Math.ceil(remaining).toString() + ' s');
            if (remaining <= 3.0) this.countdownText.setScale(1 + Math.sin(this.scene.time.now * 0.02) * 0.2);
            else this.countdownText.setScale(1);
        }

        this.buttonsGroup.children.iterate((btn: any) => {
            if (btn.active) {
                const parentPlatform = btn.getData('parentPlatform');
                const relativeX = btn.getData('relativeX');
                const relativeY = btn.getData('relativeY');

                if (parentPlatform && parentPlatform.active) {
                    btn.body.reset(parentPlatform.x + relativeX, parentPlatform.y + relativeY);
                }
            }
        });
    }

    public disableButton(button: any) {
        if (this.isVortexActive) return;
        const wasActive = button.getData('isActive');
        if (wasActive) {
            this.activeButtonsCount = Math.max(0, this.activeButtonsCount - 1);
        }
        button.setData('isActive', false);
        button.setTint(0x0000ff);
        button.setData('disabledLockout', this.scene.time.now + 1500);

        if (this.scene.playSoundSafe) this.scene.playSoundSafe('short_circuit', { volume: 0.6 });

        const sparks = this.scene.add.particles(0, 0, 'particle', { speed: { min: 50, max: 150 }, lifespan: { min: 200, max: 400 }, scale: { start: 1, end: 0 }, tint: [0xffff00, 0xffffff], gravityY: 300, emitting: false });
        sparks.explode(16, button.x, button.y);
        this.scene.time.delayedCall(1000, () => sparks.destroy());
    }

    private spawnMechanisms(platformsGroup: any, width: number) {
        const minDistance = 100;
        const createdButtonsPositions: any[] = [];
        const availablePlatforms = platformsGroup.getChildren();
        
        let floorPlatform = availablePlatforms.find((p: any) => p.getData('isFloor'));
        if (!floorPlatform) floorPlatform = availablePlatforms[0];

        let attempts = 0;
        const maxAttempts = 200; 
        const margin = 40;

        while (createdButtonsPositions.length < this.totalButtonsNeeded && attempts < maxAttempts) {
            attempts++;
            let platform;
            if (attempts > 100 && floorPlatform) {
                platform = floorPlatform;
            } else {
                platform = Phaser.Utils.Array.GetRandom(availablePlatforms);
            }
            
            const halfWidth = platform.displayWidth / 2;
            const halfHeight = platform.displayHeight / 2;
            const offsetX = Phaser.Math.Between(-halfWidth + 20, halfWidth - 20);
            const offsetY = -halfHeight - 5; 

            const worldX = platform.x + offsetX;
            const worldY = platform.y + offsetY;
            
            if (worldX < margin || worldX > width - margin) continue;
            
            let isTooClose = false;
            for (const pos of createdButtonsPositions) {
                if (Phaser.Math.Distance.Between(worldX, worldY, pos.x, pos.y) < minDistance) { isTooClose = true; break; }
            }

            if (!isTooClose) {
                const btn = this.buttonsGroup.create(worldX, worldY, 'mechanism_btn');
                btn.setDepth(12).setTint(0x0000ff).setData('isActive', false).setData('disabledLockout', 0);
                btn.setData('parentPlatform', platform);
                btn.setData('relativeX', offsetX);
                btn.setData('relativeY', offsetY);

                this.scene.tweens.add({ targets: btn, alpha: { from: 0.8, to: 1 }, yoyo: true, duration: 1000, repeat: -1 });
                createdButtonsPositions.push(new Phaser.Math.Vector2(worldX, worldY));
            }
        }
    }

    private createVortex(width: number) {
        this.vortex = this.scene.physics.add.sprite(width - 80, 80, 'vortex_tex');
        this.vortex.body.allowGravity = false;
        this.vortex.setImmovable(true).setTint(0x9d00ff).setVisible(false).setScale(0.1).setDepth(90);
        this.vortex.body.enable = false;
        this.scene.tweens.add({ targets: this.vortex, angle: 360, duration: 3000, repeat: -1 });
    }

    public handleButtonActivation(button: any) {
        if (button.getData('isActive') || this.isVortexActive) return;
        const lockoutTime = button.getData('disabledLockout') || 0;
        if (this.scene.time.now < lockoutTime) return;

        button.setData('isActive', true);
        button.setTint(0x00ff00);
        
        // --- EFFET D'ÉTINCELLES LORS DE L'ACTIVATION (BOUQUET VERS LE HAUT) ---
        const sparkEmitter = this.scene.add.particles(button.x, button.y, 'particle', {
            speed: { min: 100, max: 250 },
            angle: { min: 240, max: 300 }, // Bouquet jaillissant vers le haut
            scale: { start: 1.5, end: 0 },
            lifespan: { min: 300, max: 600 },
            tint: [0xffff00, 0xffffff, 0x10b981], 
            gravityY: 400,
            blendMode: 'ADD',
            emitting: false
        });
        sparkEmitter.explode(15);
        this.scene.time.delayedCall(1000, () => sparkEmitter.destroy());
        
        if (this.scene.playSoundSafe) this.scene.playSoundSafe('button_ok', { volume: 0.5 });
        
        this.activeButtonsCount++;
        this.scene.tweens.add({ targets: button, scaleY: 0.5, duration: 100, yoyo: true });
        
        this.checkGlobalObjective();
    }

    private checkGlobalObjective() {
        if (this.activeButtonsCount >= this.totalButtonsNeeded) this.activateVortex();
    }

    private activateVortex() {
        if (this.isVortexActive) return;
        this.isVortexActive = true;
        this.vortex.setVisible(true).setTint(0x00ffff).setAlpha(1);
        this.vortex.body.enable = true;
        this.startTimer();
        this.triggerVortexOpenEffects();
        this.scene.tweens.add({ targets: this.vortex, scale: 1.8, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: 200 });
    }

    private triggerVortexOpenEffects() {
        const { width, height } = this.scene.scale;
        if (this.scene.playSoundSafe) this.scene.playSoundSafe('vortex_open', { volume: 0.7 });
        const invertFlash = this.scene.add.rectangle(width / 2, height / 2, width, height, 0xffffff);
        invertFlash.setBlendMode(Phaser.BlendModes.DIFFERENCE);
        invertFlash.setDepth(1000).setScrollFactor(0); 
        this.scene.tweens.add({ targets: invertFlash, alpha: { from: 1, to: 0 }, duration: 150, onComplete: () => invertFlash.destroy() });
        const ripple = this.scene.add.circle(this.vortex.x, this.vortex.y, 10);
        ripple.setStrokeStyle(10, 0x00ffff);
        ripple.setDepth(89); 
        this.scene.tweens.add({ targets: ripple, radius: width, alpha: 0, lineWidth: 0, duration: 800, ease: 'Quad.out', onComplete: () => ripple.destroy() });
        this.vortexEmitter.explode(50, this.vortex.x, this.vortex.y);
        this.vortex.setScale(0);
        this.scene.tweens.add({ targets: this.vortex, scale: 1.5, duration: 400, ease: 'Back.out' });
        this.scene.cameras.main.shake(300, 0.01);
    }
    
    public triggerVortexCloseEffects() {
        this.vortexEmitter.explode(30, this.vortex.x, this.vortex.y);
        if (this.scene.playSoundSafe) this.scene.playSoundSafe('short_circuit', { volume: 0.5, rate: 0.8 });
    }

    private startTimer() {
        this.countdownText.setVisible(true);
        this.countdownText.setText(Math.ceil(this.vortexDuration / 1000).toString() + ' s');
        this.timerEvent = this.scene.time.addEvent({ delay: this.vortexDuration, callback: this.handleTimerComplete, callbackScope: this });
    }

    public stopTimer() {
        if (this.timerEvent) { this.timerEvent.remove(); this.timerEvent = null; }
        this.countdownText.setVisible(false);
    }

    private handleTimerComplete() {
        this.isVortexActive = false;
        this.vortexClosureCount++; 
        if (this.scene.playSoundSafe) this.scene.playSoundSafe('death', {rate: 0.5, volume: 0.5});
        this.triggerVortexCloseEffects();
        this.scene.tweens.add({ targets: this.vortex, scale: 0.1, duration: 300, ease: 'Back.easeIn', onComplete: () => { this.vortex.setVisible(false); this.vortex.body.enable = false; } });
        this.scene.cameras.main.shake(200, 0.01);
        this.activeButtonsCount = 0;
        this.buttonsGroup.children.iterate((btn: any) => {
            btn.setTint(0x0000ff).setData('isActive', false).setData('disabledLockout', 0);
            this.scene.tweens.add({ targets: btn, scale: 1.2, duration: 100, yoyo: true });
        });
        this.countdownText.setVisible(false);
        this.timerEvent = null;
    }

    public isVortexOpen(): boolean { return this.isVortexActive; }
    public getVortexClosureCount(): number { return this.vortexClosureCount; }
}