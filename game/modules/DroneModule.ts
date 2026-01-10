




import { Phaser } from '../../types';
import { ASSETS } from '../constants/assets';

export default class DroneModule {
    private scene: any;
    public group: any; 
    public laserProjectilesGroup: any;
    private settings: any;
    
    // Vecteurs temporaires pour les calculs de mouvement afin d'éviter les instanciations répétées
    private tempVec: any; 
    private tempSeek: any;
    private tempSep: any;
    private tempPush: any;
    private scanP1: any;
    private scanP2: any;

    private visionTriangle: any; 
    private sharedSmokeEmitter: any; 
    private impactEmitter: any; 
    
    private platformRects: any[] = [];

    private coneLength: number = 280;
    private coneAngleWidth: number = Math.PI / 4; 
    private readonly TEXTURE_BASE_LENGTH = 200;
    private readonly TEXTURE_BASE_HALF_WIDTH = 100;

    private frameCount: number = 0;
    private scanLineGraphics: any;
    
    private isShutdown: boolean = false;
    
    // --- NOUVEAU SYSTÈME AUDIO CENTRALISÉ ---
    private swarmAttackSound: any = null;
    private isSwarmAttacking: boolean = false;

    constructor(scene: any, settings: any) {
        this.scene = scene;
        this.settings = settings;
        this.isShutdown = false; 
        
        this.tempVec = new Phaser.Math.Vector2();
        this.tempSeek = new Phaser.Math.Vector2();
        this.tempSep = new Phaser.Math.Vector2();
        this.tempPush = new Phaser.Math.Vector2();
        this.scanP1 = new Phaser.Math.Vector2();
        this.scanP2 = new Phaser.Math.Vector2();

        this.visionTriangle = new Phaser.Geom.Triangle();
    }

    public create(platformRects: any[] = []) {
        this.isShutdown = false;
        const { width } = this.scene.scale;
        this.platformRects = platformRects;
        this.group = this.scene.physics.add.group();
        this.laserProjectilesGroup = this.scene.physics.add.group({ allowGravity: false });
        
        if (this.scene.cache.audio.exists('drone_attack')) {
            this.swarmAttackSound = this.scene.sound.add('drone_attack', { loop: true, volume: 0 });
        }

        this.scanLineGraphics = this.scene.add.graphics().setDepth(15);

        this.sharedSmokeEmitter = this.scene.add.particles(0, 0, 'particle', {
            lifespan: 500, speed: { min: 20, max: 80 }, scale: { start: 1, end: 0 }, gravityY: -50, tint: [0xffffff, 0x555555, 0x00ffff], emitting: false 
        });
        this.sharedSmokeEmitter.setDepth(14);

        this.impactEmitter = this.scene.add.particles(0, 0, 'particle', {
            lifespan: 300, speed: { min: 100, max: 300 }, scale: { start: 1.5, end: 0 }, 
            tint: [0xffffff, 0x00ffff], blendMode: 'ADD', emitting: false, gravityY: 200
        });
        this.impactEmitter.setDepth(21);

        for (let i = 0; i < this.settings.droneCount; i++) {
            const spawnX = Phaser.Math.Between(100, width - 100);
            const spawnY = Phaser.Math.Between(50, 200);
            this.createSingleDrone(spawnX, spawnY, i);
        }
    }

