import { Phaser } from '../../types';
import { ASSETS } from '../constants/assets';

/**
 * MODULE DE SANTÉ
 * ---------------
 * Gère :
 * 1. La valeur de vie du joueur.
 * 2. L'affichage de la barre de vie (UI).
 * 3. Les effets visuels de dégâts (Particules, Clignotement).
 * 4. La détection de la mort.
 */
export default class HealthModule {
    private scene: any;
    private maxHealth: number = 100;
    private currentHealth: number = 100;
    
    // Éléments UI et VFX
    private healthUI: any;
    private damageEmitter: any;
    private explosionManager: any;

    constructor(scene: any, maxHealth: number = 100) {
        this.scene = scene;
        this.maxHealth = maxHealth;
        this.currentHealth = maxHealth;
    }

    /**
     * Initialise les graphismes et les systèmes de particules.
     */
    public create(uiContainer?: any) {
        // Création des textures de santé si elles n'existent pas (Fallback)
        this.createFallbackHealthTextures();

        // UI : Image de la barre de vie
        this.healthUI = this.scene.add.image(20, 25, 'health_100')
            .setOrigin(0, 0)
            .setScrollFactor(0)
            .setDepth(100)
            .setScale(0.4);
            
        // Si un container UI est fourni (nouvelle archi camera), on ajoute dedans
        if (uiContainer) {
            uiContainer.add(this.healthUI);
        }

        // VFX : Particules de fumée quand la santé est basse
        this.damageEmitter = this.scene.add.particles(0, 0, 'particle', {
            speed: { min: 10, max: 50 },
            angle: { min: 200, max: 340 }, 
            scale: { start: 2, end: 0 },
            alpha: { start: 0.8, end: 0 },
            lifespan: 800,
            frequency: 100,
            gravityY: -50,
            tint: [0xaaaaaa, 0x888888, 0x00ff00, 0xffff00], 
            blendMode: 'NORMAL',
            emitting: false 
        });
        this.damageEmitter.setDepth(11);

        // VFX : Explosion à la mort
        this.explosionManager = this.scene.add.particles(0, 0, 'particle', {
            lifespan: 1000,
            speed: { min: 100, max: 400 },
            scale: { start: 2, end: 0 },
            gravityY: 300,
            rotate: { start: 0, end: 360 },
            tint: [0x3ddc84, 0xffffff, 0x000000], 
            emitting: false
        });
        this.explosionManager.setDepth(20);
    }

    /**
     * Applique des dégâts au joueur.
     * @param amount Quantité de dégâts
     * @param playerSprite Sprite du joueur pour les effets visuels
     * @returns True si le joueur est mort, False sinon.
     */
    public takeDamage(amount: number, playerSprite: any): boolean {
        if (this.currentHealth <= 0) return true;

        this.currentHealth -= amount;
        if (this.currentHealth < 0) this.currentHealth = 0;
        
        this.updateHealthUI();
        
        // Feedback visuel : Rouge clignotant
        if (playerSprite) {
            playerSprite.setTint(0xff00ff); 
            this.scene.time.delayedCall(100, () => playerSprite.clearTint());
        }

        // Activation de la fumée si santé critique (< 50%)
        if (this.currentHealth <= 50) {
            if (!this.damageEmitter.emitting) {
                // On attache l'émetteur au joueur
                this.damageEmitter.start();
                this.damageEmitter.startFollow(playerSprite, 0, -40);
            }
        }

        return this.currentHealth <= 0;
    }

    public triggerDeathEffect(x: number, y: number) {
        this.damageEmitter.stop();
        this.explosionManager.explode(100, x, y - 40);
    }

    /**
     * Met à jour l'affichage de la barre de vie en fonction des points actuels.
     */
    private updateHealthUI() {
        let k = 'health_0';
        if (this.currentHealth >= 100) k = 'health_100';
        else if (this.currentHealth >= 80) k = 'health_80';
        else if (this.currentHealth >= 60) k = 'health_60';
        else if (this.currentHealth >= 40) k = 'health_40';
        else if (this.currentHealth >= 20) k = 'health_20';
        
        if (this.healthUI) this.healthUI.setTexture(k);
    }

    /**
     * Génère des textures de couleur unie si les images ne sont pas chargées.
     */
    private createFallbackHealthTextures() {
        const healthStates = [
            { key: 'health_100', color: 0x10b981 }, { key: 'health_80', color: 0x84cc16 },  
            { key: 'health_60', color: 0xfacc15 }, { key: 'health_40', color: 0xfb923c },  
            { key: 'health_20', color: 0xef4444 }, { key: 'health_0', color: 0x000000 }    
        ];
        healthStates.forEach(state => {
            if (!this.scene.textures.exists(state.key)) {
                const graphics = this.scene.make.graphics({ x: 0, y: 0, add: false });
                graphics.fillStyle(state.color);
                graphics.fillRect(0, 0, 200, 40);
                graphics.generateTexture(state.key, 200, 40);
            }
        });
    }

    public isDead(): boolean {
        return this.currentHealth <= 0;
    }

    public getCurrentHealth(): number {
        return this.currentHealth;
    }
}