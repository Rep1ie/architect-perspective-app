export class LayerPanel {
    constructor(containerId, bus) {
        this.el = document.getElementById(containerId);
        this.bus = bus;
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
        this._build();
        this.bus.emit('layers:changed', { ...this.layers });
    }

    _build() {
        const defs = [
            { key: 'plan', label: 'План и фасад', color: '#00b4d8' },
            { key: 'construction', label: 'Вспомогат. лучи', color: '#533483' },
            { key: 'outline', label: 'Контур перспективы', color: '#f8f9fa' },
            { key: 'pointLabels', label: 'Названия точек', color: '#ffd60a' },
            { key: 'horizon', label: 'Линия горизонта (ЛГ)', color: '#e94560' },
            { key: 'pictureBase', label: 'Основание картины (ОК)', color: '#ffd166' },
            { key: 'stationPoint', label: 'Точка зрения S', color: '#ff006e' },
            { key: 'viewCone', label: 'Конус зрения', color: '#06d6a0' },
        ];

        this.el.innerHTML = '<h3>📑 Слои</h3>';

        for (const l of defs) {
            const item = document.createElement('label');
            item.className = 'layer-item';

            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.checked = this.layers[l.key];
            cb.addEventListener('change', () => {
                this.layers[l.key] = cb.checked;
                this.bus.emit('layers:changed', { ...this.layers });
            });

            const dot = document.createElement('span');
            dot.className = 'layer-dot';
            dot.style.background = l.color;

            const txt = document.createElement('span');
            txt.textContent = l.label;

            item.appendChild(cb);
            item.appendChild(dot);
            item.appendChild(txt);
            this.el.appendChild(item);
        }
    }
}