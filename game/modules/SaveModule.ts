/**
 * MODULE DE SAUVEGARDE ET SCORE
 * -----------------------------
 * Ce module gère la persistance du MEILLEUR SCORE (High Score).
 * Le score de la session actuelle est géré via Phaser.Registry dans les scènes.
 */

export default class SaveModule {
    private highScore: number = 0;
    private readonly STORAGE_KEY = 'stranger_land_save_v1';

    constructor() {
        this.loadGame();
    }

    /**
     * Charge les données depuis le stockage local.
     */
    private loadGame() {
        try {
            const savedData = localStorage.getItem(this.STORAGE_KEY);
            if (savedData) {
                const parsed = JSON.parse(savedData);
                this.highScore = parsed.highScore || 0;
            }
        } catch (e) {
            console.warn('Erreur lors du chargement de la sauvegarde:', e);
        }
    }

    /**
     * Vérifie si le score actuel est un nouveau record et sauvegarde si nécessaire.
     * @param currentScore Le score total de la partie en cours
     */
    public checkAndSaveHighScore(currentScore: number) {
        if (currentScore > this.highScore) {
            this.highScore = currentScore;
            this.saveGame();
        }
    }

    private saveGame() {
        const data = {
            highScore: this.highScore,
            lastPlayed: new Date().toISOString()
        };
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    }

    public getHighScore(): number {
        return this.highScore;
    }
}