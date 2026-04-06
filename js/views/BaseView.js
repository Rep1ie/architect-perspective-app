import { COLORS, GRID } from '../utils/constants.js';

export class BaseView {
    constructor(canvasId, eventBus, opts = {}) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.bus = eventBus;
        this.zoom = opts.zoom || 1;
        this.panX = 0;
        this.panY = 0;
        this.title = opts.title || '';
        this.gridSize = GRID.SIZE;
        this.showGrid = true;
        this._isPanning = false;
        this._lmx = 0;
        this._lmy = 0;
        this.width = 0;
        this.height = 0;
        this.cx = 0;
        this.cy = 0;

        new ResizeObserver(() => this.resize()).observe(this.canvas.parentElement);
        this._initMouse();
    }

    resize() {
        const p = this.canvas.parentElement;
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = p.clientWidth * dpr;
        this.canvas.height = p.clientHeight * dpr;
        this.canvas.style.width = p.clientWidth + 'px';
        this.canvas.style.height = p.clientHeight + 'px';
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this.width = p.clientWidth;
        this.height = p.clientHeight;
        this.cx = this.width / 2;
        this.cy = this.height / 2;
        this.render();
    }

    w2s(vx, vy) {
        return {
            x: this.cx + (vx - this.panX) * this.zoom,
            y: this.cy - (vy - this.panY) * this.zoom
        };
    }

    s2w(sx, sy) {
        return {
            x: (sx - this.cx) / this.zoom + this.panX,
            y: -(sy - this.cy) / this.zoom + this.panY
        };
    }

    _initMouse() {
        const c = this.canvas;

        c.addEventListener('wheel', e => {
            e.preventDefault();
            const rect = c.getBoundingClientRect();
            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;

            const wb = this.s2w(mx, my);
            this.zoom *= e.deltaY > 0 ? 0.9 : 1.1;
            this.zoom = Math.max(0.1, Math.min(10, this.zoom));
            const wa = this.s2w(mx, my);
            this.panX += wb.x - wa.x;
            this.panY += wb.y - wa.y;
            this.render();
        }, { passive: false });

        c.addEventListener('mousedown', e => {
            const rect = c.getBoundingClientRect();
            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;

            if (e.button === 1 || (e.button === 0 && e.altKey)) {
                this._isPanning = true;
                this._lmx = mx;
                this._lmy = my;
                e.preventDefault();
            } else if (e.button === 0) {
                this.onMouseDown(mx, my, e);
            }
        });

        c.addEventListener('mousemove', e => {
            const rect = c.getBoundingClientRect();
            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;

            if (this._isPanning) {
                this.panX -= (mx - this._lmx) / this.zoom;
                this.panY += (my - this._lmy) / this.zoom;
                this._lmx = mx;
                this._lmy = my;
                this.render();
            } else {
                this.onMouseMove(mx, my, e);
            }
        });

        c.addEventListener('mouseup', e => {
            if (this._isPanning) {
                this._isPanning = false;
                return;
            }

            const rect = c.getBoundingClientRect();
            this.onMouseUp(e.clientX - rect.left, e.clientY - rect.top, e);
        });

        c.addEventListener('contextmenu', e => e.preventDefault());
    }

    onMouseDown(mx, my, e) {}
    onMouseMove(mx, my, e) {}
    onMouseUp(mx, my, e) {}

    clear() {
        this.ctx.fillStyle = COLORS.BG;
        this.ctx.fillRect(0, 0, this.width, this.height);
    }

    drawGrid() {
        if (!this.showGrid) return;

        const ctx = this.ctx;
        const gs = this.gridSize;
        const tl = this.s2w(0, 0);
        const br = this.s2w(this.width, this.height);
        const minX = Math.floor(Math.min(tl.x, br.x) / gs) * gs;
        const maxX = Math.ceil(Math.max(tl.x, br.x) / gs) * gs;
        const minY = Math.floor(Math.min(tl.y, br.y) / gs) * gs;
        const maxY = Math.ceil(Math.max(tl.y, br.y) / gs) * gs;

        for (let x = minX; x <= maxX; x += gs) {
            const maj = Math.round(x / gs) % GRID.MAJOR_EVERY === 0;
            ctx.strokeStyle = maj ? COLORS.GRID_THICK : COLORS.GRID_THIN;
            ctx.lineWidth = maj ? 1 : 0.5;
            const p1 = this.w2s(x, minY);
            const p2 = this.w2s(x, maxY);
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
        }

        for (let y = minY; y <= maxY; y += gs) {
            const maj = Math.round(y / gs) % GRID.MAJOR_EVERY === 0;
            ctx.strokeStyle = maj ? COLORS.GRID_THICK : COLORS.GRID_THIN;
            ctx.lineWidth = maj ? 1 : 0.5;
            const p1 = this.w2s(minX, y);
            const p2 = this.w2s(maxX, y);
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
        }
    }

    drawAxes() {
        const o = this.w2s(0, 0);
        const ctx = this.ctx;
        ctx.strokeStyle = document.documentElement.dataset.theme === 'light' ? 'rgba(231, 76, 60, 0.18)' : '#e74c3c33';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, o.y);
        ctx.lineTo(this.width, o.y);
        ctx.stroke();

        ctx.strokeStyle = document.documentElement.dataset.theme === 'light' ? 'rgba(46, 204, 113, 0.18)' : '#2ecc7133';
        ctx.beginPath();
        ctx.moveTo(o.x, 0);
        ctx.lineTo(o.x, this.height);
        ctx.stroke();
    }

    drawTitle() {
        if (!this.title) return;
        this.ctx.font = '12px Inter, system-ui, sans-serif';
        this.ctx.fillStyle = COLORS.TEXT_DIM;
        this.ctx.textAlign = 'left';
        this.ctx.textBaseline = 'top';
        this.ctx.fillText(this.title, 10, 10);
    }

    render() {
        this.clear();
        this.drawGrid();
        this.drawAxes();
        this.draw();
        this.drawTitle();
    }

    draw() {}

    drawPoint(wx, wy, r, color, label) {
        const ctx = this.ctx;
        const p = this.w2s(wx, wy);

        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        if (label) {
            ctx.font = '10px Inter, system-ui, sans-serif';
            ctx.fillStyle = COLORS.TEXT;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'bottom';

            if (document.documentElement.dataset.theme === 'light') {
                ctx.strokeStyle = 'rgba(255,255,255,0.95)';
            } else {
                ctx.strokeStyle = 'rgba(10, 10, 26, 0.95)';
            }

            ctx.lineWidth = 3;
            ctx.lineJoin = 'round';
            ctx.strokeText(label, p.x + r + 3, p.y - 3);
            ctx.fillText(label, p.x + r + 3, p.y - 3);
        }
    }

    drawLine(x1, y1, x2, y2, color, lw = 1) {
        const ctx = this.ctx;
        const p1 = this.w2s(x1, y1);
        const p2 = this.w2s(x2, y2);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.stroke();
    }

    drawDashedLine(x1, y1, x2, y2, color, lw = 1, dash = [5, 5]) {
        const ctx = this.ctx;
        const p1 = this.w2s(x1, y1);
        const p2 = this.w2s(x2, y2);
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.stroke();
        ctx.setLineDash([]);
    }

    findVertexAt(sx, sy, verts, coordFn, radius = 12) {
        let best = null;
        let bestD = radius;

        for (const v of verts) {
            const c = coordFn(v);
            const sp = this.w2s(c.x, c.y);
            const d = Math.sqrt((sp.x - sx) ** 2 + (sp.y - sy) ** 2);
            if (d < bestD) {
                bestD = d;
                best = v;
            }
        }

        return best;
    }
}