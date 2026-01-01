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
        // Récupère les configurations du prochain niveau
        this.nextLevelData = data || { level: 1 }; // Fallback safe
        this.stars = []; // Reset du tableau
        this.speed = 0;
    }

    preload() {
        // Chargement sécurisé du son de warp
        this.load.audio('warp_sound', ASSETS.AUDIO.WARP);
    }

    // Méthode utilitaire pour jouer un son en toute sécurité
    // Fix: Using any instead of Phaser.Types.Sound.SoundConfig because Phaser is imported as a value from global declaration.
    private playSoundSafe(key: string, config?: any) {
        if (this.cache.audio.exists(key)) {
            this.sound.play(key, config);
        } else {
            console.warn(`[WarpScene] Audio key "${key}" missing from cache.`);
        }
    }

    create() {
        const { width, height } = this.scale;

        // 0. Transition entrante (Fade In depuis le noir)
        // Cela crée une continuité parfaite avec le Fade Out de PlayScene
        this.cameras.main.fadeIn(500, 0, 0, 0);

        // 1. Fond Noir
        this.add.rectangle(0, 0, width, height, 0x000000).setOrigin(0);

        // 2. Effet Sonore (SÉCURISÉ)
        this.playSoundSafe('warp_sound', { volume: 0.6 });

        // 3. Création du champ d'étoiles (Effet Spirale / Vortex)
        const centerX = width / 2;
        const centerY = height / 2;
        
        for (let i = 0; i < 300; i++) {
            const distance = Phaser.Math.Between(0, Math.max(width, height) / 1.5);
            const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
            
            const star = this.add.rectangle(
                centerX + Math.cos(angle) * distance,
                centerY + Math.sin(angle) * distance,
                2, 2, 0xffffff
            );
            
            // Stockage des données pour l'animation
            this.stars.push({
                obj: star,
                distance: distance,
                angle: angle,
                speed: Phaser.Math.FloatBetween(0.01, 0.03),
                z: Phaser.Math.FloatBetween(0.5, 2) // Profondeur simulée
            });
        }

        // 4. Texte Central
        const levelNum = this.nextLevelData.level || 1;
        this.add.text(width / 2, height / 2, `LEVEL ${levelNum}`, DesignSystem.TEXT_STYLES.WARP_TITLE).setOrigin(0.5).setDepth(10);

        this.add.text(width / 2, height / 2 + 50, 'DIMENSIONAL TRAVEL...', DesignSystem.TEXT_STYLES.WARP_SUBTITLE).setOrigin(0.5).setDepth(10);

        // 5. Transition vers le prochain niveau après 3 secondes
        this.time.delayedCall(3000, () => {
            this.cameras.main.fadeOut(500, 0, 0, 0);
            this.cameras.main.once('camerafadeoutcomplete', () => {
                this.scene.start('PlayScene', this.nextLevelData);
            });
        });

        // Augmentation progressive de la vitesse de rotation
        this.tweens.add({
            targets: this,
            speed: 0.05, // Vitesse angulaire max
            duration: 2000,
            ease: 'Expo.easeIn'
        });
    }

    update() {
        // Sécurité si la scène est détruite ou si pas d'étoiles
        if (!this.stars || this.stars.length === 0) return;

        const { width, height } = this.scale;
        const centerX = width / 2;
        const centerY = height / 2;

        // Animation Vortex (Rotation + Aspiration vers le centre)
        this.stars.forEach(star => {
            if (!star.obj) return; // Safety check

            // Rotation
            star.angle += star.speed + this.speed;
            
            // Aspiration lente vers le centre pour effet de profondeur
            star.distance -= (this.speed * 20) * star.z; 
            
            // Si trop près du centre, reset au bord
            if (star.distance < 10) {
                 star.distance = Math.max(width, height) / 1.5;
                 star.z = Phaser.Math.FloatBetween(0.5, 2);
            }

            // Calcul Position
            star.obj.x = centerX + Math.cos(star.angle) * star.distance;
            star.obj.y = centerY + Math.sin(star.angle) * star.distance;
            
            // Effet de trainée (Rotation) et Taille
            star.obj.rotation = star.angle;
            const size = 2 * star.z;
            star.obj.width = size + (this.speed * 100); // S'étire avec la vitesse
            star.obj.height = size;
            
            // Couleur basée sur la vitesse (Shift vers bleu/cyan)
            if (this.speed > 0.02) {
                star.obj.fillColor = DesignSystem.COLORS.HEX.SECONDARY;
            } else {
                star.obj.fillColor = DesignSystem.COLORS.HEX.WHITE;
            }
        });
    }
}