    private createSingleDrone(x: number, y: number, index: number) {
        const drone = this.group.create(x, y, 'drone');
        drone.setScale(0.25);
        drone.setImmovable(true);
        drone.body.allowGravity = false;
        drone.setCollideWorldBounds(true);
        drone.setBounce(0.2); 
        drone.setDepth(15);
        drone.setOrigin(0.5, 0.5);
        drone.setTint(0x555555);

        const light = this.scene.lights.addLight(x, y, 350, 0xffffaa, 3.5);
        drone.setData('light', light);

        const glow = this.scene.add.image(x, y, 'soft_glow');
        glow.setBlendMode(Phaser.BlendModes.SCREEN);
        glow.setAlpha(0.3); 
        glow.setScale(0.8); 
        glow.setDepth(16);
        glow.setTint(0xffff00);
        drone.setData('glow', glow);

        const visionSprite = this.scene.add.image(x, y, 'vision_cone_gradient');
        visionSprite.setOrigin(0, 0.5); 
        visionSprite.setBlendMode(Phaser.BlendModes.SCREEN);
        visionSprite.setDepth(14);
        visionSprite.setVisible(false);
        drone.setData('visionSprite', visionSprite);

        let droneSpeed = this.settings.droneSpeed;
        if (index > 0) droneSpeed = droneSpeed * 0.75; 

        drone.setData({
            id: index,
            baseSpeed: droneSpeed, 
            currentSpeed: droneSpeed,
            state: 'BOOT',
            patrolTarget: null,
            scanTimer: 0,
            isScanning: false,
            stuckTimer: 0,
            startUpTimer: 0,
            alertTimer: 0,
            attackTimer: 0,
            nextFireDelay: 0, 
            fireTimer: 0,
            ambushTimer: 0,
            stunTimer: 0,
            isLightOn: false,
            lightTimer: 0,
            frameOffset: index % 3 
        });

        this.assignNewPatrolPoint(drone);
    }

    public stunDrone(drone: any, sourceX: number, sourceY: number) {
        if (!drone.active || this.isShutdown) return;
        drone.setData('state', 'STUNNED');
        drone.setData('stunTimer', 0);
        
        const light = drone.getData('light');
        if (light) light.setVisible(false);
        const glow = drone.getData('glow');
        if (glow) glow.setVisible(false);
        
        const visionSprite = drone.getData('visionSprite');
        if(visionSprite) visionSprite.setVisible(false);
        drone.setTint(0x00ffff); 
        const angle = Phaser.Math.Angle.Between(sourceX, sourceY, drone.x, drone.y);
        const force = 400;
        drone.setImmovable(false); 
        drone.body.stop();
        drone.setVelocity(Math.cos(angle) * force, Math.sin(angle) * force);
        this.scene.tweens.add({ targets: drone, x: '+=5', y: '+=5', duration: 50, yoyo: true, repeat: 15 });
        this.sharedSmokeEmitter.explode(8, drone.x, drone.y);
    }

    public update(time: number, delta: number, player: any, isGameOver: boolean) {
        if (this.isShutdown || isGameOver) {
            if (!this.isShutdown) {
                this.isShutdown = true;
                this.stopAllSounds(); 
            }
            return;
        }

        this.frameCount++;
        this.scanLineGraphics.clear();
        
        let alertingDrone: any = null;
        let anyDroneAttacking = false;
        
        const drones = this.group.getChildren();
        for (const drone of drones) {
            if (drone.active) {
                const state = drone.getData('state');
                if (state === 'ATTACK') anyDroneAttacking = true;
                if (state === 'ATTACK' || (state === 'ALERT' && drone.getData('alertTimer') > 100)) {
                    if (!alertingDrone) alertingDrone = drone;
                }

                this.updateIndividualDrone(drone, time, delta, player);
                
                const visionSprite = drone.getData('visionSprite');
                if (visionSprite) visionSprite.setPosition(drone.x, drone.y);
                const light = drone.getData('light');
                if (light) { light.x = drone.x; light.y = drone.y; }
                const glow = drone.getData('glow');
                if (glow) { glow.x = drone.x; glow.y = drone.y; }
            }
        }
        
        this.updateSwarmSound(anyDroneAttacking);

        if (alertingDrone) this.notifySwarm(alertingDrone, player.x, player.y);
    }
    
    private updateSwarmSound(isCurrentlyAttacking: boolean) {
        if (!this.swarmAttackSound || this.isShutdown) return;

        if (isCurrentlyAttacking && !this.isSwarmAttacking) {
            this.isSwarmAttacking = true;
            this.scene.tweens.killTweensOf(this.swarmAttackSound);
            if (!this.swarmAttackSound.isPlaying) this.swarmAttackSound.play();
            this.scene.tweens.add({ targets: this.swarmAttackSound, volume: 0.5, duration: 500, ease: 'Sine.easeIn' });
        } 
        else if (!isCurrentlyAttacking && this.isSwarmAttacking) {
            this.isSwarmAttacking = false;
            this.scene.tweens.killTweensOf(this.swarmAttackSound);
            this.scene.tweens.add({
                targets: this.swarmAttackSound, volume: 0, duration: 1500, ease: 'Sine.easeOut',
                onComplete: () => {
                    if (this.swarmAttackSound && !this.isSwarmAttacking) this.swarmAttackSound.stop();
                }
            });
        }
    }

