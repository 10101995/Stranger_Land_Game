
import React, { useState, useEffect, useRef, useCallback } from 'react';
import PhaserGame from './components/PhaserGame';
import { ASSETS } from './game/constants/assets';

// Configurations de difficulté
const DIFFICULTIES = {
  EASY: { 
    label: 'EASY',
    color: 'emerald', // Utilisé pour les classes tailwind dynamiques
    borderColor: 'border-emerald-500',
    textColor: 'text-emerald-500',
    bgHover: 'hover:bg-emerald-500',
    shadow: 'shadow-[0_0_15px_rgba(16,185,129,0.3)]',
    shadowHover: 'hover:shadow-[0_0_30px_rgba(16,185,129,0.6)]',
    // Ajout de vortexDuration : 5000ms (5s)
    config: { droneCount: 1, droneSpeed: 100, detectionRange: 1.0, ambushMode: false, buttonCount: 3, vortexDuration: 5000 }
  },
  NORMAL: { 
    label: 'NORMAL',
    color: 'yellow',
    borderColor: 'border-yellow-400',
    textColor: 'text-yellow-400',
    bgHover: 'hover:bg-yellow-400',
    shadow: 'shadow-[0_0_15px_rgba(250,204,21,0.3)]',
    shadowHover: 'hover:shadow-[0_0_30px_rgba(250,204,21,0.6)]',
    // Ajout de vortexDuration : 8000ms (8s)
    config: { droneCount: 2, droneSpeed: 160, detectionRange: 1.4, ambushMode: false, buttonCount: 4, vortexDuration: 8000 }
  },
  HARDCORE: { 
    label: 'HARDCORE',
    color: 'red',
    borderColor: 'border-red-500',
    textColor: 'text-red-500',
    bgHover: 'hover:bg-red-500',
    shadow: 'shadow-[0_0_15px_rgba(239,68,68,0.3)]',
    shadowHover: 'hover:shadow-[0_0_30px_rgba(239,68,68,0.6)]',
    // Ajout de vortexDuration : 10000ms (10s)
    config: { droneCount: 3, droneSpeed: 220, detectionRange: 1.6, ambushMode: true, buttonCount: 5, vortexDuration: 10000 }
  }
};

// Icônes SVG simples pour le son
const IconSpeakerWave = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
  </svg>
);

const IconSpeakerXMark = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 9.75 19.5 12m0 0 2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6 4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
  </svg>
);

