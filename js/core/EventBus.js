export class EventBus {
    constructor() { this._l = {}; }
    on(e, fn) {
        (this._l[e] ||= []).push(fn);
        return () => this.off(e, fn);
    }
    off(e, fn) {
        if (!this._l[e]) return;
        this._l[e] = this._l[e].filter(f => f !== fn);
    }
    emit(e, d) {
        if (this._l[e]) this._l[e].forEach(fn => fn(d));
    }
}
