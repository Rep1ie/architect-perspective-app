import { BaseView } from './BaseView.js';
import { COLORS } from '../utils/constants.js';

export class FrontView extends BaseView {
    constructor(canvasId, bus, store) {
        super(canvasId, bus, { title: 'Фасад (вид спереди) — X / Y' });
        this.store = store;
        this.tool = 'select';
        this._dragVid = null;
        this._hoverV = null;
        this._snap = null;
        this._lastEdgeVid = null;
        this.layers = {
            plan: true,
            construction: true,
            outline: true,
            pointLabels: true
        };
    
        bus.on('geometry:changed', () => this.render());
        bus.on('selection:changed', () => this.render());
        bus.on('tool:changed', t => {
            this.tool = t;
            if (t !== 'draw') this._lastEdgeVid = null;
            this.render();
        });
        bus.on('layers:changed', l => {
            this.layers = l;
            this.render();
        });
    
        this.resize();
    }

    _vc(v) {
        return { x: v.x, y: v.y };
    }

    _doSnap(x, y, e = null) {
        const base = this.gridSize;
        const step = e && e.shiftKey ? base / 2 : base;
        return {
            x: Math.round(x / step) * step,
            y: Math.round(y / step) * step
        };
    }

    _createVertexFromFront(sn) {
        const selected = this.store.getSelectedVertex();
        const z = selected ? selected.z : 0;
        return this.store.addVertex(sn.x, sn.y, z);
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

        this.drawLine(-10000, 0, 10000, 0, COLORS.GROUND + '44', 1);

        const ctx = this.ctx;
        const verts = this.store.getAllVertices();
        const edges = this.store.getAllEdges();

        for (const e of edges) {
            const a = this.store.getVertex(e.from);
            const b = this.store.getVertex(e.to);
            if (a && b) this.drawLine(a.x, a.y, b.x, b.y, COLORS.FRONT_EDGE, 2);
        }

        for (const v of verts) {
            const sel = v.id === this.store.selectedVertexId;
            const hov = this._hoverV && v.id === this._hoverV.id;
            const col = sel ? COLORS.VERTEX_SELECTED : hov ? '#ff9f43' : COLORS.FRONT_EDGE;
            this.drawPoint(v.x, v.y, sel ? 6 : hov ? 5 : 4, col, `${v.id} h=${v.y}`);
        }

        if (this._snap && this.tool === 'draw') {
            this.drawPoint(this._snap.x, this._snap.y, 3, COLORS.VERTEX_SELECTED + '88');

            if (this._lastEdgeVid) {
                const lv = this.store.getVertex(this._lastEdgeVid);
                if (lv) {
                    this.drawDashedLine(
                        lv.x, lv.y,
                        this._snap.x, this._snap.y,
                        COLORS.FRONT_EDGE + '66',
                        1
                    );
                }
            }
        }

        const names = { select: '⊹ Выбор', draw: '✏ Линия', delete: '✕ Удаление' };
        ctx.font = '11px Inter, system-ui, sans-serif';
        ctx.fillStyle = COLORS.TEXT_DIM;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText(names[this.tool] || '', this.width - 10, 10);

        const sel = this.store.getSelectedVertex();
        if (sel) {
            this.ctx.font = '12px Inter, monospace';
            this.ctx.fillStyle = COLORS.VERTEX_SELECTED;
            this.ctx.textAlign = 'right';
            this.ctx.textBaseline = 'bottom';
            this.ctx.fillText(`X = ${sel.x.toFixed(1)}, Y = ${sel.y.toFixed(1)}, Z = ${sel.z.toFixed(1)}`, this.width - 10, this.height - 10);
        }
    }

    onMouseDown(mx, my, e) {
        const w = this.s2w(mx, my);

        if (this.tool === 'select') {
            const v = this.findVertexAt(mx, my, this.store.getAllVertices(), v => this._vc(v));
            if (v) {
                this.store.selectVertex(v.id);
                this._dragVid = v.id;
            } else {
                this.store.selectVertex(null);
            }
            return;
        }

        if (this.tool === 'draw') {
            const sn = this._doSnap(w.x, w.y, e);
            const existing = this.findVertexAt(mx, my, this.store.getAllVertices(), v => this._vc(v));

            let vid;
            if (existing) {
                vid = existing.id;
            } else {
                vid = this._createVertexFromFront(sn);
            }

            if (this._lastEdgeVid && this._lastEdgeVid !== vid) {
                this.store.addEdge(this._lastEdgeVid, vid);
            } else if (!this._lastEdgeVid) {
                const selected = this.store.getSelectedVertex();
                if (selected && selected.id !== vid) {
                    this.store.addEdge(selected.id, vid);
                }
            }

            this._lastEdgeVid = vid;
            this.store.selectVertex(vid);
            return;
        }

        if (this.tool === 'delete') {
            const v = this.findVertexAt(mx, my, this.store.getAllVertices(), v => this._vc(v));
            if (v) this.store.removeVertex(v.id);
        }
    }

    onMouseMove(mx, my, e) {
        const w = this.s2w(mx, my);
        const sn = this._doSnap(w.x, w.y, e);

        if (this.tool === 'select' && this._dragVid) {
            this.store.updateVertex(this._dragVid, {
                x: sn.x,
                y: sn.y
            });
            return;
        }

        this._hoverV = this.findVertexAt(mx, my, this.store.getAllVertices(), v => this._vc(v));

        if (this.tool === 'draw') {
            this._snap = sn;
        }

        this.render();
    }

    onMouseUp() {
        this._dragVid = null;
    }
}