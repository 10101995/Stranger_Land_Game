import { Phaser } from '../../types';

export default class PlayerModule {
    private scene: any;
    public sprite: any;
    private light: any; 
    private halo: any; 
    
    private cursors: any;
    private isJumping: boolean = false;
    private jumpTimer: number = 0;
    private wasOnGround: boolean = false;
    private floorY: number;
    private baseScale: number = 0.2;
    private speed: number = 260;
    private idleTween: any = null;
    private particleManager: any;
    private touchDirection: 'left' | 'right' | 'none' = 'none';
    private touchJump: boolean = false;
    private touchDown: boolean = false;

    constructor(scene: any, floorY: number) {
        this.scene = scene;
        this.floorY = floorY;
    }

    public create() {
        // PLAYER SPRITE
        this.sprite = this.scene.physics.add.sprite(100, 300, 'player');
        this.sprite.setOrigin(0.5, 1).setScale(this.baseScale).setCollideWorldBounds(true).setDragX(1200).setDepth(10);
        
        // LIGHT (Pour éclairer les murs via Light2D)
        this.light = this.scene.lights.addLight(100, 300, 300, 0x00ffff, 2.0); // Intensité réduite pour moins saturer

        // HALO VISUEL
        // Utilisation de BlendModes.ADD pour l'effet lumineux, mais avec la nouvelle texture douce
        this.halo = this.scene.add.image(100, 300, 'soft_glow');
        this.halo.setBlendMode(Phaser.BlendModes.ADD);
        this.halo.setAlpha(0.3); // Opacité faible pour éviter le "washout" blanc
        this.halo.setScale(0.8); // Taille plus contenue
        this.halo.setDepth(9); 
        this.halo.setTint(0x00ffff); // Cyan halo

        this.particleManager = this.scene.add.particles(0, 0, 'particle', {
            speed: { min: 50, max: 150 }, angle: { min: 45, max: 135 }, scale: { start: 1, end: 0 }, lifespan: 300, gravityY: 100, quantity: 2, blendMode: 'NORMAL', follow: this.sprite, followOffset: { x: 0, y: -5 }, emitting: false 
        });
        
        this.cursors = this.scene.input.keyboard.createCursorKeys();
        this.setupTouchInputs();
        this.initIdleAnimation();
    }

    public update(delta: number, isGameOver: boolean) {
        if (!this.sprite || !this.sprite.active || !this.sprite.visible || isGameOver) {
            if (this.light) this.light.setVisible(false);
            if (this.halo) this.halo.setVisible(false);
            return;
        }
        
        const cy = this.sprite.y - 20;
        if (this.light) {
            this.light.x = this.sprite.x;
            this.light.y = cy;
        }
        if (this.halo) {
            this.halo.x = this.sprite.x;
            this.halo.y = cy;
            // Pulsation légère et organique
            const breath = Math.sin(this.scene.time.now * 0.003);
            this.halo.setScale(0.8 + breath * 0.05);
            this.halo.setAlpha(0.3 + breath * 0.05);
        }

        this.handleMovement(delta);
        this.handleAnimation();
    }
    
    public toggleLight(visible: boolean) {
        if (this.light) this.light.setVisible(visible);
        if (this.halo) this.halo.setVisible(visible);
    }

    private handleMovement(delta: number) {
        let moveLeft = this.cursors.left.isDown || this.touchDirection === 'left';
        let moveRight = this.cursors.right.isDown || this.touchDirection === 'right';
        let jumpPressed = this.cursors.space.isDown || this.cursors.up.isDown || this.touchJump;
        let downPressed = this.cursors.down.isDown || this.touchDown;

        if (this.scene.input.gamepad && this.scene.input.gamepad.total > 0) {
            const pads = this.scene.input.gamepad.getAll();
            for (const pad of pads) {
                if (!pad || !pad.isConnected) continue;
                const axisH = pad.axes[0] ? pad.axes[0].getValue() : 0;
                const axisV = pad.axes[1] ? pad.axes[1].getValue() : 0;
                if (axisH < -0.25) moveLeft = true;
                if (axisH > 0.25) moveRight = true;
                if (axisV > 0.5) downPressed = true;
                if (pad.buttons[14] && pad.buttons[14].pressed) moveLeft = true;
                if (pad.buttons[15] && pad.buttons[15].pressed) moveRight = true;
                if (pad.buttons[12] && pad.buttons[12].pressed) jumpPressed = true;
                if (pad.buttons[13] && pad.buttons[13].pressed) downPressed = true;
                if (pad.buttons[0] && pad.buttons[0].pressed) jumpPressed = true;
            }
        }

        if (moveLeft) { this.sprite.setVelocityX(-this.speed); this.sprite.setFlipX(true); }
        else if (moveRight) { this.sprite.setVelocityX(this.speed); this.sprite.setFlipX(false); } 

        const isTouchingDown = this.sprite.body.touching.down || this.sprite.body.blocked.down;
        if (downPressed && isTouchingDown && this.sprite.y < this.floorY - 20) this.sprite.y += 5;

        if (jumpPressed && isTouchingDown) {
            this.sprite.setVelocityY(-350);
            this.isJumping = true;
            this.jumpTimer = 0;
            this.scene.sound.play('jump', { volume: 0.3 });
            this.particleManager.start();
            this.scene.tweens.add({ targets: this.sprite, scaleX: this.baseScale * 0.7, scaleY: this.baseScale * 1.3, duration: 150, yoyo: true });
        }

        if (jumpPressed && this.isJumping) {
            this.jumpTimer += delta;
            if (this.jumpTimer < 300) this.sprite.setVelocityY(this.sprite.body.velocity.y - 15);
            else { this.isJumping = false; this.particleManager.stop(); }
        }

        if (!jumpPressed && this.isJumping) {
            this.isJumping = false;
            this.particleManager.stop();
            if (this.sprite.body.velocity.y < -100) this.sprite.setVelocityY(this.sprite.body.velocity.y * 0.5);
        }
        if (this.sprite.body.velocity.y > 0 && this.particleManager.emitting) this.particleManager.stop();
    }

