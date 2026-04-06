import { EventBus } from './core/EventBus.js';
import { GeometryStore } from './core/GeometryStore.js';
import { PerspectiveEngine } from './core/PerspectiveEngine.js';
import { HistoryManager } from './core/HistoryManager.js';
import { Primitives } from './core/Primitives.js';
import { PlanView } from './views/PlanView.js';
import { FrontView } from './views/FrontView.js';
import { PerspectiveView } from './views/PerspectiveView.js';
import { Toolbar } from './ui/Toolbar.js';
import { SettingsPanel } from './ui/SettingsPanel.js';
import { LayerPanel } from './ui/LayerPanel.js';

const bus = new EventBus();
const store = new GeometryStore(bus);
const engine = new PerspectiveEngine(bus);
const history = new HistoryManager(bus, store, engine);

const planView = new PlanView('planCanvas', bus, store, engine);
const frontView = new FrontView('frontCanvas', bus, store);
const perspView = new PerspectiveView('perspCanvas', bus, store, engine);

const toolbar = new Toolbar('toolbar', bus);
const settings = new SettingsPanel('settings', bus, engine);
const layers = new LayerPanel('layers', bus);

let savesDirHandle = null;
const SAVES_DIR_KEY = 'perspective_saves_dir';

let isAutoSyncingObjectCenter = false;

const THEME_KEY = 'perspective_theme';

function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;

    const btn = document.getElementById('themeBtn');
    if (btn) {
        btn.textContent = theme === 'light' ? '☀ Светлая' : '🌙 Тёмная';
        btn.title = `Текущая тема: ${theme === 'light' ? 'светлая' : 'тёмная'}`;
    }

    planView.render();
    frontView.render();
    perspView.render();
}

function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    const theme = saved || (prefersLight ? 'light' : 'dark');
    applyTheme(theme);
}

function toggleTheme() {
    const current = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    const next = current === 'light' ? 'dark' : 'light';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
}

function syncObjectCenterToGeometry() {
    if (isAutoSyncingObjectCenter) return;

    const c = store.getPlanCenter();
    const current = engine.objectCenterControl || { x: 0, z: 0 };

    if (current.x === c.x && current.z === c.z) return;

    isAutoSyncingObjectCenter = true;
    engine.setCamera({ objectCenterControl: c });
    isAutoSyncingObjectCenter = false;
}

bus.on('geometry:changed', () => {
    syncObjectCenterToGeometry();
});

async function ensureSavesDirectoryHandle() {
    if (!window.showDirectoryPicker) {
        throw new Error('Ваш браузер не поддерживает File System Access API.');
    }

    if (savesDirHandle) return savesDirHandle;

    savesDirHandle = await window.showDirectoryPicker({
        id: SAVES_DIR_KEY,
        mode: 'readwrite'
    });

    return savesDirHandle;
}

async function verifyWritePermission(dirHandle) {
    const opts = { mode: 'readwrite' };

    if ((await dirHandle.queryPermission(opts)) === 'granted') return true;
    if ((await dirHandle.requestPermission(opts)) === 'granted') return true;

    return false;
}

async function getNextSaveFileName(dirHandle) {
    const existing = new Set();

    for await (const [name, handle] of dirHandle.entries()) {
        if (handle.kind === 'file') existing.add(name);
    }

    const base = 'perspective_project';
    const ext = '.json';

    const first = `${base}${ext}`;
    if (!existing.has(first)) return first;

    let i = 2;
    while (existing.has(`${base}_${i}${ext}`)) i++;

    return `${base}_${i}${ext}`;
}

async function saveProjectToChosenFolder() {
    const dirHandle = await ensureSavesDirectoryHandle();
    const ok = await verifyWritePermission(dirHandle);
    if (!ok) throw new Error('Нет разрешения на запись в выбранную папку.');

    const data = JSON.stringify({
        geometry: store.toJSON(),
        camera: {
            distance: engine.distance,
            eyeHeight: engine.eyeHeight,
            eyeOffsetX: engine.eyeOffsetX,
            planAngle: engine.planAngle,
            objectOffsetX: engine.objectOffsetX,
            objectOffsetZ: engine.objectOffsetZ,
            viewConeAngle: engine.viewConeAngle,
            viewConeMode: engine.viewConeMode,
            scaleMetersPerUnit: engine.scaleMetersPerUnit,
            pictureBaseA: engine.pictureBaseA,
            pictureBaseB: engine.pictureBaseB,
            stationPointControl: engine.stationPointControl,
            objectCenterControl: engine.objectCenterControl
        }
    }, null, 2);

    const fileName = await getNextSaveFileName(dirHandle);
    const fileHandle = await dirHandle.getFileHandle(fileName, { create: true });

    let writable;
    try {
        writable = await fileHandle.createWritable();
        await writable.write(data);
        await writable.close();
        return fileName;
    } catch (e) {
        try {
            if (writable) await writable.abort();
        } catch (_) {}
        throw e;
    }
}

