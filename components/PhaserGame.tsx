
import React, { useEffect, useRef } from 'react';
import { Phaser } from '../types';
import gameConfig from '../game/main';
import PlayScene from '../game/scenes/PlayScene';
import PauseScene from '../game/scenes/PauseScene';
import WarpScene from '../game/scenes/WarpScene';
import PreloadScene from '../game/scenes/PreloadScene';

interface PhaserGameProps {
  onQuit: () => void;
  difficultyConfig: any;
  isMuted: boolean; 
  onToggleMute: () => void;
  onLoaded?: () => void; // Nouveau callback pour signaler la fin du vrai chargement
}

const PhaserGame: React.FC<PhaserGameProps> = ({ onQuit, difficultyConfig, isMuted, onToggleMute, onLoaded }) => {
  const gameRef = useRef<any>(null);
  
  const onQuitRef = useRef(onQuit);
  const onToggleMuteRef = useRef(onToggleMute);
  const onLoadedRef = useRef(onLoaded);

  useEffect(() => {
    onQuitRef.current = onQuit;
    onToggleMuteRef.current = onToggleMute;
    onLoadedRef.current = onLoaded;
  }, [onQuit, onToggleMute, onLoaded]);

  useEffect(() => {
    if (gameRef.current && gameRef.current.sound) {
        gameRef.current.sound.mute = isMuted;
    }
  }, [isMuted]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.Phaser && !gameRef.current) {
      
      const game = new window.Phaser.Game(gameConfig);
      gameRef.current = game;

      // Stocker la difficulté initiale dans le registry pour y accéder depuis PreloadScene
      game.registry.set('initialDifficulty', difficultyConfig);

      game.scene.add('PreloadScene', PreloadScene);
      game.scene.add('PlayScene', PlayScene);
      game.scene.add('PauseScene', PauseScene);
      game.scene.add('WarpScene', WarpScene);

      game.sound.mute = isMuted;

      // Commencer par la scène de chargement
      game.scene.start('PreloadScene');
      
      const quitHandler = () => {
        setTimeout(() => {
            if (onQuitRef.current) onQuitRef.current();
        }, 100);
      };

      const muteHandler = () => {
          if (onToggleMuteRef.current) onToggleMuteRef.current();
      };

      const loadedHandler = () => {
          if (onLoadedRef.current) onLoadedRef.current();
      };

      game.events.on('QUIT_TO_MENU', quitHandler);
      game.events.on('TOGGLE_MUTE', muteHandler);
      game.events.on('PHASER_READY', loadedHandler);
    }

    return () => {
      if (gameRef.current) {
        try {
          const game = gameRef.current;
          if (game.sound) {
            game.sound.stopAll();
          }
          game.destroy(true); 
        } catch (error) {
          console.error('Error destroying Phaser game:', error);
        }
        gameRef.current = null;
      }
    };
  }, []); 

  return (
    <div 
      id="game-container" 
      className="overflow-hidden bg-black"
      style={{ width: '100%', height: '100%' }}
    />
  );
};

export default PhaserGame;