    public stopAllSounds() {
        if (!this.group) return;
        this.isShutdown = true;
        if (this.swarmAttackSound) {
            this.scene.tweens.killTweensOf(this.swarmAttackSound);
            this.swarmAttackSound.stop();
        }
        this.group.children.iterate((drone: any) => {
            const light = drone.getData('light'); if(light) light.setVisible(false);
            const glow = drone.getData('glow'); if(glow) glow.setVisible(false);
        });
    }

    private notifySwarm(sourceDrone: any, targetX: number, targetY: number) {
        if (this.isShutdown) return;
        if (this.frameCount % 5 !== 0) return;

        this.group.children.iterate((drone: any) => {
            if (drone !== sourceDrone && drone.active && drone.getData('state') !== 'STUNNED') {
                const state = drone.getData('state');
                if (state === 'PATROL') {
                    drone.setData('state', 'ALERT');
                    drone.setData('alertTimer', 600); 
                    drone.setTint(0xffaa00);
                    drone.setVelocity(0, 0);
                    this.playSoundSafe('drone_detect', { volume: 0.3 });
                    this.rotateDroneTowards(drone, targetX, targetY - 40, 0.1);
                }
            }
        });
    }

    private updateIndividualDrone(drone: any, time: number, delta: number, player: any) {
        if (this.isShutdown) return;

        let state = drone.getData('state');

        if (state === 'STUNNED') {
            let timer = drone.getData('stunTimer') + delta;
            drone.setData('stunTimer', timer);
            drone.body.velocity.x *= 0.95;
            drone.body.velocity.y *= 0.95;
            drone.rotation += 0.2; 
            
            if (this.frameCount % 10 === 0) {
                 if (Math.random() > 0.8) drone.setTint(0xffffff); else drone.setTint(0x00ffff);
            }

            if (timer > 2000) { 
                drone.setData('state', 'ALERT'); 
                drone.setData('alertTimer', 500);
                drone.setImmovable(true); 
                drone.setVelocity(0,0);
                drone.setRotation(0);
                drone.setTint(0xffaa00);
                drone.setAlpha(1);
            }
            const visionSprite = drone.getData('visionSprite');
            if (visionSprite) visionSprite.setVisible(false);
            return;
        }

        if (state === 'BOOT') {
            let timer = drone.getData('startUpTimer') + delta;
            drone.setData('startUpTimer', timer);
            if (timer > 2000 + (Math.random() * 1000)) {
                drone.setData('state', 'PATROL');
                drone.clearTint();
                drone.setData('isLightOn', true);
            }
            return;
        }

        if (this.settings.ambushMode && drone.getData('id') === 0 && state === 'PATROL') {
            if (this.frameCount % 60 === 0 && Phaser.Math.Between(0, 100) > 95) {
                drone.setCollideWorldBounds(false); 
                drone.setData('state', 'AMBUSH_OUT');
                drone.setData('ambushTimer', 0);
                drone.setData('isLightOn', false); 
                const exitPoint = new Phaser.Math.Vector2(drone.x, -100);
                drone.setData('patrolTarget', exitPoint);
            }
        }

        if (state === 'AMBUSH_OUT') {
             const target = drone.getData('patrolTarget');
             this.scene.physics.moveToObject(drone, target, 300); 
             if (drone.y < -50) {
                 drone.body.stop();
                 let timer = drone.getData('ambushTimer') + delta;
                 drone.setData('ambushTimer', timer);
                 if (timer > 2000) { 
                     drone.setData('state', 'AMBUSH_WARNING');
                     drone.setData('ambushTimer', 0);
                     const randX = Phaser.Math.Between(150, this.scene.scale.width - 150);
                     const randY = Phaser.Math.Between(150, this.scene.scale.height - 150);
                     drone.setPosition(randX, randY);
                     drone.setAlpha(0); 
                     drone.setData('isLightOn', true); 
                     if (this.scene.cache.audio.exists('alert')) this.scene.sound.play('alert', { volume: 0.6, rate: 0.8 });
                 }
             }
             const visionSprite = drone.getData('visionSprite');
             if(visionSprite) visionSprite.setVisible(false);
             return;
        }

        if (state === 'AMBUSH_WARNING') {
            let timer = drone.getData('ambushTimer') + delta;
            drone.setData('ambushTimer', timer);
            const visionSprite = drone.getData('visionSprite');
            this.updateDroneVision(drone, time); 
            if (visionSprite) {
                visionSprite.setVisible(true);
                visionSprite.setAlpha(0.2 + Math.sin(time * 0.02) * 0.15);
                visionSprite.setTint(0xff00ff); 
                visionSprite.setRotation(time * 0.01); 
            }
            if (timer > 1500) { 
                drone.setAlpha(1);
                drone.setCollideWorldBounds(true);
                if (this.scene.cache.audio.exists('warp_sound')) this.scene.sound.play('warp_sound', { volume: 0.5 });
                const isPlayerCaught = this.checkPlayerDetection(drone, player);
                if (isPlayerCaught) {
                    drone.setData('state', 'ATTACK');
                    drone.setData('attackTimer', 0);
                    drone.setData('nextFireDelay', Phaser.Math.Between(200, 600)); 
                    drone.setTint(0xff0000);
                } else {
                    drone.setData('state', 'PATROL');
                    drone.clearTint();
                    this.assignNewPatrolPoint(drone); 
                }
                drone.setData('isLightOn', true);
            }
            return;
        }

        this.updateDroneVision(drone, time);
        let patrolTarget = drone.getData('patrolTarget');
        if (!patrolTarget) return;

        let playerDetected = false;
        const frameOffset = drone.getData('frameOffset');
        
        if (state === 'ATTACK' || (this.frameCount + frameOffset) % 3 === 0) {
            playerDetected = this.checkPlayerDetection(drone, player);
            drone.setData('lastDetected', playerDetected);
        } else {
            playerDetected = drone.getData('lastDetected') || false;
        }

        if (state === 'ATTACK') {
            this.handleAttackState(drone, delta, playerDetected, player);
            return;
        }

        if (playerDetected) {
            drone.setData('isScanning', false);
            if (state !== 'ALERT') {
                drone.setData('state', 'ALERT');
                drone.setData('alertTimer', 0);
                drone.setTint(0xffaa00);
                this.playSoundSafe('drone_detect', { volume: 0.5 });
            } else {
                let alertT = drone.getData('alertTimer') + delta;
                drone.setData('alertTimer', alertT);
                this.rotateDroneTowards(drone, player.x, player.y - 40, 0.05);
                drone.setVelocity(0, 0);
                if (alertT > 800) { 
                    drone.setData('state', 'ATTACK');
                    drone.setData('attackTimer', 0);
                    drone.setData('nextFireDelay', Phaser.Math.Between(200, 500)); 
                    drone.setTint(0xff0000);
                    this.scene.cameras.main.shake(100, 0.005);
                }
            }
        } else {
            if (state === 'ALERT') {
                let alertT = drone.getData('alertTimer') - delta * 2;
                drone.setData('alertTimer', alertT);
                this.rotateDroneTowards(drone, player.x, player.y - 40, 0.05);
                if (alertT <= 0) {
                    drone.setData('state', 'PATROL');
                    drone.clearTint();
                }
            } else {
                this.handlePatrolState(drone, patrolTarget, time, delta);
            }
        }
    }

