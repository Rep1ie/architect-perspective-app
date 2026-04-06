import { BaseView } from './BaseView.js';
import { COLORS } from '../utils/constants.js';

export class PlanView extends BaseView {
    constructor(canvasId, bus, store, engine) {
        super(canvasId, bus, { title: 'План (вид сверху) — X / Z' });
        this.store = store;
        this.engine = engine;
        this.tool = 'select';
        this._dragVid = null;
        this._dragSpecial = null;
        this._lastEdgeVid = null;
        this._hoverV = null;
        this._snap = null;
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
        bus.on('selection:changed', () => this.render());
        bus.on('camera:changed', () => this.render());
        bus.on('tool:changed', t => { this.tool = t; this._lastEdgeVid = null; this.render(); });
        bus.on('layers:changed', l => { this.layers = l; this.render(); });

        this.resize();
    }

    _vc(v) { return { x: v.x, y: v.z }; }

    _doSnap(x, y, e = null) {
        const base = this.gridSize;
        const step = e && e.shiftKey ? base / 2 : base;
        return {
            x: Math.round(x / step) * step,
            y: Math.round(y / step) * step
        };
    }

    _findSpecialAt(mx, my) {
        const pts = [];

        if (this.layers.stationPoint) {
            const s = this.engine.getStationPoint();
            pts.push({ type: 'stationPoint', x: s.x, y: s.z });
        }

        if (this.layers.viewCone) {
            const c = this.engine.getObjectCenter();
            pts.push({ type: 'objectCenter', x: c.x, y: c.z });
        }

        if (this.layers.pictureBase) {
            pts.push({
                type: 'pictureBaseA',
                x: this.engine.pictureBaseA.x,
                y: this.engine.pictureBaseA.z
            });
            pts.push({
                type: 'pictureBaseB',
                x: this.engine.pictureBaseB.x,
                y: this.engine.pictureBaseB.z
            });
        }

        let best = null;
        let bestD = 12;

        for (const p of pts) {
            const sp = this.w2s(p.x, p.y);
            const d = Math.hypot(sp.x - mx, sp.y - my);
            if (d < bestD) {
                bestD = d;
                best = p;
            }
        }

        return best;
    }

    draw() {
        if (!this.store) return;
        if (!this.layers.plan) {
            const ctx = this.ctx;
            ctx.font = '12px Inter, system-ui, sans-serif';
            ctx.fillStyle = COLORS.TEXT_DIM;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Слой "План и фасад" скрыт', this.width / 2, this.height / 2);
            return;
        }

        const ctx = this.ctx;
        const verts = this.store.getAllVertices();
        const edges = this.store.getAllEdges();

        for (const e of edges) {
            const a = this.store.getVertex(e.from), b = this.store.getVertex(e.to);
            if (a && b) this.drawLine(a.x, a.z, b.x, b.z, COLORS.PLAN_EDGE, 2);
        }

        for (const v of verts) {
            const sel = v.id === this.store.selectedVertexId;
            const hov = this._hoverV && v.id === this._hoverV.id;
            const col = sel ? COLORS.VERTEX_SELECTED : hov ? COLORS.VERTEX_HOVER : COLORS.VERTEX;
            this.drawPoint(v.x, v.z, sel ? 6 : hov ? 5 : 4, col, v.id);
        }

        if (this._snap && this.tool === 'draw') {
            this.drawPoint(this._snap.x, this._snap.y, 3, COLORS.VERTEX_SELECTED + '88');
            if (this._lastEdgeVid) {
                const lv = this.store.getVertex(this._lastEdgeVid);
                if (lv) this.drawDashedLine(lv.x, lv.z, this._snap.x, this._snap.y, COLORS.PLAN_EDGE + '66', 1);
            }
        }

        const names = { select: '⊹ Выбор', draw: '✏ Линия', delete: '✕ Удаление' };
        ctx.font = '11px Inter, system-ui, sans-serif';
        ctx.fillStyle = COLORS.TEXT_DIM;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText(names[this.tool] || '', this.width - 10, 10);

        const eng = this.engine;

        if (this.layers.pictureBase) {
            const pb = eng.getPictureBaseLine();
            this.drawLine(pb.x1, pb.z1, pb.x2, pb.z2, COLORS.PICTURE_BASE, 2);
            this.drawPoint(eng.pictureBaseA.x, eng.pictureBaseA.z, 5, COLORS.PICTURE_BASE, 'A');
            this.drawPoint(eng.pictureBaseB.x, eng.pictureBaseB.z, 5, COLORS.PICTURE_BASE, 'B');

            ctx.font = '11px Inter, system-ui, sans-serif';
            ctx.fillStyle = COLORS.PICTURE_BASE;
            ctx.textAlign = 'right';
            ctx.textBaseline = 'top';
            ctx.fillText(`ОК: α = ${eng.planAngle.toFixed(2)}°`, this.width - 10, 26);
        }

        if (this.layers.stationPoint) {
            const s = eng.getStationPoint();
            this.drawPoint(s.x, s.z, 7, COLORS.VIEWPOINT, 'S');
        }

        if (this.layers.viewCone) {
            const cone = eng.getViewConeRays(verts);
            const s = cone.origin;
            const len = 1200;

            this.drawDashedLine(
                s.x, s.z,
                s.x + cone.left.x * len,
                s.z + cone.left.z * len,
                COLORS.VIEW_CONE, 1.5, [8, 6]
            );

            this.drawDashedLine(
                s.x, s.z,
                s.x + cone.right.x * len,
                s.z + cone.right.z * len,
                COLORS.VIEW_CONE, 1.5, [8, 6]
            );

            this.drawDashedLine(
                s.x, s.z,
                cone.target.x,
                cone.target.z,
                'rgba(6, 214, 160, 0.8)', 1, [3, 4]
            );

            this.drawPoint(cone.target.x, cone.target.z, 6, COLORS.VIEW_CONE, 'Центр объекта');

            if (cone.leftPoint) {
                this.drawPoint(cone.leftPoint.x, cone.leftPoint.z, 5, '#8affc1', 'L');
            }
            if (cone.rightPoint) {
                this.drawPoint(cone.rightPoint.x, cone.rightPoint.z, 5, '#8affc1', 'R');
            }

            ctx.font = '11px Inter, system-ui, sans-serif';
            ctx.fillStyle = COLORS.VIEW_CONE;
            ctx.textAlign = 'right';
            ctx.textBaseline = 'top';

            if (eng.viewConeMode === 'fixed') {
                ctx.fillText(`Конус: фикс. ${eng.viewConeAngle}°`, this.width - 10, 44);
            } else {
                ctx.fillText(`Конус: по объекту ${cone.actualAngleDeg.toFixed(1)}°`, this.width - 10, 44);
            }
        }
    }

