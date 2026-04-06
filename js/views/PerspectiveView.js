import { BaseView } from './BaseView.js';
import { COLORS } from '../utils/constants.js';

export class PerspectiveView extends BaseView {
    constructor(canvasId, bus, store, engine) {
        super(canvasId, bus, { title: 'Перспектива' });
        this.store = store;
        this.engine = engine;
        this.layers = {
            plan: true,
            construction: true,
            outline: true,
            pointLabels: true,
            horizon: true,
            pictureBase: true,
            stationPoint: true,
            viewCone: true
        };

        bus.on('geometry:changed', () => this.render());
        bus.on('camera:changed', () => this.render());
        bus.on('selection:changed', () => this.render());
        bus.on('layers:changed', l => { this.layers = l; this.render(); });

        this.resize();
    }

    _drawPointLabelOnTop(x, y, text) {
        const ctx = this.ctx;
        const p = this.w2s(x, y);
        const isLight = document.documentElement.dataset.theme === 'light';

        ctx.save();

        ctx.font = 'bold 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';

        const tx = p.x + 10;
        const ty = p.y - 8;

        ctx.strokeStyle = isLight ? 'rgba(255,255,255,0.98)' : 'rgba(10, 10, 26, 0.95)';
        ctx.lineWidth = 4;
        ctx.lineJoin = 'round';
        ctx.strokeText(text, tx, ty);

        ctx.fillStyle = COLORS.VERTEX_SELECTED;
        ctx.fillText(text, tx, ty);

        ctx.restore();
    }

    draw() {
        if (!this.store) return;

        const ctx = this.ctx;
        const eng = this.engine;
        const vps = eng.getVanishingPoints();
        const hY = eng.getHorizonY();
        const verts = this.store.getAllVertices();
        const edges = this.store.getAllEdges();

        const vpList = [
            vps.f1 ? { ...vps.f1, key: 'f1' } : null,
            vps.f2 ? { ...vps.f2, key: 'f2' } : null
        ].filter(Boolean).sort((a, b) => a.x - b.x);

        const leftVP = vpList[0] || null;
        const rightVP = vpList[1] || null;

        if (this.layers.pictureBase) {
            this.drawLine(-10000, 0, 10000, 0, COLORS.PICTURE_BASE, 1.5);
            const gs = this.w2s(0, 0);
            ctx.font = '11px Inter, system-ui, sans-serif';
            ctx.fillStyle = COLORS.PICTURE_BASE;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'bottom';
            ctx.fillText('Основание картины (ОК)', 10, gs.y - 4);
        }

        if (this.layers.horizon) {
            this.drawLine(-10000, hY, 10000, hY, COLORS.HORIZON, 1.5);
            const hs = this.w2s(0, hY);
            ctx.font = '11px Inter, system-ui, sans-serif';
            ctx.fillStyle = COLORS.HORIZON;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'bottom';
            ctx.fillText(`Линия горизонта (ЛГ), h=${hY}`, 10, hs.y - 4);

            if (leftVP) this.drawPoint(leftVP.x, leftVP.y, 7, COLORS.VP, 'F₁');
            if (rightVP) this.drawPoint(rightVP.x, rightVP.y, 7, COLORS.VP, 'F₂');
        }

        const proj = new Map();
        for (const v of verts) {
            const p = eng.projectPoint(v.x, v.y, v.z);
            if (p) proj.set(v.id, p);
        }

        if (this.layers.construction) {
            for (const [, pv] of proj) {
                if (leftVP) this.drawDashedLine(pv.x, pv.y, leftVP.x, leftVP.y, COLORS.CONSTRUCTION, 1.5, [8, 6]);
                if (rightVP) this.drawDashedLine(pv.x, pv.y, rightVP.x, rightVP.y, COLORS.CONSTRUCTION, 1.5, [8, 6]);
            }

            for (const v of verts) {
                const pg = eng.projectPoint(v.x, 0, v.z);
                const pt = eng.projectPoint(v.x, v.y, v.z);
                if (pg && pt) this.drawDashedLine(pg.x, pg.y, pt.x, pt.y, COLORS.CONSTRUCTION_VERT, 1.25, [6, 4]);
            }
        }

        if (this.layers.outline) {
            for (const e of edges) {
                const p1 = proj.get(e.from);
                const p2 = proj.get(e.to);
                if (p1 && p2) this.drawLine(p1.x, p1.y, p2.x, p2.y, COLORS.PERSP_EDGE, 3);
            }

            for (const [vid, pv] of proj) {
                const sel = vid === this.store.selectedVertexId;
                this.drawPoint(
                    pv.x,
                    pv.y,
                    sel ? 6 : 4,
                    sel ? COLORS.VERTEX_SELECTED : COLORS.VERTEX
                );
            }

            if (this.layers.pointLabels && this.store.selectedVertexId) {
                const selectedId = this.store.selectedVertexId;
                const selectedPoint = proj.get(selectedId);
                if (selectedPoint) {
                    this._drawPointLabelOnTop(selectedPoint.x, selectedPoint.y, selectedId);
                }
            }
        } else {
            ctx.font = '12px Inter, system-ui, sans-serif';
            ctx.fillStyle = COLORS.TEXT_DIM;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Слой "Контур перспективы" скрыт', this.width / 2, this.height / 2);
        }
    }
}