    private handlePatrolState(drone: any, target: any, time: number, delta: number) {
        drone.setRotation(0);
        drone.y += Math.sin(time / 400) * 0.15;

        const distSq = Phaser.Math.Distance.Squared(drone.x, drone.y, target.x, target.y);
        
        if (drone.getData('isScanning')) {
            drone.setVelocity(0, 0);
            let scanT = drone.getData('scanTimer') + delta;
            drone.setData('scanTimer', scanT);
            if (scanT > 2000) {
                drone.setData('isScanning', false);
                this.assignNewPatrolPoint(drone);
            }
            return;
        }

        if (distSq < 100) {
            drone.setVelocity(0, 0);
            drone.setData('isScanning', true);
            drone.setData('scanTimer', 0);
        } else {
            if (distSq > 900) {
                if (drone.body.speed < 5) { 
                    let stuckTimer = drone.getData('stuckTimer') + delta;
                    drone.setData('stuckTimer', stuckTimer); 
                    if (stuckTimer > 500) this.assignNewPatrolPoint(drone); 
                } else { 
                    drone.setData('stuckTimer', 0); 
                }
            }

            this.scene.physics.moveToObject(drone, target, drone.getData('currentSpeed'));
            
            if (drone.body.velocity.x > 10) {
                drone.setFlipX(false);
            } else if (drone.body.velocity.x < -10) {
                drone.setFlipX(true);
            }
        }
    }

