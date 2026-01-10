
import { Phaser } from '../../types';
import { ASSETS } from '../constants/assets';
import { DesignSystem } from '../utils/DesignSystem';

export default class PauseScene extends Phaser.Scene {
  private muteButtonText: any;
  private controlsContainer: any;
  private volumeSlider: any;
  
  private menuButtons: any[] = [];
  private selectedButtonIndex: number = 0;
  private cursors: any;
  private enterKey: any;

  constructor() {
    super({ key: 'PauseScene' });
  }

  preload() {
    // Les sons sont déjà chargés par PlayScene lors du lancement du jeu
  }

  private playSoundSafe(key: string, config?: any) {
    if (this.cache.audio.exists(key)) {
      this.sound.play(key, config);
    }
  }

  create() {
    const { width, height } = this.scale;
    
    this.input.setDefaultCursor('none');

    this.menuButtons = [];
    this.selectedButtonIndex = 0;

    this.add.rectangle(width / 2, height / 2, width, height, DesignSystem.COLORS.HEX.BLACK, 0.85);
    
    const title = this.add.text(width / 2, height * 0.15, 'PAUSE', DesignSystem.getTitleStyle(DesignSystem.COLORS.PRIMARY)).setOrigin(0.5);
    title.resetPipeline(); 

    const startY = height * 0.35;
    const gap = 65;

    const btnResume = this.createMenuButton(width / 2, startY, 'RESUME', () => this.resumeGame());
    this.menuButtons.push(btnResume);
    
    const btnControls = this.createMenuButton(width / 2, startY + gap, 'CONTROLS', () => this.toggleControls());
    this.menuButtons.push(btnControls);
    
    this.createVolumeSlider(width / 2, startY + gap * 2);

    const initialMuteText = this.sound.mute ? 'SOUND: OFF' : 'SOUND: ON';
    this.muteButtonText = this.createMenuButton(width / 2, startY + gap * 3, initialMuteText, () => this.toggleMuteFromMenu());
    this.menuButtons.push(this.muteButtonText);

    const btnQuit = this.createMenuButton(width / 2, startY + gap * 4, 'QUIT', () => this.quitGame());
    this.menuButtons.push(btnQuit);

    this.createControlsPanel(width, height);
    
    this.cursors = this.input.keyboard.createCursorKeys();
    this.enterKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    
    this.highlightSelectedButton();
  }
  
  update() {
      if (Phaser.Input.Keyboard.JustDown(this.cursors.up)) {
          this.changeSelection(-1);
      } else if (Phaser.Input.Keyboard.JustDown(this.cursors.down)) {
          this.changeSelection(1);
      } else if (Phaser.Input.Keyboard.JustDown(this.enterKey) || Phaser.Input.Keyboard.JustDown(this.cursors.space)) {
          this.triggerSelection();
      }

      const selectedItem = this.menuButtons[this.selectedButtonIndex];
      if (selectedItem && selectedItem.getData('type') === 'slider') {
          let volumeChanged = false;
          let currentVolume = this.registry.get('volume') ?? 0.5;
          
          let moveLeft = this.input.keyboard.checkDown(this.cursors.left, 100);
          let moveRight = this.input.keyboard.checkDown(this.cursors.right, 100);

          if (this.input.gamepad && this.input.gamepad.total > 0) {
            const pad = this.input.gamepad.getPad(0);
            if (pad && pad.isConnected()) {
              if (pad.left || pad.axes[0].getValue() < -0.5) moveLeft = true;
              if (pad.right || pad.axes[0].getValue() > 0.5) moveRight = true;
            }
          }

          if (moveLeft) {
              currentVolume = Math.max(0, currentVolume - 0.05);
              volumeChanged = true;
          } else if (moveRight) {
              currentVolume = Math.min(1, currentVolume + 0.05);
              volumeChanged = true;
          }

          if (volumeChanged) {
              this.registry.set('volume', currentVolume);
              this.game.events.emit('CHANGE_VOLUME', currentVolume);
              selectedItem.getData('update')(currentVolume);
              this.playSoundSafe('click', { volume: Math.max(0.05, currentVolume * 0.2), rate: 1 + currentVolume });
          }
      }
      
      if (Phaser.Input.Keyboard.JustDown(this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC))) {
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
      this.menuButtons.forEach((item, index) => {
          const isSelected = index === this.selectedButtonIndex;

          if (item.getData('type') === 'slider') {
              const icon = item.getAt(0);
              const bgBar = item.getAt(1);
              if (isSelected) {
                  icon.setTint(DesignSystem.COLORS.HEX.PRIMARY);
                  bgBar.lineStyle(2, DesignSystem.COLORS.HEX.PRIMARY);
                  item.setScale(DesignSystem.ANIM.BTN_SCALE);
              } else {
                  icon.clearTint();
                  bgBar.lineStyle(2, 0x666666);
                  item.setScale(1);
              }
              const currentVolume = this.registry.get('volume') ?? 0.5;
              item.getData('update')(currentVolume); // Redraw
          } else { // It's a button
              if (isSelected) {
                  item.setScale(DesignSystem.ANIM.BTN_SCALE);
                  item.setColor(DesignSystem.COLORS.PRIMARY);
                  item.setBackgroundColor(DesignSystem.COLORS.BTN_HOVER);
              } else {
                  item.setScale(1);
                  item.setColor(DesignSystem.COLORS.WHITE);
                  item.setBackgroundColor(DesignSystem.COLORS.BTN_BG);
              }
          }
      });
  }
  
