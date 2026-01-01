import React, { useEffect, useRef } from 'react';
import { Phaser } from '../types';
import gameConfig from '../game/main';
import PlayScene from '../game/scenes/PlayScene';
import PauseScene from '../game/scenes/PauseScene';
import WarpScene from '../game/scenes/WarpScene'; // Import nouvelle scène

interface PhaserGameProps {
  onQuit: () => void;
  difficultyConfig: any;
  isMuted: boolean; 
  onToggleMute: () => void; 
}

const PhaserGame: React.FC<PhaserGameProps> = ({ onQuit, difficultyConfig, isMuted, onToggleMute }) => {
  const gameRef = useRef<any>(null);
  
  // Refs pour stocker les callbacks actuels.
  // Cela permet d'utiliser la dernière version des fonctions dans le jeu 
  // SANS avoir à remettre le jeu à zéro quand React fait un re-render.
  const onQuitRef = useRef(onQuit);
  const onToggleMuteRef = useRef(onToggleMute);

  // Mettre à jour les refs à chaque rendu
  useEffect(() => {
    onQuitRef.current = onQuit;
    onToggleMuteRef.current = onToggleMute;
  }, [onQuit, onToggleMute]);

  // Synchronisation de l'état mute React vers Phaser (Effet léger)
  useEffect(() => {
    if (gameRef.current && gameRef.current.sound) {
        gameRef.current.sound.mute = isMuted;
    }
  }, [isMuted]);

  // Initialisation du Jeu (Effet Lourd - Exécuté une seule fois au montage)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.Phaser && !gameRef.current) {
      
      console.log('Initializing Phaser Game with Difficulty:', difficultyConfig);

      const game = new window.Phaser.Game(gameConfig);
      gameRef.current = game;

      game.scene.add('PlayScene', PlayScene);
      game.scene.add('PauseScene', PauseScene);
      game.scene.add('WarpScene', WarpScene); // Ajout WarpScene

      // Applique le mute initial
      game.sound.mute = isMuted;

      game.scene.start('PlayScene', difficultyConfig);
      
      // Handlers qui utilisent les Refs (stable)
      const quitHandler = () => {
        setTimeout(() => {
            if (onQuitRef.current) onQuitRef.current();
        }, 100);
      };

      const muteHandler = () => {
          if (onToggleMuteRef.current) onToggleMuteRef.current();
      };

      game.events.on('QUIT_TO_MENU', quitHandler);
      game.events.on('TOGGLE_MUTE', muteHandler);
    }

    // Nettoyage lors du démontage du composant
    return () => {
      if (gameRef.current) {
        console.log('Destroying Phaser Game');
        try {
          const game = gameRef.current;
          
          if (game.sound) {
            game.sound.onBlur = () => {};
            game.sound.onFocus = () => {};
            game.sound.pauseOnBlur = false;
            game.sound.locked = false;
            game.sound.stopAll();
            game.sound.removeAllListeners();
            
            if (game.sound.context && game.sound.context.state === 'running') {
                try {
                    game.sound.context.suspend();
                } catch(e) { /* ignore */ }
            }
          }
          
          game.destroy(true); 
        } catch (error) {
          console.error('Error destroying Phaser game:', error);
        }
        gameRef.current = null;
      }
    };
    // IMPORTANT: Tableau de dépendances vide [] pour ne lancer qu'une seule fois.
    // difficultyConfig est stable car PhaserGame est démonté/remonté par App.tsx quand on quitte/relance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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