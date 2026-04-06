export class SettingsPanel {
    constructor(containerId, bus, engine) {
        this.el = document.getElementById(containerId);
        this.bus = bus;
        this.engine = engine;
        this.controls = {};
        this._build();

        this.bus.on('camera:changed', () => this._syncFromEngine());
    }

    _build() {
        const defs = [
            { key: 'eyeHeight', label: 'Высота горизонта h', min: 0, max: 500, step: 5, unit: 'ед.' },
            { key: 'viewConeAngle', label: 'Угол охвата (фиксированный)', min: 10, max: 90, step: 1, unit: '°' },
            { key: 'scaleMetersPerUnit', label: 'Масштаб (м / ед.)', min: 0.01, max: 2, step: 0.01, unit: 'м' },
        ];

        this.el.innerHTML = '<h3>📐 Параметры перспективы</h3>';

        // Режим конуса зрения
        const modeGroup = document.createElement('div');
        modeGroup.className = 'setting-group';

        const modeRow = document.createElement('div');
        modeRow.className = 'setting-label-row';

        const modeLbl = document.createElement('label');
        modeLbl.textContent = 'Режим конуса зрения';

        modeRow.appendChild(modeLbl);
        modeGroup.appendChild(modeRow);

        const modeSelect = document.createElement('select');
        modeSelect.style.width = '100%';
        modeSelect.style.marginTop = '4px';
        modeSelect.style.padding = '7px 8px';
        modeSelect.style.borderRadius = '6px';
        modeSelect.style.border = '1px solid #1a1a3e';
        modeSelect.style.background = 'rgba(255,255,255,0.04)';
        modeSelect.style.color = '#e0e0e0';
        modeSelect.innerHTML = `
            <option value="fixed">Фиксированный угол</option>
            <option value="object">По крайним точкам объекта</option>
        `;
        modeSelect.addEventListener('change', () => {
            this.engine.setCamera({ viewConeMode: modeSelect.value });
        });

        modeGroup.appendChild(modeSelect);
        this.el.appendChild(modeGroup);

        this.controls.viewConeMode = { input: modeSelect, isSelect: true };

        for (const s of defs) {
            const g = document.createElement('div');
            g.className = 'setting-group';

            const row = document.createElement('div');
            row.className = 'setting-label-row';

            const lbl = document.createElement('label');
            lbl.textContent = s.label;

            const val = document.createElement('span');
            val.className = 'setting-value';

            row.appendChild(lbl);
            row.appendChild(val);

            const inp = document.createElement('input');
            inp.type = 'range';
            inp.min = s.min;
            inp.max = s.max;
            inp.step = s.step;
            inp.value = this.engine[s.key];

            inp.addEventListener('input', () => {
                const num = parseFloat(inp.value);
                this.engine.setCamera({ [s.key]: num });
            });

            g.appendChild(row);
            g.appendChild(inp);
            this.el.appendChild(g);

            this.controls[s.key] = { input: inp, value: val, unit: s.unit };
        }

        const note = document.createElement('div');
        note.style.fontSize = '11px';
        note.style.color = '#ffffff88';
        note.style.lineHeight = '1.4';
        note.style.marginTop = '8px';
        note.innerHTML = `
            Положение точки зрения S, центра объекта и угол ОК задаются прямо на плане.<br>
            ЛГ считается строго по высоте глаза над ОК.<br>
            Режим "По крайним точкам объекта" вычисляет фактический охват автоматически.
        `;
        this.el.appendChild(note);

        this._syncFromEngine();
    }

    _syncFromEngine() {
        for (const key in this.controls) {
            const ctrl = this.controls[key];
            const value = this.engine[key];

            if (ctrl.isSelect) {
                ctrl.input.value = value;
                continue;
            }

            ctrl.input.value = value;
            ctrl.value.textContent = `${Number(value).toFixed(key === 'scaleMetersPerUnit' ? 2 : 0)} ${ctrl.unit}`;
        }
    }
}