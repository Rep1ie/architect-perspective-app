import { degToRad, radToDeg } from '../utils/math2d.js';
import { DEFAULTS } from '../utils/constants.js';

export class PerspectiveEngine {
    constructor(eventBus) {
        this.bus = eventBus;

        // Старые рабочие параметры рендера
        this.distance = DEFAULTS.DISTANCE;
        this.eyeHeight = DEFAULTS.EYE_HEIGHT;
        this.eyeOffsetX = DEFAULTS.EYE_OFFSET_X;
        this.planAngle = DEFAULTS.PLAN_ANGLE;
        this.objectOffsetX = DEFAULTS.OBJECT_OFFSET_X;
        this.objectOffsetZ = DEFAULTS.OBJECT_OFFSET_Z;

        this.viewConeAngle = DEFAULTS.VIEW_CONE_ANGLE;
        this.viewConeMode = DEFAULTS.VIEW_CONE_MODE;
        this.scaleMetersPerUnit = DEFAULTS.SCALE_METERS_PER_UNIT;

        // Новые управляющие точки на плане
        this.pictureBaseA = { x: -100, z: 0 };
        this.pictureBaseB = { x: 100, z: 0 };
        this.stationPointControl = { x: 0, z: -this.distance };
        this.objectCenterControl = { x: 0, z: this.objectOffsetZ };

        this.recalculateFromControlPoints(false);
    }

    setCamera(p) {
        // 1. прямые старые параметры
        for (const k of [
            'distance',
            'eyeHeight',
            'eyeOffsetX',
            'planAngle',
            'objectOffsetX',
            'objectOffsetZ',
            'viewConeAngle',
            'viewConeMode',
            'scaleMetersPerUnit'
        ]) {
            if (p[k] !== undefined) this[k] = p[k];
        }

        // 2. новые управляющие точки
        if (p.pictureBaseA) this.pictureBaseA = { ...p.pictureBaseA };
        if (p.pictureBaseB) this.pictureBaseB = { ...p.pictureBaseB };
        if (p.stationPointControl) this.stationPointControl = { ...p.stationPointControl };
        if (p.objectCenterControl) this.objectCenterControl = { ...p.objectCenterControl };

        // 3. если меняли точки — пересчитываем старые параметры
        if (
            p.pictureBaseA ||
            p.pictureBaseB ||
            p.stationPointControl ||
            p.objectCenterControl
        ) {
            this.recalculateFromControlPoints(false);
        } else if (
            p.planAngle !== undefined ||
            p.distance !== undefined ||
            p.eyeOffsetX !== undefined ||
            p.objectOffsetX !== undefined ||
            p.objectOffsetZ !== undefined
        ) {
            // если меняли старые параметры — обновим контрольные точки
            this.recalculateControlPointsFromCamera(false);
        }

        this.bus.emit('camera:changed');
    }

    getPictureCenter() {
        return {
            x: (this.pictureBaseA.x + this.pictureBaseB.x) / 2,
            z: (this.pictureBaseA.z + this.pictureBaseB.z) / 2
        };
    }

    _getPictureBasis() {
        const c = this.getPictureCenter();

        const dx = this.pictureBaseB.x - this.pictureBaseA.x;
        const dz = this.pictureBaseB.z - this.pictureBaseA.z;
        const len = Math.hypot(dx, dz);

        if (len < 1e-6) return null;

        const tx = dx / len;
        const tz = dz / len;

        // ЕДИНАЯ нормаль во всех расчётах:
        // направлена от ОК в сторону станции наблюдения
        const nx = tz;
        const nz = -tx;

        return { c, tx, tz, nx, nz };
    }

    recalculateFromControlPoints(emit = true) {
        const basis = this._getPictureBasis();
        if (!basis) return;

        const { c, tx, tz, nx, nz } = basis;
        {
            const sx = this.stationPointControl.x - c.x;
            const sz = this.stationPointControl.z - c.z;
    
            const along = sx * tx + sz * tz;
            const normal = sx * nx + sz * nz;
    
            this.eyeOffsetX = along;
            this.distance = Math.max(1, normal);
        }
    
        {
            const ox = this.objectCenterControl.x - c.x;
            const oz = this.objectCenterControl.z - c.z;
    
            const along = ox * tx + oz * tz;
            const normal = ox * nx + oz * nz;
    
            this.objectOffsetX = along;
            this.objectOffsetZ = Math.max(1, -normal);
        }

        this.planAngle = radToDeg(Math.atan2(this.pictureBaseB.z - this.pictureBaseA.z, this.pictureBaseB.x - this.pictureBaseA.x));
    
        if (emit) this.bus.emit('camera:changed');
    }

    recalculateControlPointsFromCamera(emit = true) {
        const basis = this._getPictureBasis();
        if (!basis) return;

        const { c, tx, tz, nx, nz } = basis;
    
        this.stationPointControl = {
            x: c.x + tx * this.eyeOffsetX + nx * this.distance,
            z: c.z + tz * this.eyeOffsetX + nz * this.distance
        };
    
        this.objectCenterControl = {
            x: c.x + tx * this.objectOffsetX - nx * this.objectOffsetZ,
            z: c.z + tz * this.objectOffsetX - nz * this.objectOffsetZ
        };
    
        if (emit) this.bus.emit('camera:changed');
    }

    getStationPoint() {
        return { ...this.stationPointControl };
    }

    getObjectCenter() {
        return { ...this.objectCenterControl };
    }

