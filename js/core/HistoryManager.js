export class HistoryManager {
    constructor(bus, store, engine) {
        this.bus = bus;
        this.store = store;
        this.engine = engine;
        this._undo = [];
        this._redo = [];
        this._skip = false;
        this._last = this._snapshot();

        const onChange = () => {
            if (this._skip) return;
            const s = this._snapshot();
            if (s === this._last) return;
            this._undo.push(this._last);
            this._last = s;
            this._redo = [];
            if (this._undo.length > 100) this._undo.shift();
        };

        bus.on('geometry:changed', onChange);
        bus.on('camera:changed', onChange);
    }

    _snapshot() {
        return JSON.stringify({
            geometry: this.store.toJSON(),
            camera: {
                distance: this.engine.distance,
                eyeHeight: this.engine.eyeHeight,
                eyeOffsetX: this.engine.eyeOffsetX,
                planAngle: this.engine.planAngle,
                objectOffsetX: this.engine.objectOffsetX,
                objectOffsetZ: this.engine.objectOffsetZ,
                viewConeAngle: this.engine.viewConeAngle,
                viewConeMode: this.engine.viewConeMode,
                scaleMetersPerUnit: this.engine.scaleMetersPerUnit,
                pictureBaseA: this.engine.pictureBaseA,
                pictureBaseB: this.engine.pictureBaseB,
                stationPointControl: this.engine.stationPointControl,
                objectCenterControl: this.engine.objectCenterControl
            }
        });
    }

    _restore(snapshot) {
        const data = JSON.parse(snapshot);
        this.store.loadJSON(data.geometry);
        this.engine.setCamera(data.camera);
    }

    undo() {
        if (!this._undo.length) return;
        this._redo.push(this._last);
        this._last = this._undo.pop();
        this._skip = true;
        this._restore(this._last);
        this._skip = false;
    }

    redo() {
        if (!this._redo.length) return;
        this._undo.push(this._last);
        this._last = this._redo.pop();
        this._skip = true;
        this._restore(this._last);
        this._skip = false;
    }
}