    private updateDroneVision(drone: any, time: number) {
        let isLightOn = drone.getData('isLightOn');
        let state = drone.getData('state');
        let isScanning = drone.getData('isScanning');

        let lightTimer = drone.getData('lightTimer') + 1;
        drone.setData('lightTimer', lightTimer);

        if (state === 'PATROL') {
             if (isLightOn && lightTimer > 300 && Phaser.Math.Between(0, 100) > 99) {
                 isLightOn = false; drone.setData('lightTimer', 0);
             } else if (!isLightOn && lightTimer > 10) {
                 isLightOn = true; drone.setData('lightTimer', 0);
             }
        } else {
             isLightOn = true;
        }
        drone.setData('isLightOn', isLightOn);

        if (!isLightOn) {
            const visionSprite = drone.getData('visionSprite');
            if (visionSprite) visionSprite.setVisible(false);
            const light = drone.getData('light');
            if (light) light.setVisible(false);
            const glow = drone.getData('glow');
            if (glow) glow.setVisible(false);
            return;
        }

        const colorHex = (state === 'ATTACK') ? 0xff0000 : (state === 'ALERT' ? 0xffa500 : 0xffffaa);
        const light = drone.getData('light');
        const glow = drone.getData('glow');
        
        let sizeMultiplier = 0.6;
        let intensityMultiplier = 1.0; 

        if (state === 'ALERT') {
            const alertProgress = Phaser.Math.Clamp(drone.getData('alertTimer') / 800, 0, 1);
            sizeMultiplier = Phaser.Math.Linear(0.6, 1.4, alertProgress);
            intensityMultiplier = Phaser.Math.Linear(1.0, 1.6, alertProgress);
        } else if (state === 'ATTACK') {
            sizeMultiplier = 1.4;
            intensityMultiplier = 1.6;
        }

        if (light) { 
            light.setVisible(true); 
            light.setColor(colorHex); 
            light.radius = 350 * sizeMultiplier;
            light.intensity = 3.5 * intensityMultiplier;
        }
        if (glow) { 
            glow.setVisible(true); 
            glow.setTint(colorHex); 
            glow.setScale(0.8 * sizeMultiplier);
        }

        const visionSprite = drone.getData('visionSprite');
        if (!visionSprite) return;
        
        visionSprite.setVisible(true);
        
        let baseAngle = drone.rotation; 
        if (drone.flipX) baseAngle = Math.PI; 

        let scanOffset = 0;

        if (state === 'PATROL') {
            if (isScanning) scanOffset = Math.sin(time * 0.002) * 0.5; 
            else scanOffset = (drone.flipX ? -0.2 : 0.2) + Math.sin(time * 0.005) * 0.05;
        }
        
        const currentAngle = baseAngle + scanOffset;
        let detectionRange = this.settings.detectionRange; 
        let finalLength = this.coneLength * detectionRange;
        const breath = (this.frameCount % 2 === 0) ? Math.sin(time * 0.005) * 10 : 0;
        const currentLength = (finalLength * sizeMultiplier) + breath;
        const currentWidthAngle = (state === 'ATTACK') ? this.coneAngleWidth * 0.6 : this.coneAngleWidth;
        
        const scaleX = currentLength / this.TEXTURE_BASE_LENGTH;
        const targetHalfWidth = currentLength * Math.tan(currentWidthAngle / 2);
        const scaleY = targetHalfWidth / this.TEXTURE_BASE_HALF_WIDTH;
        
        visionSprite.setScale(scaleX, scaleY).setRotation(currentAngle);
        
        let tint = 0xffffff; let alpha = 0.8; 
        if (state === 'PATROL') { tint = 0x9966ff; alpha = 0.6 + Math.sin(time * 0.01) * 0.1; }
        else if (state === 'ALERT') { tint = 0xffa500; alpha = 0.8; }
        else if (state === 'ATTACK' || state === 'AMBUSH_WARNING') { tint = 0xff0000; alpha = 1.0; }
        
        visionSprite.setTint(tint).setAlpha(alpha);
        
        if (visionSprite.visible) {
            this.drawScanLines(drone, currentAngle, currentLength, currentWidthAngle, time, state);
        }
        
        const ex = drone.x; const ey = drone.y;
        const angle1 = currentAngle - (currentWidthAngle / 2);
        const angle2 = currentAngle + (currentWidthAngle / 2);
        
        this.visionTriangle.setTo(
            ex, ey, 
            ex + Math.cos(angle1) * currentLength, ey + Math.sin(angle1) * currentLength, 
            ex + Math.cos(angle2) * currentLength, ey + Math.sin(angle2) * currentLength
        );
    }