// Primitives buttons
document.getElementById('addCube').addEventListener('click', () => {
    Primitives.cube(store, 0, 0, 60, 60);
    syncObjectCenterToGeometry();
});

document.getElementById('addLShape').addEventListener('click', () => {
    Primitives.lShape(store, -40, -40, 80, 60);
    syncObjectCenterToGeometry();
});

document.getElementById('addRoof').addEventListener('click', () => {
    Primitives.gableRoof(store, 0, 0, 80, 60, 60, 40);
    syncObjectCenterToGeometry();
});

document.getElementById('clearAll').addEventListener('click', () => {
    if (confirm('Очистить всю сцену?')) {
        store.clear();
        engine.setCamera({ objectCenterControl: { x: 0, z: 200 } });
    }
});

// Keyboard shortcuts
document.addEventListener('keydown', e => {
    const tag = e.target.tagName;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || e.target.isContentEditable) return;

    if (e.ctrlKey && e.code === 'KeyZ') {
        e.preventDefault();
        history.undo();
    } else if (e.ctrlKey && e.code === 'KeyY') {
        e.preventDefault();
        history.redo();
    } else if (e.code === 'KeyV') {
        e.preventDefault();
        toolbar.select('select');
    } else if (e.code === 'KeyD') {
        e.preventDefault();
        toolbar.select('draw');
    } else if (e.code === 'KeyX' && !e.ctrlKey) {
        e.preventDefault();
        toolbar.select('delete');
    } else if (e.code === 'Escape') {
        e.preventDefault();
        store.selectVertex(null);
        planView._lastEdgeVid = null;
        planView.render();
    } else if (e.code === 'Delete') {
        e.preventDefault();
        const sel = store.selectedVertexId;
        if (sel) store.removeVertex(sel);
    }
});

// Standard settings
document.getElementById('standardBtn').addEventListener('click', () => {
    const center = store.getPlanCenter();

    engine.setCamera({
        eyeHeight: 160,
        viewConeAngle: 35,
        viewConeMode: 'fixed',
        scaleMetersPerUnit: 0.01,
        pictureBaseA: { x: -100, z: 60 },
        pictureBaseB: { x: 100, z: 60 },
        stationPointControl: { x: 0, z: -340 },
        objectCenterControl: center
    });
});

// Save / Load
document.getElementById('saveBtn').addEventListener('click', async () => {
    try {
        const fileName = await saveProjectToChosenFolder();
        alert(`Проект сохранён: ${fileName}`);
    } catch (e) {
        alert('Ошибка сохранения: ' + e.message);
    }
});

document.getElementById('loadBtn').addEventListener('click', () => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json';
    inp.addEventListener('change', () => {
        const file = inp.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = () => {
            try {
                const text = reader.result;

                if (!text || !String(text).trim()) {
                    throw new Error('Файл пустой.');
                }

                const data = JSON.parse(text);

                if (data.geometry) store.loadJSON(data.geometry);
                if (data.camera) {
                    engine.setCamera({
                        viewConeMode: 'fixed',
                        ...data.camera
                    });
                } else {
                    syncObjectCenterToGeometry();
                }
            } catch (e) {
                alert('Ошибка загрузки: ' + e.message);
            }
        };
        reader.readAsText(file);
    });
    inp.click();
});

// Export PNG
document.getElementById('exportPng').addEventListener('click', () => {
    const c = document.getElementById('perspCanvas');
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = 'perspective.png';
    a.click();
});

// Theme
document.getElementById('themeBtn').addEventListener('click', () => {
    toggleTheme();
});

initTheme();

// Demo
Primitives.cube(store, 0, 0, 60, 80);
syncObjectCenterToGeometry();