  private triggerSelection() {
      const btn = this.menuButtons[this.selectedButtonIndex];
      if (btn && btn.getData('callback')) {
          btn.getData('callback')();
      }
  }

  private createMenuButton(x: number, y: number, text: string, callback: () => void) {
    const btn = this.add.text(x, y, text, DesignSystem.getButtonStyle(DesignSystem.COLORS.WHITE))
        .setOrigin(0.5);
    btn.resetPipeline();
    btn.setData('callback', callback);
    return btn;
  }
  
  private createVolumeSlider(x: number, y: number) {
    const container = this.add.container(x, y);

    const barWidth = 200;
    const barHeight = 16;
    const barX = 0; // Relative center of the bar in the container
    const iconX = barX - barWidth / 2 - 30; // Icon position
    const textX = barX + barWidth / 2 + 30; // Percentage text position

    const icon = this.add.image(iconX, 0, 'volume_icon').setOrigin(0.5, 0.5).setScale(0.07);
    
    const bgBar = this.add.graphics();
    const fillBar = this.add.graphics();
    const percentageText = this.add.text(textX, 0, '100%', { ...DesignSystem.TEXT_STYLES.CONTROL_TEXT, color: DesignSystem.COLORS.WHITE }).setOrigin(0.5);
    
    container.add([icon, bgBar, fillBar, percentageText]);
    container.setData('type', 'slider');
    container.setData('update', (volume: number) => {
        bgBar.clear();
        bgBar.fillStyle(0x111111);
        bgBar.fillRoundedRect(barX - barWidth / 2, -barHeight / 2, barWidth, barHeight, 8);
        bgBar.lineStyle(2, container.scale === 1 ? 0x666666 : DesignSystem.COLORS.HEX.PRIMARY);
        bgBar.strokeRoundedRect(barX - barWidth / 2, -barHeight / 2, barWidth, barHeight, 8);

        fillBar.clear();
        fillBar.fillStyle(DesignSystem.COLORS.HEX.PRIMARY);
        const currentWidth = barWidth * volume;
        if (currentWidth > 0) {
             fillBar.fillRoundedRect(barX - barWidth / 2, -barHeight / 2, currentWidth, barHeight, 8);
        }
        percentageText.setText(`${Math.round(volume * 100)}%`);
    });

    const initialVolume = this.registry.get('volume') ?? 0.5;
    container.getData('update')(initialVolume);

    this.volumeSlider = container;
    this.menuButtons.push(this.volumeSlider);
  }

  resumeGame() {
    this.playSoundSafe('pause');
    const playScene = this.scene.get('PlayScene');
    if (playScene) {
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
      this.addControlText(0, 150, '[ESC TO CLOSE]', DesignSystem.TEXT_STYLES.CONTROL_TEXT);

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
  }

  addControlText(x: number, y: number, text: string, style: any, isTitle: boolean = false) {
      const t = this.add.text(x, y, text, style).setOrigin(0.5);
      t.resetPipeline(); 
      this.controlsContainer.add(t);
  }

  addControlIcon(x: number, y: number, type: string) {
      let text = '', w = 0;
      if (type === 'ARROWS') { text = '[←] [→]'; w = 100; }
      if (type === 'SPACE') { text = '[ SPACE ]'; w = 120; }
      if (type === 'SHIFT') { text = '[ SHIFT ]'; w = 100; }
      const bg = this.add.rectangle(x, y, w, 30, 0x333333).setStrokeStyle(1, 0x666666);
      const t = this.add.text(x, y, text, DesignSystem.TEXT_STYLES.CONTROL_KEY_TEXT).setOrigin(0.5);
      t.resetPipeline(); 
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