const App: React.FC = () => {
  const [gameStarted, setGameStarted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showDifficultySelect, setShowDifficultySelect] = useState(false);
  const [selectedDifficulty, setSelectedDifficulty] = useState<any>(DIFFICULTIES.NORMAL.config);
  
  // Navigation Clavier State
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Gestion du Son
  const [isMuted, setIsMuted] = useState(() => {
    // Récupération de la préférence au chargement
    if (typeof window !== 'undefined') {
      return localStorage.getItem('stranger_land_muted') === 'true';
    }
    return false;
  });

  // Référence pour l'objet Audio HTML5 (hors Phaser)
  const introAudioRef = useRef<HTMLAudioElement | null>(null);
  // Référence pour l'intervalle de fade-out pour pouvoir le nettoyer
  const fadeIntervalRef = useRef<any>(null);

  // Fonction pour basculer le son (passée aussi à PhaserGame)
  const toggleMute = () => {
    const newState = !isMuted;
    setIsMuted(newState);
    localStorage.setItem('stranger_land_muted', String(newState));
  };

  // Synchronisation du mute avec l'audio HTML5
  useEffect(() => {
    if (introAudioRef.current) {
      introAudioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  // Gestion de la musique d'intro
  useEffect(() => {
    // Initialisation unique de l'audio
    if (!introAudioRef.current) {
      introAudioRef.current = new Audio(ASSETS.AUDIO.MUSIC_INTRO);
      introAudioRef.current.loop = true;
      introAudioRef.current.volume = 0.4;
      introAudioRef.current.muted = isMuted; // Applique l'état initial
    }

    // Nettoyage de l'intervalle précédent si changement d'état rapide
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
    }

    if (!gameStarted) {
      // SI LE JEU N'A PAS COMMENCÉ (Title Screen + Loading)
      if (introAudioRef.current) {
        introAudioRef.current.volume = 0.4;
        
        const playPromise = introAudioRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch((error) => {
            console.log("Autoplay bloqué par le navigateur (normal jusqu'à interaction utilisateur):", error);
          });
        }
      }
    } else {
      // SI LE JEU A COMMENCÉ : On arrête la musique avec un petit effet de fade-out
      if (introAudioRef.current) {
        fadeIntervalRef.current = setInterval(() => {
          if (introAudioRef.current && introAudioRef.current.volume > 0.05) {
            introAudioRef.current.volume -= 0.05;
          } else {
            if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
            introAudioRef.current?.pause();
            if (introAudioRef.current) introAudioRef.current.currentTime = 0;
          }
        }, 100);
      }
    }

    // Cleanup si le composant est démonté
    return () => {
       if (fadeIntervalRef.current) {
         clearInterval(fadeIntervalRef.current);
       }
    };
  }, [gameStarted]);

  // Etape 1: Clic sur Commencer -> Affiche le choix de difficulté
  const handleStartClick = useCallback(() => {
    // Son UI si non mute
    if (!isMuted) {
        const clickSound = new Audio(ASSETS.AUDIO.CLICK);
        clickSound.volume = 0.6;
        clickSound.play().catch(e => console.error("Erreur son click:", e));
    }

    // Débloque l'audio contexte si nécessaire
    if (introAudioRef.current && introAudioRef.current.paused) {
        introAudioRef.current.play().catch(e => console.error(e));
        introAudioRef.current.volume = 0.4;
    }

    setShowDifficultySelect(true);
    setSelectedIndex(0); // Reset selection pour le nouveau menu
  }, [isMuted]);

  // Etape 2: Choix de la difficulté -> Lance le chargement
  const handleDifficultySelect = useCallback((difficulty: any) => {
    if (!isMuted) {
        const clickSound = new Audio(ASSETS.AUDIO.CLICK);
        clickSound.volume = 0.6;
        clickSound.play().catch(e => console.error("Erreur son click:", e));
    }

    setSelectedDifficulty(difficulty.config);
    setIsLoading(true);
    
    // Délai de 3 secondes avant de lancer le jeu
    setTimeout(() => {
      setIsLoading(false);
      setGameStarted(true);
    }, 3000);
  }, [isMuted]);

  const handleQuitGame = () => {
      setGameStarted(false);
      setShowDifficultySelect(false);
      setIsLoading(false);
      setSelectedIndex(0);
  };

  const handleBackToTitle = useCallback(() => {
    if (!isMuted) {
       const clickSound = new Audio(ASSETS.AUDIO.CLICK);
       clickSound.volume = 0.6;
       clickSound.play().catch(() => {});
    }
    setShowDifficultySelect(false);
    setSelectedIndex(0);
  }, [isMuted]);

  // --- GESTION CLAVIER ---
  useEffect(() => {
    if (gameStarted || isLoading) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!showDifficultySelect) {
          // Sur l'écran titre, n'importe quelle touche lance le jeu
          handleStartClick();
          return;
      }

      if (e.key === 'ArrowUp') {
          e.preventDefault();
          setSelectedIndex(prev => Math.max(0, prev - 1));
          if (!isMuted) { const s = new Audio(ASSETS.AUDIO.CLICK); s.volume = 0.3; s.play().catch(()=>{}); }
      } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          const max = 3; // 3 diffs + back = 4 items (0-3)
          setSelectedIndex(prev => Math.min(max, prev + 1));
          if (!isMuted) { const s = new Audio(ASSETS.AUDIO.CLICK); s.volume = 0.3; s.play().catch(()=>{}); }
      } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const diffs = Object.values(DIFFICULTIES);
          if (selectedIndex < diffs.length) {
              handleDifficultySelect(diffs[selectedIndex]);
          } else {
              handleBackToTitle(); // Le dernier élément est "Retour"
          }
      } else if (e.key === 'Escape') {
          e.preventDefault();
          handleBackToTitle();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStarted, isLoading, showDifficultySelect, selectedIndex, handleStartClick, handleDifficultySelect, handleBackToTitle, isMuted]);


  return (
    <div className="flex flex-col h-screen w-full bg-neutral-900 text-white font-sans overflow-hidden">
      
      {/* CSS pour l'effet Glitch */}
      <style>{`
        .glitch {
          position: relative;
          color: white;
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          text-shadow: 0.05em 0 0 #00fffc, -0.03em -0.04em 0 #fc00ff,
            0.025em 0.04em 0 #fffc00;
          animation: glitch 725ms infinite;
        }

        .btn-glitch:hover, .btn-focused {
          animation: glitch 300ms infinite;
        }

        .glitch span {
          position: absolute;
          top: 0;
          left: 0;
        }
        
        .glow-text {
            text-shadow: 0 0 10px rgba(16, 185, 129, 0.7);
        }

        @keyframes glitch {
          0% { text-shadow: 0.05em 0 0 #00fffc, -0.03em -0.04em 0 #fc00ff, 0.025em 0.04em 0 #fffc00; }
          15% { text-shadow: 0.05em 0 0 #00fffc, -0.03em -0.04em 0 #fc00ff, 0.025em 0.04em 0 #fffc00; }
          16% { text-shadow: -0.05em -0.025em 0 #00fffc, 0.025em 0.035em 0 #fc00ff, -0.05em -0.05em 0 #fffc00; }
          49% { text-shadow: -0.05em -0.025em 0 #00fffc, 0.025em 0.035em 0 #fc00ff, -0.05em -0.05em 0 #fffc00; }
          50% { text-shadow: 0.05em 0.035em 0 #00fffc, 0.03em 0 0 #fc00ff, 0 -0.04em 0 #fffc00; }
          99% { text-shadow: 0.05em 0.035em 0 #00fffc, 0.03em 0 0 #fc00ff, 0 -0.04em 0 #fffc00; }
          100% { text-shadow: -0.05em 0 0 #00fffc, -0.025em -0.04em 0 #fc00ff, -0.04em -0.025em 0 #fffc00; }
        }

        /* Animation Fade Glitch pour l'arrière-plan */
        .bg-glitch-fade {
          animation: bg-glitch-entry 2.5s ease-out forwards;
        }

        @keyframes bg-glitch-entry {
          0% { opacity: 0; transform: scale(1.1) skewX(10deg); filter: brightness(3) hue-rotate(180deg); }
          5% { opacity: 0.1; transform: scale(1.05) skewX(-10deg); filter: brightness(1.5) hue-rotate(0deg); }
          10% { opacity: 0; }
          15% { opacity: 0.3; transform: scale(1.1) skewX(5deg); filter: contrast(150%); }
          20% { opacity: 0.2; transform: scale(1.05) skewX(0deg); }
          25% { opacity: 0.5; filter: brightness(2); }
          30% { opacity: 0.3; }
          40% { opacity: 0.6; filter: brightness(1); }
          100% { opacity: 0.6; transform: scale(1.05); }
        }
      `}</style>

      {/* BOUTON MUTE GLOBAL (Toujours visible) */}
      <div className="absolute top-4 right-4 z-50">
        <button
          onClick={(e) => {
             e.stopPropagation();
             toggleMute();
          }}
          className="p-3 rounded-full bg-black/50 border border-emerald-500/50 hover:bg-emerald-500/20 hover:border-emerald-500 text-emerald-400 transition-all shadow-lg backdrop-blur-sm"
          title={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? <IconSpeakerXMark /> : <IconSpeakerWave />}
        </button>
      </div>

      <main className="flex-grow relative flex items-center justify-center bg-black overflow-hidden" 
        onClick={() => {
            if(!gameStarted && introAudioRef.current && introAudioRef.current.paused) {
                introAudioRef.current.volume = 0.4;
                introAudioRef.current.play().catch(() => {});
            }
        }}
      >
        
        {/* Background Image Layer avec effet Fade Glitch */}
        {!gameStarted && (
          <div className="absolute inset-0 z-0">
            <img 
              src={ASSETS.ENVIRONMENT.BG_ENEMY_HUGE} 
              alt="Background" 
              className="w-full h-full object-cover bg-glitch-fade scale-105" 
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/10 to-black/90"></div>
          </div>
        )}

        {gameStarted ? (
          /* --- LE JEU --- */
          <div className="w-full h-full flex items-center justify-center bg-black">
             {/* On passe l'état mute et la fonction toggle au jeu Phaser */}
             <PhaserGame 
                onQuit={handleQuitGame} 
                difficultyConfig={selectedDifficulty} 
                isMuted={isMuted}
                onToggleMute={toggleMute}
             />
          </div>
        ) : isLoading ? (
          /* --- PAGE DE CHARGEMENT --- */
          <div className="relative z-10 flex flex-col items-center justify-center space-y-8 animate-pulse">
            <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            <h2 className="text-2xl font-bold tracking-widest text-emerald-400 uppercase">Synchronizing...</h2>
            
            <div className="bg-black/80 border border-emerald-500/30 p-6 rounded-lg max-w-lg text-center backdrop-blur-sm mt-8">
              <h3 className="text-emerald-500 font-bold mb-2 uppercase text-sm tracking-wider">Mission Instructions</h3>
              <p className="text-gray-300 text-lg">
                Activate mechanisms.<br/>
                Reach the Vortex.<br/>
                Avoid Drones.<br/>
              </p>
            </div>
          </div>
        ) : (
          /* --- ECRAN TITRE --- */
          <div className="relative z-10 flex flex-col items-center justify-center space-y-12 p-8 animate-fade-in w-full max-w-4xl">
             <div className="text-center">
               <h1 className="glitch text-6xl md:text-9xl font-black tracking-tighter text-white mb-4" data-text="STRANGER LAND">
                 STRANGER LAND
               </h1>
             </div>

            {!showDifficultySelect ? (
                /* --- "PRESS ANY KEY" --- */
                <div 
                    className="mt-12 animate-pulse cursor-pointer"
                    onClick={(e) => {
                        e.stopPropagation();
                        handleStartClick();
                    }}
                >
                    <p className="text-emerald-500 font-bold text-xl md:text-2xl tracking-[0.2em] uppercase glow-text">
                        Press any key to start
                    </p>
                </div>
            ) : (
                /* --- SELECTION DIFFICULTE --- */
                <div className="flex flex-col space-y-4 w-full max-w-md animate-fade-in-up">
                    <p className="text-center text-white/70 uppercase tracking-widest mb-2 font-bold text-sm">Protocol Selection</p>
                    
                    {Object.values(DIFFICULTIES).map((diff, index) => {
                        const isSelected = selectedIndex === index;
                        // On calcule la classe de fond "active" (ex: bg-emerald-500)
                        const activeBg = diff.textColor.replace('text-', 'bg-');

                        return (
                            <button
                                key={index}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleDifficultySelect(diff);
                                }}
                                onMouseEnter={() => setSelectedIndex(index)}
                                className={`
                                    btn-glitch group relative px-8 py-4 border-2 ${diff.borderColor} font-bold uppercase tracking-[0.15em] text-lg 
                                    transition-all duration-200 ease-out transform active:scale-95 
                                    ${isSelected 
                                        ? `${activeBg} text-black scale-105 ${diff.shadowHover}` 
                                        : `bg-transparent ${diff.textColor} ${diff.shadow}`
                                    }
                                `}
                            >
                                <span className={`absolute inset-0 w-full h-full bg-white transition-opacity ${isSelected ? 'opacity-10' : 'opacity-0'}`}></span>
                                {diff.label}
                            </button>
                        );
                    })}
                    
                    <button 
                        onClick={(e) => {
                            e.stopPropagation();
                            handleBackToTitle();
                        }}
                        onMouseEnter={() => setSelectedIndex(3)}
                        className={`mt-4 text-xs text-gray-500 hover:text-white uppercase tracking-widest hover:underline ${selectedIndex === 3 ? 'text-white underline scale-110' : ''}`}
                    >
                        Back [ESC]
                    </button>
                </div>
            )}
          </div>
        )}
      </main>
      
      {/* Mobile Controls Hint */}
      {gameStarted && (
        <div className="md:hidden absolute bottom-8 w-full text-center pointer-events-none text-white/50 text-sm animate-pulse z-20">
          Touch zones to control
        </div>
      )}
    </div>
  );
};

export default App;