    private drawScanLines(drone: any, angle: number, length: number, widthAngle: number, time: number, state: string) {
        const scanColor = (state === 'ATTACK') ? 0xffaaaa : 0x00ffff;
        const scanAlpha = (state === 'PATROL') ? 0.2 : 0.4;
        this.scanLineGraphics.lineStyle(0.5, scanColor, scanAlpha);
        
        const lineCount = 5;
        const animSpeed = time * 0.05;

        for (let i = 0; i < lineCount; i++) {
            const progress = ((animSpeed + (i * 20)) % 100) / 100; // 0 to 1
            const lineX = length * progress;
            const halfWidthAtLine = lineX * Math.tan(widthAngle / 2);
            
            this.scanP1.setTo(lineX, -halfWidthAtLine).rotate(angle).add(drone);
            this.scanP2.setTo(lineX, halfWidthAtLine).rotate(angle).add(drone);

            this.scanLineGraphics.beginPath();
            this.scanLineGraphics.moveTo(this.scanP1.x, this.scanP1.y);
            this.scanLineGraphics.lineTo(this.scanP2.x, this.scanP2.y);
            this.scanLineGraphics.strokePath();
        }
    }

    private handleAttackState(drone: any, delta: number, playerVisible: boolean, player: any) {
        let attackT = drone.getData('attackTimer') + delta;
        drone.setData('attackTimer', attackT);
        
        this.rotateDroneTowards(drone, player.x, player.y - 40, 0.15);
        
        if (playerVisible) {
            if (this.frameCount % 2 === 0) {
                 this.applySwarmMovement(drone, player, 240);
            }
            
            let fireT = drone.getData('fireTimer') + delta;
            const nextDelay = drone.getData('nextFireDelay') || 400;
            
            if (fireT > nextDelay) { 
                this.fireBlasterBolt(drone, player); 
                drone.setData('fireTimer', 0);
                drone.setData('nextFireDelay', Phaser.Math.Between(200, 800));
            } else { 
                drone.setData('fireTimer', fireT); 
            }
        } else { 
            drone.body.velocity.x *= 0.95; 
            drone.body.velocity.y *= 0.95; 
        }
        
        if (attackT > 4000) { drone.setData('state', 'PATROL'); drone.clearTint(); this.assignNewPatrolPoint(drone); }
    }
    
