function css(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
}

export function getColors() {
    const isLight = document.documentElement.dataset.theme === 'light';

    return {
        BG: css('--viewport-bg', '#1a1a2e'),
        GRID_THIN: isLight ? '#e6edf5' : '#1C294D',
        GRID_THICK: isLight ? '#cfd8e3' : '#0f3460',
        HORIZON: css('--accent', '#e94560'),
        VP: css('--accent', '#e94560'),
        CONSTRUCTION: isLight ? 'rgba(120, 90, 200, 0.35)' : 'rgba(180, 140, 255, 0.55)',
        CONSTRUCTION_VERT: isLight ? 'rgba(70, 130, 220, 0.35)' : 'rgba(120, 180, 255, 0.45)',
        PLAN_EDGE: css('--accent2', '#00b4d8'),
        FRONT_EDGE: isLight ? '#c75b39' : '#e76f51',
        PERSP_EDGE: isLight ? '#1f2937' : '#f8f9fa',
        VERTEX: isLight ? '#0077b6' : '#4cc9f0',
        VERTEX_HOVER: isLight ? '#0096c7' : '#80d8ff',
        VERTEX_SELECTED: isLight ? '#d97706' : '#ffd60a',
        GROUND: '#2a9d8f',

        PICTURE_BASE: isLight ? '#b7791f' : '#ffd166',
        VIEWPOINT: isLight ? '#c2185b' : '#ff006e',
        VIEW_CONE: isLight ? '#0f9d7a' : '#06d6a0',
        HORIZON_LABEL: isLight ? '#b23a48' : '#ff8fab',

        PANEL_BG: css('--panel', '#0f0f23'),
        TEXT: css('--text', '#e0e0e0'),
        TEXT_DIM: isLight ? 'rgba(31, 41, 55, 0.6)' : '#ffffff66',
    };
}

export const COLORS = new Proxy({}, {
    get(_, prop) {
        return getColors()[prop];
    }
});

export const GRID = {
    SIZE: 20,
    MAJOR_EVERY: 5,
    SNAP_RADIUS: 10,
};

export const DEFAULTS = {
    DISTANCE: 400,
    EYE_HEIGHT: 150,
    EYE_OFFSET_X: 0,
    PLAN_ANGLE: 31,
    OBJECT_OFFSET_X: 0,
    OBJECT_OFFSET_Z: 200,
    VIEW_CONE_ANGLE: 35,
    VIEW_CONE_MODE: 'fixed',
    SCALE_METERS_PER_UNIT: 0.1
};