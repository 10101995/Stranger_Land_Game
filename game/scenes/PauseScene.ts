import { Phaser } from '../../types';
import { ASSETS } from '../constants/assets';
import { DesignSystem } from '../utils/DesignSystem';

export default class PauseScene extends Phaser.Scene {
  private muteButtonText: any;
  private controlsContainer: any;
  
  // Navigation Clavier
  private menuButtons: any[] = [];
  private selectedButtonIndex: number = 0;
  private cursors: any;
  private enterKey: any;

  constructor() {
    super({ key: 'PauseScene' });
  }

  preload() {
    this.load.audio('click', ASSETS.AUDIO.CLICK);
    this.load.audio('pause', ASSETS.AUDIO.PAUSE);
  }

  private playSoundSafe(key: string, config?: any) {
    if (this.cache.audio.exists(key)) {
      this.sound.play(key, config);
    }
  }

  create() {
    const { width, height } = this.scale;
    
    // RÉACTIVER LA SOURIS PENDANT LA PAUSE
    this.input.setDefaultCursor('default');

    this.menuButtons = [];
    this.selectedButtonIndex = 0;

    // Fond
    this.add.rectangle(width / 2, height / 2, width, height, DesignSystem.COLORS.HEX.BLACK, 0.85);
    
    // Titre
    const title = this.add.text(width / 2, height * 0.15, 'PAUSE', DesignSystem.getTitleStyle(DesignSystem.COLORS.PRIMARY)).setOrigin(0.5);
    title.resetPipeline(); // Sécurité éclairage

    // Menu
    const startY = height * 0.4;
    const gap = 70;

    const btnResume = this.createMenuButton(width / 2, startY, 'RESUME', () => this.resumeGame());
    this.menuButtons.push(btnResume);
    
    const btnControls = this.createMenuButton(width / 2, startY + gap, 'CONTROLS', () => this.toggleControls());
    this.menuButtons.push(btnControls);
    
    const initialMuteText = this.sound.mute ? 'SOUND: OFF' : 'SOUND: ON';
    this.muteButtonText = this.createMenuButton(width / 2, startY + gap * 2, initialMuteText, () => this.toggleMuteFromMenu());
    this.menuButtons.push(this.muteButtonText);

    const btnQuit = this.createMenuButton(width / 2, startY + gap * 3, 'QUIT', () => this.quitGame());
    this.menuButtons.push(btnQuit);

    this.createControlsPanel(width, height);
    
    // Setup Navigation Clavier
    this.cursors = this.input.keyboard.createCursorKeys();
    this.enterKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    
    // Initial Highlight
    this.highlightSelectedButton();
  }
  