    private handleAnimation() {
        const onGround = this.sprite.body.touching.down || this.sprite.body.blocked.down;
        const isMoving = Math.abs(this.sprite.body.velocity.x) > 20;

        if (!this.wasOnGround && onGround) {
            this.scene.tweens.add({ targets: this.sprite, scaleX: this.baseScale * 1.3, scaleY: this.baseScale * 0.7, duration: 100, yoyo: true });
            this.particleManager.explode(4, this.sprite.x, this.sprite.y);
        }
        this.wasOnGround = onGround;

        if (onGround && !isMoving) { if (this.idleTween && this.idleTween.isPaused()) this.idleTween.resume(); }
        else { if (this.idleTween && !this.idleTween.isPaused()) this.idleTween.pause(); this.sprite.setScale(this.baseScale); }

        if (isMoving && onGround) this.sprite.angle = Phaser.Math.Linear(this.sprite.angle, this.sprite.body.velocity.x > 0 ? 5 : -5, 0.1);
        else this.sprite.angle = Phaser.Math.Linear(this.sprite.angle, 0, 0.1);
    }

    private initIdleAnimation() {
        this.idleTween = this.scene.tweens.add({ targets: this.sprite, scaleY: this.baseScale * 1.05, scaleX: this.baseScale * 0.96, yoyo: true, repeat: -1, duration: 800, ease: 'Sine.easeInOut', paused: true });
    }

    private setupTouchInputs() {
        this.scene.input.addPointer(2);
        this.scene.input.on('pointerdown', (p: any) => { if (p.isMouse) return; this.updateTouchData(p, true); });
        this.scene.input.on('pointerup', (p: any) => { if (p.isMouse) return; this.resetTouchInput(); });
        this.scene.input.on('pointermove', (p: any) => { if (p.isMouse) return; this.updateTouchData(p, false); });
    }

    private resetTouchInput() {
        this.touchDirection = 'none'; 
        this.touchJump = false; 
        this.touchDown = false; 
    }

    private updateTouchData(p: any, isNew: boolean) {
        if (p.isMouse) return;
        const { width, height } = this.scene.scale;
        this.touchJump = p.y < height * 0.4;
        this.touchDown = (p.y > height * 0.7 && p.x > width * 0.4 && p.x < width * 0.6);
        if (!this.touchDown) this.touchDirection = p.x < width / 2 ? 'left' : 'right';
        else this.touchDirection = 'none';
    }

    public triggerDisintegration(tx: number, ty: number, onComplete?: () => void) {
        this.stopParticles(); 
        this.sprite.body.stop();
        this.sprite.body.enable = false;
        this.sprite.setDepth(100); 
        this.toggleLight(false); 

        const emitter = this.scene.add.particles(0, 0, 'particle', {
            lifespan: { min: 200, max: 600 }, speed: { min: 50, max: 150 }, angle: { min: 0, max: 360 }, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0x10b981, 0x00ffff, 0xff00ff], blendMode: 'NORMAL', follow: this.sprite, quantity: 2, frequency: 20, emitting: true
        });

        this.scene.tweens.add({
            targets: this.sprite, tint: [0xffffff, 0x00ffff, 0xff00ff, 0xffffff], duration: 50, repeat: 5
        });

        this.scene.tweens.add({
            targets: this.sprite, x: tx, y: ty, rotation: 12, scaleX: 0, scaleY: 0, duration: 1000, ease: 'Quad.easeIn', 
            onComplete: () => {
                this.sprite.setVisible(false);
                emitter.stop();
                this.scene.time.delayedCall(500, () => emitter.destroy());
                if (onComplete) onComplete();
            }
        });
        this.scene.sound.play('vortex_suck', { volume: 0.8 });
        this.scene.cameras.main.shake(1000, 0.005);
    }

    public stopParticles() { if (this.particleManager) this.particleManager.stop(); }
}