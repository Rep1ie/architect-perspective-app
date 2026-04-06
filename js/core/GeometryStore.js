export class GeometryStore {
    constructor(eventBus) {
        this.bus = eventBus;
        this.vertices = new Map();
        this.edges = new Map();
        this._vid = 1;
        this._eid = 1;
        this.selectedVertexId = null;
    }

    addVertex(x, y, z) {
        const id = 'v' + this._vid++;
        this.vertices.set(id, { id, x, y, z });
        this.bus.emit('geometry:changed');
        return id;
    }

    updateVertex(id, props) {
        const v = this.vertices.get(id);
        if (!v) return;
        Object.assign(v, props);
        this.bus.emit('geometry:changed');
    }

    updateVerticesBatch(updater) {
        for (const v of this.vertices.values()) updater(v);
        this.bus.emit('geometry:changed');
    }

    removeVertex(id) {
        this.vertices.delete(id);
        for (const [eid, e] of this.edges) {
            if (e.from === id || e.to === id) this.edges.delete(eid);
        }
        if (this.selectedVertexId === id) this.selectedVertexId = null;
        this.bus.emit('geometry:changed');
    }

    addEdge(fromId, toId) {
        for (const [, e] of this.edges) {
            if ((e.from === fromId && e.to === toId) || (e.from === toId && e.to === fromId)) return e.id;
        }
        const id = 'e' + this._eid++;
        this.edges.set(id, { id, from: fromId, to: toId });
        this.bus.emit('geometry:changed');
        return id;
    }

    removeEdge(id) {
        this.edges.delete(id);
        this.bus.emit('geometry:changed');
    }

    getVertex(id) { return this.vertices.get(id); }

    selectVertex(id) {
        this.selectedVertexId = id;
        this.bus.emit('selection:changed');
    }

    getSelectedVertex() {
        return this.selectedVertexId ? this.vertices.get(this.selectedVertexId) : null;
    }

    getAllVertices() { return Array.from(this.vertices.values()); }
    getAllEdges() { return Array.from(this.edges.values()); }

    getPlanCenter() {
        const verts = this.getAllVertices();
        if (!verts.length) return { x: 0, z: 0 };

        let minX = Infinity, maxX = -Infinity;
        let minZ = Infinity, maxZ = -Infinity;

        for (const v of verts) {
            if (v.x < minX) minX = v.x;
            if (v.x > maxX) maxX = v.x;
            if (v.z < minZ) minZ = v.z;
            if (v.z > maxZ) maxZ = v.z;
        }

        return {
            x: (minX + maxX) / 2,
            z: (minZ + maxZ) / 2
        };
    }

    translatePlan(dx, dz) {
        for (const v of this.vertices.values()) {
            v.x += dx;
            v.z += dz;
        }
        this.bus.emit('geometry:changed');
    }

    clear() {
        this.vertices.clear();
        this.edges.clear();
        this.selectedVertexId = null;
        this._vid = 1;
        this._eid = 1;
        this.bus.emit('geometry:changed');
    }

    toJSON() {
        return { vertices: this.getAllVertices(), edges: this.getAllEdges() };
    }

    loadJSON(data) {
        this.vertices.clear();
        this.edges.clear();
        this._vid = 1;
        this._eid = 1;
        if (data.vertices) {
            for (const v of data.vertices) {
                this.vertices.set(v.id, { ...v });
                const n = parseInt(v.id.slice(1));
                if (n >= this._vid) this._vid = n + 1;
            }
        }
        if (data.edges) {
            for (const e of data.edges) {
                this.edges.set(e.id, { ...e });
                const n = parseInt(e.id.slice(1));
                if (n >= this._eid) this._eid = n + 1;
            }
        }
        this.selectedVertexId = null;
        this.bus.emit('geometry:changed');
    }
}