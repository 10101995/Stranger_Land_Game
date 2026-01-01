import { Phaser } from '../../types';

/**
 * DESIGN SYSTEM - STRANGER LAND
 * Centralisation des styles pour garantir la cohérence UI/UX
 */

export const COLORS = {
    PRIMARY: '#10b981',   // Emerald (Succès, OK)
    SECONDARY: '#00ffff', // Cyan (Énergie, EMP, Warp)
    DANGER: '#ef4444',    // Red (Danger, Mort)
    WARNING: '#facc15',   // Yellow (Alerte)
    WHITE: '#ffffff',
    GRAY: '#aaaaaa',
    PURE_RED: '#ff0000',  // Utilisé pour les comptes à rebours critiques
    BG_OVERLAY: 0x000000,
    BTN_BG: '#333333',
    BTN_HOVER: '#444444',
    
    // Hex Numbers pour Phaser Graphics
    HEX: {
        PRIMARY: 0x10b981,
        SECONDARY: 0x00ffff,
        DANGER: 0xef4444,
        WARNING: 0xfacc15,
        WHITE: 0xffffff,
        BLACK: 0x000000,
        GRAY: 0xaaaaaa,
    }
};

export const FONTS = {
    MAIN: 'system-ui, -apple-system, sans-serif',
    TECH: 'monospace',
};

export const TEXT_STYLES = {
    // HUD en jeu
    HUD: { 
        fontFamily: FONTS.TECH, 
        fontSize: '18px', 
        color: COLORS.WHITE, 
        fontStyle: 'bold', 
        stroke: '#000000', 
        strokeThickness: 3,
        shadow: { offsetX: 1, offsetY: 1, color: '#000000', blur: 2, stroke: true, fill: true }
    },
    FPS: { 
        fontFamily: FONTS.TECH, 
        fontSize: '14px', 
        color: COLORS.PRIMARY, 
        fontStyle: 'bold', 
        backgroundColor: '#00000088', 
        padding: { x: 4, y: 4 } 
    },
    
    // Messages système (ex: Manette connectée)
    SYSTEM_MSG: { 
        fontFamily: FONTS.TECH, 
        fontSize: '16px', 
        fontStyle: 'bold', 
        align: 'center' 
    },

    // Écrans de fin / Transition
    VICTORY_SCORE: {
        fontFamily: FONTS.TECH,
        fontSize: '96px',
        color: '#00ff00',
        fontStyle: '900',
        stroke: COLORS.WHITE,
        strokeThickness: 6,
        shadow: { offsetX: 4, offsetY: 4, color: '#000000', blur: 10, stroke: true, fill: true }
    },
    TITLE_LARGE: {
        fontFamily: FONTS.MAIN,
        fontSize: '64px',
        fontStyle: '900',
        stroke: '#000000',
        strokeThickness: 6
    },
    END_SCREEN_STATS: { 
        fontFamily: FONTS.TECH, 
        fontSize: '36px', 
        color: COLORS.WARNING, 
        fontStyle: 'bold' 
    },
    WARP_TITLE: {
        fontFamily: FONTS.MAIN,
        fontSize: '48px',
        fontStyle: '900',
        color: COLORS.SECONDARY,
        stroke: COLORS.WHITE,
        strokeThickness: 2
    },
    WARP_SUBTITLE: {
        fontFamily: FONTS.MAIN,
        fontSize: '16px', 
        color: COLORS.GRAY
    },

    // Modules
    MECHANISM_COUNTDOWN: { 
        fontFamily: FONTS.MAIN, 
        fontSize: '32px', 
        fontStyle: 'bold', 
        color: COLORS.PURE_RED, 
        stroke: '#000000', 
        strokeThickness: 4 
    },
    DEFENSE_ICON: { 
        fontFamily: FONTS.TECH, 
        fontSize: '14px', 
        fontStyle: 'bold' 
    },
    
    // Panneau de contrôles
    CONTROL_TITLE: {
        fontFamily: FONTS.MAIN,
        fontSize: '20px',
        color: COLORS.PRIMARY,
        fontStyle: 'bold',
        align: 'center'
    },
    CONTROL_TEXT: {
        fontFamily: FONTS.MAIN,
        fontSize: '16px',
        color: COLORS.GRAY,
        align: 'center'
    },
    CONTROL_KEY_TEXT: {
        fontFamily: FONTS.TECH, 
        fontSize: '14px', 
        color: COLORS.WHITE 
    }
};

export const ANIM = {
    BTN_SCALE: 1.05,
    DURATION: 200,
};

/**
 * Générateur de style pour les boutons
 */
export const getButtonStyle = (color: string = COLORS.WHITE) => ({
    fontFamily: FONTS.MAIN,
    fontSize: '24px',
    fontStyle: 'bold',
    color: color,
    backgroundColor: COLORS.BTN_BG,
    padding: { x: 25, y: 12 },
    align: 'center'
});

/**
 * Générateur de style pour les titres principaux
 */
export const getTitleStyle = (color: string = COLORS.WHITE) => ({
    ...TEXT_STYLES.TITLE_LARGE,
    color: color
});

export const DesignSystem = {
    COLORS,
    FONTS,
    TEXT_STYLES,
    ANIM,
    getButtonStyle,
    getTitleStyle
};