    onMouseDown(mx, my, e) {
        const w = this.s2w(mx, my);

        if (this.tool === 'select') {
            const special = this._findSpecialAt(mx, my);
            if (special) {
                this._dragSpecial = special.type;
                this.store.selectVertex(null);
                return;
            }

            const v = this.findVertexAt(mx, my, this.store.getAllVertices(), v => this._vc(v));
            if (v) {
                this.store.selectVertex(v.id);
                this._dragVid = v.id;
            } else {
                this.store.selectVertex(null);
            }
        } else if (this.tool === 'draw') {
            const sn = this._doSnap(w.x, w.y, e);
            const ev = this.findVertexAt(mx, my, this.store.getAllVertices(), v => this._vc(v));
            let vid;
            if (ev) {
                vid = ev.id;
            } else {
                vid = this.store.addVertex(sn.x, 0, sn.y);
            }
            if (this._lastEdgeVid && this._lastEdgeVid !== vid) this.store.addEdge(this._lastEdgeVid, vid);
            this._lastEdgeVid = vid;
            this.store.selectVertex(vid);
        } else if (this.tool === 'delete') {
            const v = this.findVertexAt(mx, my, this.store.getAllVertices(), v => this._vc(v));
            if (v) this.store.removeVertex(v.id);
        }
    }

    onMouseMove(mx, my, e) {
        const w = this.s2w(mx, my);
        const sn = this._doSnap(w.x, w.y, e);

        if (this.tool === 'select' && this._dragVid) {
            this.store.updateVertex(this._dragVid, { x: sn.x, z: sn.y });
            return;
        }

        if (this.tool === 'select' && this._dragSpecial) {
            if (this._dragSpecial === 'stationPoint') {
                this.engine.setCamera({
                    stationPointControl: { x: sn.x, z: sn.y }
                });
            } else if (this._dragSpecial === 'pictureBaseA') {
                this.engine.setCamera({
                    pictureBaseA: { x: sn.x, z: sn.y }
                });
            } else if (this._dragSpecial === 'pictureBaseB') {
                this.engine.setCamera({
                    pictureBaseB: { x: sn.x, z: sn.y }
                });
            } else if (this._dragSpecial === 'objectCenter') {
                const oldCenter = this.store.getPlanCenter();
                const dx = sn.x - oldCenter.x;
                const dz = sn.y - oldCenter.z;
                this.store.translatePlan(dx, dz);
                this.engine.setCamera({
                    objectCenterControl: { x: sn.x, z: sn.y }
                });
            }
            return;
        }

        this._hoverV = this.findVertexAt(mx, my, this.store.getAllVertices(), v => this._vc(v));
        if (this.tool === 'draw') this._snap = sn;
        this.render();
    }

    onMouseUp() {
        this._dragVid = null;
        this._dragSpecial = null;
    }
}