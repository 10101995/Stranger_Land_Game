

import React, { useEffect, useRef } from 'react';
import { Phaser } from '../types';
import gameConfig from '../game/main';
import PlayScene from '../game/scenes/PlayScene';
import PauseScene from '../game/scenes/PauseScene';
import WarpScene from '../game/scenes/WarpScene';
import PreloadScene from '../game/scenes/PreloadScene';

const MASTER_VOLUME = 0.4; // Global volume dampener

interface PhaserGameProps {
  onQuit: () => void;
  difficultyConfig: any;
  isMuted: boolean; 
  onToggleMute: () => void;
  onLoaded?: () => void;
  volume: number;
  onVolumeChange: (volume: number) => void;
}

const PhaserGame: React.FC<PhaserGameProps> = ({ onQuit, difficultyConfig, isMuted, onToggleMute, onLoaded, volume, onVolumeChange }) => {
  const gameRef = useRef<any>(null);
  
  const onQuitRef = useRef(onQuit);
  const onToggleMuteRef = useRef(onToggleMute);
  const onLoadedRef = useRef(onLoaded);
  const onVolumeChangeRef = useRef(onVolumeChange);

  useEffect(() => {
    onQuitRef.current = onQuit;
    onToggleMuteRef.current = onToggleMute;
    onLoadedRef.current = onLoaded;
    onVolumeChangeRef.current = onVolumeChange;
  }, [onQuit, onToggleMute, onLoaded, onVolumeChange]);

  useEffect(() => {
    if (gameRef.current && gameRef.current.sound) {
        gameRef.current.sound.mute = isMuted;
    }
  }, [isMuted]);

  useEffect(() => {
    if (gameRef.current && gameRef.current.sound) {
        gameRef.current.sound.volume = volume * MASTER_VOLUME;
        gameRef.current.registry.set('volume', volume);
    }
  }, [volume]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.Phaser && !gameRef.current) {
      
      const game = new window.Phaser.Game(gameConfig);
      gameRef.current = game;

      game.registry.set('initialDifficulty', difficultyConfig);
      game.registry.set('volume', volume); 

      game.scene.add('PreloadScene', PreloadScene);
      game.scene.add('PlayScene', PlayScene);
      game.scene.add('PauseScene', PauseScene);
      game.scene.add('WarpScene', WarpScene);

      game.sound.mute = isMuted;
      game.sound.volume = volume * MASTER_VOLUME;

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
      
      const volumeHandler = (newVolume: number) => {
          if (onVolumeChangeRef.current) onVolumeChangeRef.current(newVolume);
      };

      game.events.on('QUIT_TO_MENU', quitHandler);
      game.events.on('TOGGLE_MUTE', muteHandler);
      game.events.on('PHASER_READY', loadedHandler);
      game.events.on('CHANGE_VOLUME', volumeHandler);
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