  update() {
      // Navigation
      if (Phaser.Input.Keyboard.JustDown(this.cursors.up)) {
          this.changeSelection(-1);
      } else if (Phaser.Input.Keyboard.JustDown(this.cursors.down)) {
          this.changeSelection(1);
      } else if (Phaser.Input.Keyboard.JustDown(this.enterKey) || Phaser.Input.Keyboard.JustDown(this.cursors.space)) {
          this.triggerSelection();
      }
      
      // Echap pour reprendre (logique gérée par PlayScene pour l'ouverture, mais ici pour fermeture rapide)
      if (Phaser.Input.Keyboard.JustDown(this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC))) {
          // Si le panneau de contrôle est ouvert, le fermer
          if (this.controlsContainer && this.controlsContainer.visible) {
              this.toggleControls();
          } else {
              this.resumeGame();
          }
      }
  }
  
  private changeSelection(direction: number) {
      this.playSoundSafe('click', { volume: 0.3 });
      const len = this.menuButtons.length;
      this.selectedButtonIndex = (this.selectedButtonIndex + direction + len) % len;
      this.highlightSelectedButton();
  }
  
  private highlightSelectedButton() {
      this.menuButtons.forEach((btn, index) => {
          if (index === this.selectedButtonIndex) {
              btn.setScale(DesignSystem.ANIM.BTN_SCALE);
              btn.setColor(DesignSystem.COLORS.PRIMARY);
              btn.setBackgroundColor(DesignSystem.COLORS.BTN_HOVER);
          } else {
              btn.setScale(1);
              btn.setColor(DesignSystem.COLORS.WHITE);
              btn.setBackgroundColor(DesignSystem.COLORS.BTN_BG);
          }
      });
  }
  
  private triggerSelection() {
      const btn = this.menuButtons[this.selectedButtonIndex];
      if (btn) {
          btn.emit('pointerdown');
      }
  }

  private createMenuButton(x: number, y: number, text: string, callback: () => void) {
    const btn = this.add.text(x, y, text, DesignSystem.getButtonStyle(DesignSystem.COLORS.WHITE))
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

    // FIX GHOST TEXT : Empêche ce texte d'interagir avec Light2D de la PlayScene
    btn.resetPipeline();

    btn.on('pointerover', () => {
        // Synchroniser la sélection clavier avec la souris
        const idx = this.menuButtons.indexOf(btn);
        if (idx !== -1) {
            this.selectedButtonIndex = idx;
            this.highlightSelectedButton();
        }
    });
    
    btn.on('pointerdown', () => {
        this.playSoundSafe('click');
        callback();
    });

    return btn;
  }

  resumeGame() {
    this.playSoundSafe('pause');
    const playScene = this.scene.get('PlayScene');
    // MASQUER LA SOURIS AU RETOUR EN JEU
    if (playScene) {
        // @ts-ignore
        if (playScene.cameras.main.postFX) playScene.cameras.main.postFX.clear();
        playScene.input.setDefaultCursor('none');
    }
    this.scene.resume('PlayScene');
    this.scene.stop();
  }

  toggleControls() {
    const isVisible = !this.controlsContainer.visible;
    this.controlsContainer.setVisible(isVisible);
    if(isVisible) {
        this.controlsContainer.setAlpha(0);
        this.tweens.add({ targets: this.controlsContainer, alpha: 1, duration: 200 });
    }
  }

  createControlsPanel(width: number, height: number) {
      this.controlsContainer = this.add.container(width / 2, height / 2).setVisible(false).setDepth(200);
      const panelBg = this.add.rectangle(0, 0, 700, 350, 0x111111).setStrokeStyle(2, DesignSystem.COLORS.HEX.PRIMARY);
      this.controlsContainer.add(panelBg);

      this.addControlText(0, -150, 'MISSION CONFIG', DesignSystem.TEXT_STYLES.CONTROL_TITLE, true);
      this.addControlText(0, 150, '[CLICK TO CLOSE OR ESC]', DesignSystem.TEXT_STYLES.CONTROL_TEXT);

      const keyX = -180;
      this.addControlText(keyX, -100, 'KEYBOARD', { ...DesignSystem.TEXT_STYLES.CONTROL_TITLE, color: DesignSystem.COLORS.WHITE, fontSize: '18px' });
      this.addControlText(keyX, -60, 'Movement', DesignSystem.TEXT_STYLES.CONTROL_TEXT);
      this.addControlIcon(keyX, -30, 'ARROWS');
      this.addControlText(keyX, 10, 'Jump', DesignSystem.TEXT_STYLES.CONTROL_TEXT);
      this.addControlIcon(keyX, 40, 'SPACE');
      this.addControlText(keyX, 80, 'EMP / Action', DesignSystem.TEXT_STYLES.CONTROL_TEXT);
      this.addControlIcon(keyX, 110, 'SHIFT');

      const line = this.add.rectangle(0, 0, 2, 280, 0x333333);
      this.controlsContainer.add(line);

      const padX = 180;
      this.addControlText(padX, -100, 'GAMEPAD (PS4 / XBOX)', { ...DesignSystem.TEXT_STYLES.CONTROL_TITLE, color: DesignSystem.COLORS.WHITE, fontSize: '18px' });
      const graphics = this.add.graphics();
      this.controlsContainer.add(graphics);
      this.drawControllerSchematic(graphics, padX - 80, -40);

      panelBg.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.toggleControls());
  }

  addControlText(x: number, y: number, text: string, style: any, isTitle: boolean = false) {
      const t = this.add.text(x, y, text, style).setOrigin(0.5);
      t.resetPipeline(); // Fix ghost text
      this.controlsContainer.add(t);
  }

  addControlIcon(x: number, y: number, type: string) {
      let text = '', w = 0;
      if (type === 'ARROWS') { text = '[←] [→]'; w = 100; }
      if (type === 'SPACE') { text = '[ SPACE ]'; w = 120; }
      if (type === 'SHIFT') { text = '[ SHIFT ]'; w = 100; }
      const bg = this.add.rectangle(x, y, w, 30, 0x333333).setStrokeStyle(1, 0x666666);
      const t = this.add.text(x, y, text, DesignSystem.TEXT_STYLES.CONTROL_KEY_TEXT).setOrigin(0.5);
      t.resetPipeline(); // Fix ghost text
      this.controlsContainer.add([bg, t]);
  }

  drawControllerSchematic(g: any, x: number, y: number) {
      g.lineStyle(2, 0xffffff, 1);
      g.fillStyle(0x222222, 1);
      const width = 160, height = 90;
      g.fillRoundedRect(x, y, width, height, 20);
      g.strokeRoundedRect(x, y, width, height, 20);
      g.fillCircle(x + 20, y + height, 25);
      g.strokeCircle(x + 20, y + height, 25);
      g.fillCircle(x + width - 20, y + height, 25);
      g.strokeCircle(x + width - 20, y + height, 25);
      g.fillRoundedRect(x, y, width, height, 20);
  }

  toggleMuteFromMenu() {
      this.game.events.emit('TOGGLE_MUTE');
      const isNowMuted = !this.sound.mute; 
      this.muteButtonText.setText(isNowMuted ? 'SOUND: OFF' : 'SOUND: ON');
  }

  quitGame() {
    this.game.events.emit('QUIT_TO_MENU');
  }
}