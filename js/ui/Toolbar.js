export class Toolbar {
    constructor(containerId, bus) {
        this.el = document.getElementById(containerId);
        this.bus = bus;
        this.current = 'select';
        this._build();
        this.bus.emit('tool:changed', this.current);
    }

    _build() {
        const tools = [
            { id: 'select', icon: '⊹', label: 'Выбор (V)', key: 'v' },
            { id: 'draw', icon: '✏', label: 'Линия (D)', key: 'd' },
            { id: 'delete', icon: '✕', label: 'Удаление (X)', key: 'x' },
        ];
        this.el.innerHTML = '<h3>🔧 Инструменты</h3>';
        const group = document.createElement('div');
        group.className = 'tool-group';

        for (const t of tools) {
            const btn = document.createElement('button');
            btn.className = 'tool-btn' + (t.id === this.current ? ' active' : '');
            btn.title = t.label;
            btn.dataset.tool = t.id;
            btn.innerHTML = `<span class="tool-icon">${t.icon}</span><span class="tool-label">${t.label}</span>`;
            btn.addEventListener('click', () => this.select(t.id));
            group.appendChild(btn);
        }
        this.el.appendChild(group);
    }

    select(id) {
        this.current = id;
        this.el.querySelectorAll('.tool-btn').forEach(b => b.classList.toggle('active', b.dataset.tool === id));
        this.bus.emit('tool:changed', id);
    }
}