    private applySwarmMovement(drone: any, target: any, speed: number) {
        const IDEAL_ATTACK_DISTANCE = 150;
        const IDEAL_ATTACK_DISTANCE_SQ = IDEAL_ATTACK_DISTANCE * IDEAL_ATTACK_DISTANCE;
        const SEPARATION_DISTANCE = 100;
        const SEPARATION_DIST_SQ = SEPARATION_DISTANCE * SEPARATION_DISTANCE;
        const SEPARATION_FORCE = 2.5;

        const targetPos = { x: target.x, y: target.y - 30 };
        const distanceToTargetSq = Phaser.Math.Distance.Squared(drone.x, drone.y, targetPos.x, targetPos.y);

        this.tempSeek.set(targetPos.x - drone.x, targetPos.y - drone.y);

        if (distanceToTargetSq < IDEAL_ATTACK_DISTANCE_SQ) {
            this.tempSeek.negate();
        }
        this.tempSeek.normalize();
    
        this.tempSep.set(0, 0);
        let neighborsCount = 0;
        const drones = this.group.getChildren();
        
        for(const other of drones) {
            if (other !== drone && other.active && other.getData('state') !== 'STUNNED') {
                const distSq = Phaser.Math.Distance.Squared(drone.x, drone.y, other.x, other.y);
                if (distSq > 0 && distSq < SEPARATION_DIST_SQ) {
                    this.tempPush.set(drone.x - other.x, drone.y - other.y).normalize();
                    this.tempPush.scale(1 / Math.sqrt(distSq)); 
                    this.tempSep.add(this.tempPush);
                    neighborsCount++;
                }
            }
        }
    
        if (neighborsCount > 0) {
            this.tempSep.normalize().scale(SEPARATION_FORCE);
            this.tempSeek.add(this.tempSep);
        }
    
        this.tempSeek.normalize();
        drone.setVelocity(this.tempSeek.x * speed, this.tempSeek.y * speed);
    }

    private fireBlasterBolt(drone: any, player: any) {
        const forwardOffset = 25; 
        this.tempVec.set(drone.flipX ? -forwardOffset : forwardOffset, 0);
        this.tempVec.rotate(drone.rotation);
        
        const startX = drone.x + this.tempVec.x;
        const startY = drone.y + this.tempVec.y;
        
        const jitterX = Phaser.Math.Between(-25, 25); 
        const jitterY = Phaser.Math.Between(-25, 25); 
        const targetX = player.x + jitterX;
        const targetY = (player.y - 40) + jitterY; 

        const angle = Phaser.Math.Angle.Between(startX, startY, targetX, targetY);

        const laser = this.laserProjectilesGroup.create(startX, startY, 'laser_bolt_tex');
        if (!laser) return;

        laser.setRotation(angle);
        laser.setScale(1.2, 0.4);
        laser.setBlendMode(Phaser.BlendModes.ADD);
        laser.setTint(0x00ffff);
        laser.body.setSize(laser.width * 0.8, laser.height * 0.5);

        const trail = this.scene.add.particles(0, 0, 'particle', {
            speed: { min: -50, max: 50 },
            scale: { start: 0.5, end: 0 },
            alpha: { start: 0.8, end: 0 },
            lifespan: 200,
            blendMode: 'ADD',
            tint: [0x00ffff, 0xff00ff],
            follow: laser
        });
        trail.setDepth(19);
        laser.setData('trail', trail);
        
        laser.on('destroy', () => {
            const t = laser.getData('trail');
            if (t) {
                t.stop();
                this.scene.time.delayedCall(300, () => t.destroy());
            }
        });

        this.scene.physics.velocityFromRotation(angle, this.settings.laserSpeed, laser.body.velocity);
        this.playSoundSafe('laser', { volume: 0.2, rate: Phaser.Math.FloatBetween(0.9, 1.1) });

        const recoilDist = 12; 
        const recoilX = -Math.cos(angle) * recoilDist;
        const recoilY = -Math.sin(angle) * recoilDist;
        this.scene.tweens.add({ targets: drone, x: drone.x + recoilX, y: drone.y + recoilY, duration: 60, yoyo: true, ease: 'Quad.easeOut' });

        this.scene.time.delayedCall(3000, () => { if (laser.active) laser.destroy(); });
    }