    projectPoint(wx, wy, wz) {
        const basis = this._getPictureBasis();
        if (!basis) return null;
    
        const { c, tx, tz, nx, nz } = basis;
    
        const sx = this.stationPointControl.x - c.x;
        const sz = this.stationPointControl.z - c.z;
    
        const px = wx - c.x;
        const pz = wz - c.z;
    
        const su = sx * tx + sz * tz;
        const sv = sx * nx + sz * nz;
    
        const pu = px * tx + pz * tz;
        const pv = px * nx + pz * nz;
    
        const denom = pv - sv;
        if (Math.abs(denom) < 1e-6) return null;
    
        // Пересечение луча S->P с картинной плоскостью v = 0
        const lambda = -sv / denom;
        if (lambda <= 0) return null;
    
        return {
            x: su + lambda * (pu - su),
            y: this.eyeHeight + lambda * (wy - this.eyeHeight)
        };
    }

    projectEdge(v1, v2) {
        const p1 = this.projectPoint(v1.x, v1.y, v1.z);
        const p2 = this.projectPoint(v2.x, v2.y, v2.z);
        return (p1 && p2) ? { from: p1, to: p2 } : null;
    }

    getVanishingPoints() {
        const basis = this._getPictureBasis();
        if (!basis) return { f1: null, f2: null };
    
        const { c, tx, tz, nx, nz } = basis;
    
        const sx = this.stationPointControl.x - c.x;
        const sz = this.stationPointControl.z - c.z;
    
        const su = sx * tx + sz * tz;
        const sv = sx * nx + sz * nz;
    
        const projectDirectionToVP = (dx, dz) => {
            const du = dx * tx + dz * tz;
            const dv = dx * nx + dz * nz;
            if (Math.abs(dv) < 1e-6) return null;
            return {
                x: su - sv * du / dv,
                y: this.eyeHeight
            };
        };
    
        return {
            f1: projectDirectionToVP(1, 0), // ось X
            f2: projectDirectionToVP(0, 1)  // ось Z
        };
    }

    getHorizonY() {
        return this.eyeHeight;
    }

    getPictureBaseLine(length = 2000) {
        const basis = this._getPictureBasis();
        if (!basis) {
            return { x1: -length / 2, z1: 0, x2: length / 2, z2: 0 };
        }

        const { c, tx, tz } = basis;
        const half = length / 2;

        return {
            x1: c.x - tx * half,
            z1: c.z - tz * half,
            x2: c.x + tx * half,
            z2: c.z + tz * half
        };
    }

    _normalizeAngle(a) {
        while (a <= -Math.PI) a += Math.PI * 2;
        while (a > Math.PI) a -= Math.PI * 2;
        return a;
    }

    _getCenterRayAngle() {
        const s = this.getStationPoint();
        const target = this.getObjectCenter();
        return Math.atan2(target.x - s.x, target.z - s.z);
    }

    _getFixedViewCone() {
        const s = this.getStationPoint();
        const target = this.getObjectCenter();
        const centerAngle = this._getCenterRayAngle();
        const half = degToRad(this.viewConeAngle / 2);

        return {
            mode: 'fixed',
            origin: s,
            target,
            centerAngle,
            leftAngle: centerAngle - half,
            rightAngle: centerAngle + half,
            actualAngleDeg: this.viewConeAngle,
            leftPoint: null,
            rightPoint: null,
            left: {
                x: Math.sin(centerAngle - half),
                z: Math.cos(centerAngle - half)
            },
            right: {
                x: Math.sin(centerAngle + half),
                z: Math.cos(centerAngle + half)
            },
            center: {
                x: Math.sin(centerAngle),
                z: Math.cos(centerAngle)
            }
        };
    }

    _getObjectFittedViewCone(vertices = []) {
        const s = this.getStationPoint();
        const target = this.getObjectCenter();
        const centerAngle = this._getCenterRayAngle();

        const verts = vertices && vertices.length ? vertices : [target];

        let minDelta = Infinity;
        let maxDelta = -Infinity;
        let leftPoint = null;
        let rightPoint = null;

        for (const v of verts) {
            const a = Math.atan2(v.x - s.x, v.z - s.z);
            const d = this._normalizeAngle(a - centerAngle);

            if (d < minDelta) {
                minDelta = d;
                leftPoint = v;
            }
            if (d > maxDelta) {
                maxDelta = d;
                rightPoint = v;
            }
        }

        if (!isFinite(minDelta) || !isFinite(maxDelta)) {
            return this._getFixedViewCone();
        }

        const leftAngle = centerAngle + minDelta;
        const rightAngle = centerAngle + maxDelta;

        return {
            mode: 'object',
            origin: s,
            target,
            centerAngle,
            leftAngle,
            rightAngle,
            actualAngleDeg: radToDeg(rightAngle - leftAngle),
            leftPoint,
            rightPoint,
            left: {
                x: Math.sin(leftAngle),
                z: Math.cos(leftAngle)
            },
            right: {
                x: Math.sin(rightAngle),
                z: Math.cos(rightAngle)
            },
            center: {
                x: Math.sin(centerAngle),
                z: Math.cos(centerAngle)
            }
        };
    }

    getViewConeRays(vertices = []) {
        if (this.viewConeMode === 'object') {
            return this._getObjectFittedViewCone(vertices);
        }
        return this._getFixedViewCone();
    }

    getRecommendedDistanceForWidth(widthOnPicturePlane, angleDeg = this.viewConeAngle) {
        const half = degToRad(angleDeg / 2);
        return (widthOnPicturePlane / 2) / Math.tan(half);
    }

    unitsToMeters(v) {
        return v * this.scaleMetersPerUnit;
    }
}