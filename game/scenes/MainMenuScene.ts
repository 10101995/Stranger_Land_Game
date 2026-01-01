import { Phaser } from '../../types';
import { ASSETS } from '../constants/assets';

export default class MainMenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainMenuScene' });
  }

  preload() {
    this.load.image('bg_menu', ASSETS.ENVIRONMENT.BG_ENEMY_HUGE);
    this.load.audio('click', ASSETS.AUDIO.CLICK);
  }

  create() {
    const { width, height } = this.scale;

    // 1. FOND DU MENU
    const bg = this.add.image(width / 2, height / 2, 'bg_menu');
    bg.setDisplaySize(width, height);
    bg.setAlpha(0.6);

    // Titre
    this.add.text(width / 2, height * 0.2, 'STRANGER LAND', {
      fontSize: '64px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 6
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.3, 'MISSION SELECTION', {
      fontSize: '24px',
      color: '#10b981',
      letterSpacing: 2
    }).setOrigin(0.5);

    // 2. CRÉATION DES BOUTONS DE DIFFICULTÉ
    // Mise à jour des configurations selon le nouveau Game Design

    // FACILE : 1 Drone lent, Vision normale, Pas d'embuscade, 3 boutons à trouver
    this.createButton(width / 2, height * 0.5, 'EASY', 0x10b981, { 
      droneCount: 1, 
      droneSpeed: 100, 
      detectionRange: 1.0,
      ambushMode: false,
      buttonCount: 3
    });

    // NORMAL : 2 Drones rapides, Vision large, Pas d'embuscade, 4 boutons
    this.createButton(width / 2, height * 0.6, 'NORMAL', 0xfacc15, { 
      droneCount: 2, 
      droneSpeed: 160, 
      detectionRange: 1.4, // Vision plus sensible
      ambushMode: false,
      buttonCount: 4
    });

    // HARDCORE : 3 Drones très rapides, Vision très large, MODE EMBUSCADE, 5 boutons
    this.createButton(width / 2, height * 0.7, 'HARDCORE', 0xef4444, { 
      droneCount: 3, 
      droneSpeed: 220, 
      detectionRange: 1.6,
      ambushMode: true, // Active l'IA vicieuse
      buttonCount: 5
    });
  }

  createButton(x: number, y: number, label: string, color: number, difficultyData: any) {
    const container = this.add.container(x, y);

    const text = this.add.text(0, 0, label, {
      fontSize: '32px',
      color: '#ffffff',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    const hitArea = this.add.rectangle(0, 0, 300, 50, 0x000000, 0.01).setInteractive({ useHandCursor: true });
    
    container.add([hitArea, text]);

    // Hover Effects
    hitArea.on('pointerover', () => {
      text.setColor('#' + color.toString(16));
      text.setScale(1.2);
    });

    hitArea.on('pointerout', () => {
      text.setColor('#ffffff');
      text.setScale(1);
    });

    // Click & Transition
    hitArea.on('pointerdown', () => {
      this.sound.play('click');
      
      // IMPORTANT : Réinitialiser le score global dans le registre au début d'une nouvelle partie
      this.registry.set('score', 0);

      // Transition fluide vers le jeu
      this.cameras.main.fadeOut(500, 0, 0, 0);
      
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        // Lance la scène de jeu en passant les variables de configuration
        this.scene.start('PlayScene', difficultyData);
      });
    });
  }
}