    public handleLaserImpact(laser: any) {
        if (!laser.active) return;
        this.impactEmitter.explode(10, laser.x, laser.y);
        this.playSoundSafe('short_circuit', { volume: 0.3, rate: 1.5 });
        laser.destroy();
    }

    public handlePlayerHit(laser: any, onDamage: (amount: number) => void) {
        if (!laser.active) return;
        this.impactEmitter.explode(25, laser.x, laser.y);
        onDamage(5);
        laser.destroy();
    }

    private playSoundSafe(key: string, config?: any) { 
        if (!this.isShutdown && this.scene.cache.audio.exists(key)) {
            this.scene.sound.play(key, config); 
        }
    }

    private assignNewPatrolPoint(drone: any) {
        if (this.isShutdown) return;

        const { width, height } = this.scene.scale;
        let randomX, randomY, dist, valid = false, attempts = 0;
        const uiZoneW = 250; const uiZoneH = 100;
        
        do {
          attempts++; 
          randomX = Phaser.Math.Between(60, width - 60); 
          randomY = Phaser.Math.Between(50, height - 100); 
          const isInUIZone = (randomX < uiZoneW && randomY < uiZoneH);
          dist = Phaser.Math.Distance.Between(drone.x, drone.y, randomX, randomY);
          if (!isInUIZone && dist > 150) valid = true;
        } while (!valid && attempts < 10);
        
        if (!valid) { randomX = width/2; randomY = height/2; }
        
        drone.setData('patrolTarget', new Phaser.Math.Vector2(randomX, randomY));
        
        const baseSpeed = drone.getData('baseSpeed') || 100;
        const speedVar = Phaser.Math.FloatBetween(0.8, 1.2);
        drone.setData('currentSpeed', baseSpeed * speedVar);

        drone.setData('scanTimer', 0);
        drone.setData('stuckTimer', 0);
        drone.setData('isScanning', false);

        const currentState = drone.getData('state');
        const combatStates = ['ATTACK', 'ALERT', 'BOOT', 'AMBUSH_OUT', 'AMBUSH_WARNING'];
        if (!combatStates.includes(currentState)) drone.setData('state', 'PATROL');
    }

    private rotateDroneTowards(drone: any, tx: number, ty: number, lerp: number) {
        const angle = Phaser.Math.Angle.Between(drone.x, drone.y, tx, ty);
        if (tx < drone.x) {
            drone.setFlipX(true);
            let targetR = Phaser.Math.Angle.Wrap(angle - Math.PI);
            targetR = Phaser.Math.Clamp(targetR, -0.8, 0.8);
            drone.rotation = Phaser.Math.Linear(drone.rotation, targetR, lerp);
        } else {
            drone.setFlipX(false);
            let targetR = angle;
            targetR = Phaser.Math.Clamp(targetR, -0.8, 0.8);
            drone.rotation = Phaser.Math.Linear(drone.rotation, targetR, lerp);
        }
    }

    private checkPlayerDetection(drone: any, player: any): boolean {
        if (!drone.getData('isLightOn') || this.isShutdown) return false;
        
        const distSq = Phaser.Math.Distance.Squared(drone.x, drone.y, player.x, player.y - 40);
        if (distSq > 160000) return false;

        let seenByCone = false;
        const points = [{x: player.x, y: player.y}, {x: player.x, y: player.y - 40}, {x: player.x, y: player.y - 80}];
        for(const p of points) { 
            if (Phaser.Geom.Triangle.Contains(this.visionTriangle, p.x, p.y)) { 
                seenByCone = true; 
                break; 
            } 
        }
        
        const seenByProx = distSq < 4900;
        return seenByCone || seenByProx;
    }

    public isPlayerUnderAttack(): boolean {
        if (this.isShutdown) return false;
        const drones = this.group.getChildren();
        for (const drone of drones) {
            if (drone.active && drone.getData('state') === 'ATTACK') {
                return true;
            }
        }
        return false;
    }
}
