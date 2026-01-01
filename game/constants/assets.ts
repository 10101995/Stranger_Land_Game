// Ce fichier sert de registre central pour tous les liens d'assets.
// Cela permet de modifier la source des images sans toucher à la logique du jeu.

export const ASSETS = {
  ENVIRONMENT: {
    BG_MAIN: 'https://raw.githubusercontent.com/10101995/Stranger-land/refs/heads/main/bg-dark-attack-strange-world.png',
    BG_ENEMY_HUGE: 'https://raw.githubusercontent.com/10101995/Stranger-land/refs/heads/main/Big-Enemy.png',
    BG_LEVEL_1: 'https://picsum.photos/1280/720?grayscale&blur=2',
    BG_LEVEL_2: 'https://picsum.photos/1280/720?blur=4&grayscale', 
    BG_LEVEL_3: 'https://raw.githubusercontent.com/10101995/Stranger-land/refs/heads/main/Big-env2.png', 
    
    DECOR_HAUT_1: 'https://raw.githubusercontent.com/10101995/Stranger-land/refs/heads/main/Big-env2-up.png',
    DECOR_HAUT_2: 'https://raw.githubusercontent.com/10101995/Stranger-land/refs/heads/main/Big-env2.png',
    DECOR_BAS_1: 'https://raw.githubusercontent.com/10101995/Stranger-land/refs/heads/main/Big-env.png',
    DECOR_BAS_2: 'https://raw.githubusercontent.com/10101995/Stranger-land/refs/heads/main/Env3.png',
    PLATFORM: 'https://raw.githubusercontent.com/10101995/Stranger-land/refs/heads/main/Plateform.png',
  },
  GAMEPLAY: {
    PLAYER: 'https://raw.githubusercontent.com/10101995/Stranger-land/refs/heads/main/player.png',
    DRONE: 'https://raw.githubusercontent.com/10101995/Stranger-land/refs/heads/main/Enemy-1-flying-left.png',
    DRONE_VISION: 'https://raw.githubusercontent.com/10101995/Stranger-land/refs/heads/main/vision_cone.png',
    LASER: 'https://raw.githubusercontent.com/10101995/Stranger-land/refs/heads/main/lazer.png',
  },
  UI: {
    HEALTH_100: 'https://raw.githubusercontent.com/10101995/Stranger-land/refs/heads/main/health_100.png',
    HEALTH_80: 'https://raw.githubusercontent.com/10101995/Stranger-land/refs/heads/main/health_80.png',
    HEALTH_60: 'https://raw.githubusercontent.com/10101995/Stranger-land/refs/heads/main/health_60.png',
    HEALTH_40: 'https://raw.githubusercontent.com/10101995/Stranger-land/refs/heads/main/health_40.png',
    HEALTH_20: 'https://raw.githubusercontent.com/10101995/Stranger-land/refs/heads/main/health_20.png',
    HEALTH_0: 'https://raw.githubusercontent.com/10101995/Stranger-land/refs/heads/main/health_0.png',
  },
  AUDIO: {
    JUMP: 'https://raw.githubusercontent.com/10101995/Stranger-land/main/jump.wav',
    LASER: 'https://raw.githubusercontent.com/10101995/Stranger-land/main/drone-fire.mp3',
    ALERT: 'https://labs.phaser.io/assets/audio/SoundEffects/p-ping.mp3',
    DEATH: 'https://raw.githubusercontent.com/10101995/Stranger-land/main/explosion-player.mp3',
    CLICK: 'https://raw.githubusercontent.com/10101995/Stranger-land/main/hover-btn-game.mp3',
    PAUSE: 'https://raw.githubusercontent.com/10101995/Stranger-land/main/pause.mp3',
    GAME_OVER: 'https://raw.githubusercontent.com/10101995/Stranger-land/main/game-over.mp3',
    WARP: 'https://raw.githubusercontent.com/10101995/Stranger-land/main/warp-transition.mp3',
    VORTEX_OPEN: 'https://raw.githubusercontent.com/10101995/Stranger-land/main/vortex-open.mp3', 
    VORTEX_SUCK: 'https://raw.githubusercontent.com/10101995/Stranger-land/main/entrer-dans-vortex.mp3',
    GAMEPAD_CONNECT: 'https://raw.githubusercontent.com/10101995/Stranger-land/main/gamepad.mp3',

    MUSIC_INTRO: 'https://raw.githubusercontent.com/10101995/Stranger-land/main/in-game-sound-1.mp3',
    MUSIC_VORTEX: 'https://raw.githubusercontent.com/10101995/Stranger-land/main/vortex.mp3',
    DRONE_PATROL: 'https://raw.githubusercontent.com/10101995/Stranger-land/main/drone-patrol.mp3',
    EMP_READY: 'https://raw.githubusercontent.com/10101995/Stranger-land/main/autodefense-ready.mp3',
    EMP_BLAST: 'https://raw.githubusercontent.com/10101995/Stranger-land/main/autodefense.mp3',
    DRONE_DETECT: 'https://raw.githubusercontent.com/10101995/Stranger-land/main/drone-detection-1.mp3',
    DRONE_ATTACK: 'https://raw.githubusercontent.com/10101995/Stranger-land/main/drone-attack-1.mp3',
    BUTTON_OK: 'https://labs.phaser.io/assets/audio/SoundEffects/key.wav',
    SHORT_CIRCUIT: 'https://labs.phaser.io/assets/audio/SoundEffects/sparks.mp3' 
  }
};