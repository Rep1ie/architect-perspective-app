export class Primitives {
    static cube(store, cx = 0, cz = 0, size = 60, height = 60) {
        const s = size / 2;
        const b1 = store.addVertex(cx - s, 0, cz - s);
        const b2 = store.addVertex(cx + s, 0, cz - s);
        const b3 = store.addVertex(cx + s, 0, cz + s);
        const b4 = store.addVertex(cx - s, 0, cz + s);
        const t1 = store.addVertex(cx - s, height, cz - s);
        const t2 = store.addVertex(cx + s, height, cz - s);
        const t3 = store.addVertex(cx + s, height, cz + s);
        const t4 = store.addVertex(cx - s, height, cz + s);
        store.addEdge(b1,b2); store.addEdge(b2,b3); store.addEdge(b3,b4); store.addEdge(b4,b1);
        store.addEdge(t1,t2); store.addEdge(t2,t3); store.addEdge(t3,t4); store.addEdge(t4,t1);
        store.addEdge(b1,t1); store.addEdge(b2,t2); store.addEdge(b3,t3); store.addEdge(b4,t4);
    }

    static lShape(store, cx = 0, cz = 0, size = 80, height = 60) {
        const s = size, h = s / 2;
        const b1 = store.addVertex(cx, 0, cz);
        const b2 = store.addVertex(cx + s, 0, cz);
        const b3 = store.addVertex(cx + s, 0, cz + h);
        const b4 = store.addVertex(cx + h, 0, cz + h);
        const b5 = store.addVertex(cx + h, 0, cz + s);
        const b6 = store.addVertex(cx, 0, cz + s);
        const t1 = store.addVertex(cx, height, cz);
        const t2 = store.addVertex(cx + s, height, cz);
        const t3 = store.addVertex(cx + s, height, cz + h);
        const t4 = store.addVertex(cx + h, height, cz + h);
        const t5 = store.addVertex(cx + h, height, cz + s);
        const t6 = store.addVertex(cx, height, cz + s);
        store.addEdge(b1,b2); store.addEdge(b2,b3); store.addEdge(b3,b4);
        store.addEdge(b4,b5); store.addEdge(b5,b6); store.addEdge(b6,b1);
        store.addEdge(t1,t2); store.addEdge(t2,t3); store.addEdge(t3,t4);
        store.addEdge(t4,t5); store.addEdge(t5,t6); store.addEdge(t6,t1);
        store.addEdge(b1,t1); store.addEdge(b2,t2); store.addEdge(b3,t3);
        store.addEdge(b4,t4); store.addEdge(b5,t5); store.addEdge(b6,t6);
    }

    static gableRoof(store, cx = 0, cz = 0, w = 80, dep = 60, wh = 60, rh = 40) {
        const hw = w/2, hd = dep/2;
        const b1 = store.addVertex(cx-hw, 0, cz-hd);
        const b2 = store.addVertex(cx+hw, 0, cz-hd);
        const b3 = store.addVertex(cx+hw, 0, cz+hd);
        const b4 = store.addVertex(cx-hw, 0, cz+hd);
        const m1 = store.addVertex(cx-hw, wh, cz-hd);
        const m2 = store.addVertex(cx+hw, wh, cz-hd);
        const m3 = store.addVertex(cx+hw, wh, cz+hd);
        const m4 = store.addVertex(cx-hw, wh, cz+hd);
        const r1 = store.addVertex(cx, wh+rh, cz-hd);
        const r2 = store.addVertex(cx, wh+rh, cz+hd);
        store.addEdge(b1,b2); store.addEdge(b2,b3); store.addEdge(b3,b4); store.addEdge(b4,b1);
        store.addEdge(b1,m1); store.addEdge(b2,m2); store.addEdge(b3,m3); store.addEdge(b4,m4);
        store.addEdge(m1,m2); store.addEdge(m2,m3); store.addEdge(m3,m4); store.addEdge(m4,m1);
        store.addEdge(m1,r1); store.addEdge(m2,r1); store.addEdge(m3,r2); store.addEdge(m4,r2);
        store.addEdge(r1,r2);
    }
}
