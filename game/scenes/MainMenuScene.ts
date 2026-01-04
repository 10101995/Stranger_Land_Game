
import { Phaser } from '../../types';
import { ASSETS } from '../constants/assets';

export default class MainMenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainMenuScene' });
  }

  preload() {
    if (!this.textures.exists('bg_menu')) {
        this.load.image('bg_menu', ASSETS.ENVIRONMENT.BG_ENEMY_HUGE);
    }
    if (!this.cache.audio.exists('click')) {
        this.load.audio('click', ASSETS.AUDIO.CLICK);
    }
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

    // 2. BOUTONS
    this.createButton(width / 2, height * 0.5, 'EASY', 0x10b981, { 
      droneCount: 1, 
      droneSpeed: 100, 
      detectionRange: 1.0,
      ambushMode: false,
      buttonCount: 3
    });

    this.createButton(width / 2, height * 0.6, 'NORMAL', 0xfacc15, { 
      droneCount: 2, 
      droneSpeed: 160, 
      detectionRange: 1.4,
      ambushMode: false,
      buttonCount: 4
    });

    this.createButton(width / 2, height * 0.7, 'HARDCORE', 0xef4444, { 
      droneCount: 3, 
      droneSpeed: 220, 
      detectionRange: 1.6,
      ambushMode: true,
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

    hitArea.on('pointerover', () => {
      text.setColor('#' + color.toString(16));
      text.setScale(1.2);
    });

    hitArea.on('pointerout', () => {
      text.setColor('#ffffff');
      text.setScale(1);
    });

    hitArea.on('pointerdown', () => {
      if (this.cache.audio.exists('click')) this.sound.play('click');
      this.registry.set('score', 0);
      this.cameras.main.fadeOut(500, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.start('PlayScene', difficultyData);
      });
    });
  }
}
