
import { Phaser } from '../../types';
import { ASSETS } from '../constants/assets';
import { DesignSystem } from '../utils/DesignSystem';

/**
 * SCÈNE DE TRANSITION (WARP)
 * --------------------------
 * Affiche un effet visuel de voyage à grande vitesse entre deux niveaux.
 * Sert de "Loading Screen" dynamique et cool.
 */
export default class WarpScene extends Phaser.Scene {
    private nextLevelData: any;
    private stars: any[] = [];
    private speed: number = 0;

    constructor() {
        super({ key: 'WarpScene' });
    }

    init(data: any) {
        this.nextLevelData = data || { level: 1 };
        this.stars = [];
        this.speed = 0;
    }

    preload() {
        if (!this.cache.audio.exists('warp_sound')) {
            this.load.audio('warp_sound', ASSETS.AUDIO.WARP);
        }
    }

    private playSoundSafe(key: string, config?: any) {
        if (this.cache.audio.exists(key)) {
            this.sound.play(key, config);
        }
    }

    create() {
        const { width, height } = this.scale;

        // Transition entrante snappier
        this.cameras.main.fadeIn(400, 0, 0, 0);

        // Fond Noir
        this.add.rectangle(0, 0, width, height, 0x000000).setOrigin(0);

        // Effet Sonore
        this.playSoundSafe('warp_sound', { volume: 0.6 });

        // Création du champ d'étoiles
        const centerX = width / 2;
        const centerY = height / 2;
        
        for (let i = 0; i < 200; i++) { // Réduit pour perf
            const distance = Phaser.Math.Between(0, Math.max(width, height) / 1.5);
            const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
            
            const star = this.add.rectangle(
                centerX + Math.cos(angle) * distance,
                centerY + Math.sin(angle) * distance,
                2, 2, 0xffffff
            );
            
            this.stars.push({
                obj: star,
                distance: distance,
                angle: angle,
                speed: Phaser.Math.FloatBetween(0.01, 0.03),
                z: Phaser.Math.FloatBetween(0.5, 2)
            });
        }

        // Texte Central
        const levelNum = this.nextLevelData.level || 1;
        this.add.text(width / 2, height / 2, `LEVEL ${levelNum}`, DesignSystem.TEXT_STYLES.WARP_TITLE).setOrigin(0.5).setDepth(10);
        this.add.text(width / 2, height / 2 + 50, 'DIMENSIONAL TRAVEL...', DesignSystem.TEXT_STYLES.WARP_SUBTITLE).setOrigin(0.5).setDepth(10);

        // Transition vers le prochain niveau (Temps réduit pour snappiness)
        this.time.delayedCall(2200, () => {
            this.cameras.main.fadeOut(400, 0, 0, 0);
            this.cameras.main.once('camerafadeoutcomplete', () => {
                // S'assurer que les sons de Warp sont bien coupés avant de lancer PlayScene
                this.sound.stopByKey('warp_sound');
                this.scene.start('PlayScene', this.nextLevelData);
            });
        });

        this.tweens.add({
            targets: this,
            speed: 0.05,
            duration: 1500,
            ease: 'Expo.easeIn'
        });
    }

    update() {
        if (!this.stars || this.stars.length === 0) return;

        const { width, height } = this.scale;
        const centerX = width / 2;
        const centerY = height / 2;

        this.stars.forEach(star => {
            if (!star.obj) return;
            star.angle += star.speed + this.speed;
            star.distance -= (this.speed * 20) * star.z; 
            if (star.distance < 10) {
                 star.distance = Math.max(width, height) / 1.5;
                 star.z = Phaser.Math.FloatBetween(0.5, 2);
            }
            star.obj.x = centerX + Math.cos(star.angle) * star.distance;
            star.obj.y = centerY + Math.sin(star.angle) * star.distance;
            star.obj.rotation = star.angle;
            const size = 2 * star.z;
            star.obj.width = size + (this.speed * 100);
            star.obj.height = size;
            if (this.speed > 0.02) star.obj.fillColor = DesignSystem.COLORS.HEX.SECONDARY;
            else star.obj.fillColor = DesignSystem.COLORS.HEX.WHITE;
        });
    }
}
