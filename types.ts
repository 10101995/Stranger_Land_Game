// Since we are loading Phaser via CDN, we declare it globally here to satisfy TypeScript.
// In a real build environment, we would 'import Phaser from "phaser";'
declare global {
  interface Window {
    Phaser: any;
  }
}

export const Phaser = window.Phaser;