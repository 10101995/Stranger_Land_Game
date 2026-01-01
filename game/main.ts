import { Phaser } from '../types';

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: '#050505', // Fond presque noir pour l'immersion
  input: {
    gamepad: true // SUPPORT MANETTE ACTIVÉ
  },
  scale: {
    mode: Phaser.Scale.FIT, 
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 800, 
    height: 450
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 600 },
      debug: false 
    }
  },
  // Activation explicite du support des lumières dynamiques
  render: {
      maxLights: 20
  },
  scene: [] 
};

export default config;