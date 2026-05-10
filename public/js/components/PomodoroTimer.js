class PomodoroTimer {
    constructor() {
        this.modes = {
            focus:       { label: 'Focus',       minutes: 25 },
            shortBreak:  { label: 'Short Break', minutes: 5  },
            longBreak:   { label: 'Long Break',  minutes: 15 }
        };
        this.mode         = 'focus';
        this.totalSeconds = this.modes.focus.minutes * 60;
        this.remaining    = this.totalSeconds;
        this.running      = false;
        this.interval     = null;
        this.sessions     = 0;   // completed focus sessions
        this.visible      = false;
        this.minimized    = false;
        this._dragOffX    = 0;
        this._dragOffY    = 0;
        this._dragging    = false;
        this._el          = null;
    }

    // ── Public API ──────────────────────────────────────────────

    toggle() {
        this.visible ? this.hide() : this.show();
    }

    show() {
        this.visible = true;
        if (!this._el) this._build();
        this._el.style.display = 'flex';
        this._render();
    }

    hide() {
        this.visible = false;
        if (this._el) this._el.style.display = 'none';
    }

    // ── Build DOM ────────────────────────────────────────────────

    _build() {
        const el = document.createElement('div');
        el.id = 'pomodoroWidget';
        el.innerHTML = this._html();
        document.body.appendChild(el);
        this._el = el;
        this._attachEvents();
        this._restorePosition();
    }

    _html() {
        return `
        <style>
            #pomodoroWidget {
                position: fixed;
                bottom: 24px;
                right: 24px;
                width: 300px;
                background: #fff;
                border-radius: 16px;
                box-shadow: 0 8px 32px rgba(0,0,0,0.18);
                z-index: 99999;
                flex-direction: column;
                overflow: hidden;
                font-family: 'Inter', sans-serif;
                border: 1px solid #E5E7EB;
                user-select: none;
            }
            #pomodoroWidget.minimized #pomo-body { display: none; }
            #pomo-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 10px 14px;
                background: linear-gradient(135deg, #2D5F3F 0%, #7CB342 100%);
                cursor: grab;
            }
            #pomo-header:active { cursor: grabbing; }
            #pomo-header-left {
                display: flex;
                align-items: center;
                gap: 7px;
                color: white;
                font-size: 13px;
                font-weight: 600;
            }
            #pomo-header-left i { font-size: 14px; }
            #pomo-header-right { display: flex; gap: 4px; }
            .pomo-hbtn {
                background: rgba(255,255,255,0.2);
                border: none;
                color: white;
                width: 24px;
                height: 24px;
                border-radius: 6px;
                cursor: pointer;
                font-size: 11px;
                display: flex;
                align-items: center;
                justify-content: center;
                transition: background 0.15s;
            }
            .pomo-hbtn:hover { background: rgba(255,255,255,0.35); }
            #pomo-body { padding: 16px; }
            #pomo-modes {
                display: flex;
                gap: 4px;
                margin-bottom: 16px;
                background: #F3F4F6;
                border-radius: 8px;
                padding: 3px;
            }
            .pomo-mode-btn {
                flex: 1;
                padding: 5px 0;
                border: none;
                background: transparent;
                border-radius: 6px;
                font-size: 11px;
                font-weight: 500;
                color: #6B7280;
                cursor: pointer;
                transition: all 0.15s;
                font-family: 'Inter', sans-serif;
            }
            .pomo-mode-btn.active {
                background: white;
                color: #2D5F3F;
                font-weight: 600;
                box-shadow: 0 1px 4px rgba(0,0,0,0.1);
            }
            #pomo-ring-wrap {
                display: flex;
                justify-content: center;
                margin-bottom: 14px;
                position: relative;
            }
            #pomo-svg { transform: rotate(-90deg); }
            #pomo-ring-bg { fill: none; stroke: #F3F4F6; stroke-width: 6; }
            #pomo-ring-fg {
                fill: none;
                stroke: #2D5F3F;
                stroke-width: 6;
                stroke-linecap: round;
                transition: stroke-dashoffset 1s linear, stroke 0.3s;
            }
            #pomo-time-label {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                text-align: center;
            }
            #pomo-time {
                font-size: 28px;
                font-weight: 700;
                color: #1A1A2A;
                line-height: 1;
                font-variant-numeric: tabular-nums;
            }
            #pomo-mode-label {
                font-size: 10px;
                color: #6B7280;
                margin-top: 3px;
                font-weight: 500;
            }
            #pomo-controls {
                display: flex;
                gap: 8px;
                justify-content: center;
                margin-bottom: 14px;
            }
            #pomo-start-btn {
                flex: 1;
                padding: 9px 0;
                background: linear-gradient(135deg, #2D5F3F 0%, #7CB342 100%);
                color: white;
                border: none;
                border-radius: 8px;
                font-size: 13px;
                font-weight: 600;
                cursor: pointer;
                font-family: 'Inter', sans-serif;
                transition: opacity 0.15s;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
            }
            #pomo-start-btn:hover { opacity: 0.9; }
            #pomo-reset-btn {
                padding: 9px 12px;
                background: #F3F4F6;
                color: #6B7280;
                border: none;
                border-radius: 8px;
                font-size: 13px;
                cursor: pointer;
                transition: background 0.15s;
            }
            #pomo-reset-btn:hover { background: #E5E7EB; color: #1A1A2A; }
            #pomo-footer {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding-top: 10px;
                border-top: 1px solid #F3F4F6;
                font-size: 11px;
                color: #6B7280;
            }
            #pomo-sessions {
                display: flex;
                align-items: center;
                gap: 5px;
            }
            .pomo-dot {
                width: 8px;
                height: 8px;
                border-radius: 50%;
                background: #E5E7EB;
                transition: background 0.3s;
            }
            .pomo-dot.done { background: #2D5F3F; }
            #pomo-custom-wrap {
                display: flex;
                align-items: center;
                gap: 4px;
            }
            #pomo-custom-wrap input {
                width: 44px;
                padding: 3px 6px;
                border: 1px solid #E5E7EB;
                border-radius: 5px;
                font-size: 11px;
                font-family: 'Inter', sans-serif;
                color: #1A1A2A;
                text-align: center;
            }
            #pomo-custom-wrap input:focus {
                outline: none;
                border-color: #2D5F3F;
            }
            #pomo-set-btn {
                padding: 3px 7px;
                background: #F1F8F4;
                border: 1px solid #E5E7EB;
                border-radius: 5px;
                font-size: 11px;
                color: #2D5F3F;
                cursor: pointer;
                font-family: 'Inter', sans-serif;
                font-weight: 600;
            }
            #pomo-set-btn:hover { background: #E8F5E9; }
        </style>
        <div id="pomo-header">
            <div id="pomo-header-left">
                <i class="fas fa-clock"></i>
                <span>Pomodoro Timer</span>
            </div>
            <div id="pomo-header-right">
                <button class="pomo-hbtn" id="pomo-min-btn" title="Minimize"><i class="fas fa-minus"></i></button>
                <button class="pomo-hbtn" id="pomo-close-btn" title="Close"><i class="fas fa-times"></i></button>
            </div>
        </div>
        <div id="pomo-body">
            <div id="pomo-modes">
                <button class="pomo-mode-btn active" data-mode="focus">Focus</button>
                <button class="pomo-mode-btn" data-mode="shortBreak">Short Break</button>
                <button class="pomo-mode-btn" data-mode="longBreak">Long Break</button>
            </div>
            <div id="pomo-ring-wrap">
                <svg id="pomo-svg" width="120" height="120" viewBox="0 0 120 120">
                    <circle id="pomo-ring-bg" cx="60" cy="60" r="52"/>
                    <circle id="pomo-ring-fg" cx="60" cy="60" r="52"/>
                </svg>
                <div id="pomo-time-label">
                    <div id="pomo-time">25:00</div>
                    <div id="pomo-mode-label">Focus</div>
                </div>
            </div>
            <div id="pomo-controls">
                <button id="pomo-start-btn"><i class="fas fa-play"></i> Start</button>
                <button id="pomo-reset-btn" title="Reset"><i class="fas fa-redo"></i></button>
            </div>
            <div id="pomo-footer">
                <div id="pomo-sessions">
                    <span>Sessions:</span>
                    <div class="pomo-dot" id="pomo-d0"></div>
                    <div class="pomo-dot" id="pomo-d1"></div>
                    <div class="pomo-dot" id="pomo-d2"></div>
                    <div class="pomo-dot" id="pomo-d3"></div>
                </div>
                <div id="pomo-custom-wrap">
                    <input type="number" id="pomo-custom-input" min="1" max="90" placeholder="min">
                    <button id="pomo-set-btn">Set</button>
                </div>
            </div>
        </div>`;
    }

    // ── Events ───────────────────────────────────────────────────

    _attachEvents() {
        const el = this._el;

        // Mode buttons
        el.querySelectorAll('.pomo-mode-btn').forEach(btn => {
            btn.addEventListener('click', () => this._setMode(btn.dataset.mode));
        });

        // Start / Pause
        el.querySelector('#pomo-start-btn').addEventListener('click', () => {
            this.running ? this._pause() : this._start();
        });

        // Reset
        el.querySelector('#pomo-reset-btn').addEventListener('click', () => this._reset());

        // Minimize
        el.querySelector('#pomo-min-btn').addEventListener('click', () => {
            this.minimized = !this.minimized;
            el.classList.toggle('minimized', this.minimized);
            el.querySelector('#pomo-min-btn i').className = this.minimized ? 'fas fa-expand-alt' : 'fas fa-minus';
        });

        // Close
        el.querySelector('#pomo-close-btn').addEventListener('click', () => this.hide());

        // Custom duration
        el.querySelector('#pomo-set-btn').addEventListener('click', () => {
            const val = parseInt(el.querySelector('#pomo-custom-input').value);
            if (val >= 1 && val <= 90) {
                this._pause();
                this.modes[this.mode].minutes = val;
                this.totalSeconds = val * 60;
                this.remaining = this.totalSeconds;
                this._render();
            }
        });

        // Drag
        const header = el.querySelector('#pomo-header');
        header.addEventListener('mousedown', (e) => {
            if (e.target.closest('.pomo-hbtn')) return;
            this._dragging = true;
            const rect = el.getBoundingClientRect();
            this._dragOffX = e.clientX - rect.left;
            this._dragOffY = e.clientY - rect.top;
            document.addEventListener('mousemove', this._onDrag);
            document.addEventListener('mouseup', this._onDragEnd);
        });
    }

    _onDrag = (e) => {
        if (!this._dragging) return;
        const x = Math.max(0, Math.min(e.clientX - this._dragOffX, window.innerWidth  - this._el.offsetWidth));
        const y = Math.max(0, Math.min(e.clientY - this._dragOffY, window.innerHeight - this._el.offsetHeight));
        this._el.style.left   = x + 'px';
        this._el.style.top    = y + 'px';
        this._el.style.right  = 'auto';
        this._el.style.bottom = 'auto';
        localStorage.setItem('pomodoroPos', JSON.stringify({ x, y }));
    };

    _onDragEnd = () => {
        this._dragging = false;
        document.removeEventListener('mousemove', this._onDrag);
        document.removeEventListener('mouseup', this._onDragEnd);
    };

    _restorePosition() {
        const saved = localStorage.getItem('pomodoroPos');
        if (saved) {
            const { x, y } = JSON.parse(saved);
            this._el.style.left   = x + 'px';
            this._el.style.top    = y + 'px';
            this._el.style.right  = 'auto';
            this._el.style.bottom = 'auto';
        }
    }

    // ── Timer Logic ──────────────────────────────────────────────

    _setMode(mode) {
        this._pause();
        this.mode = mode;
        this.totalSeconds = this.modes[mode].minutes * 60;
        this.remaining = this.totalSeconds;
        this._el.querySelectorAll('.pomo-mode-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.mode === mode);
        });
        this._render();
    }

    _start() {
        if (this.remaining === 0) this._reset();
        this.running = true;
        this._render();
        this.interval = setInterval(() => {
            this.remaining--;
            this._render();
            if (this.remaining <= 0) {
                this._pause();
                this._onComplete();
            }
        }, 1000);
    }

    _pause() {
        this.running = false;
        clearInterval(this.interval);
        this.interval = null;
        if (this._el) this._render();
    }

    _reset() {
        this._pause();
        this.remaining = this.totalSeconds;
        this._render();
    }

    _onComplete() {
        if (this.mode === 'focus') {
            this.sessions = Math.min(this.sessions + 1, 4);
            this._updateDots();
        }
        // Browser notification
        if (Notification.permission === 'granted') {
            new Notification('ReviewHub', {
                body: this.mode === 'focus'
                    ? '✅ Focus session done! Time for a break.'
                    : '📚 Break over! Back to studying.',
                icon: '/favicon.ico'
            });
        }
        // Flash the widget
        this._el.style.boxShadow = '0 0 0 3px #7CB342';
        setTimeout(() => { if (this._el) this._el.style.boxShadow = '0 8px 32px rgba(0,0,0,0.18)'; }, 1500);
        // Auto-suggest next mode
        if (this.mode === 'focus') {
            const nextMode = this.sessions % 4 === 0 ? 'longBreak' : 'shortBreak';
            setTimeout(() => this._setMode(nextMode), 500);
        } else {
            setTimeout(() => this._setMode('focus'), 500);
        }
    }

    // ── Render ───────────────────────────────────────────────────

    _render() {
        if (!this._el) return;
        const mins = String(Math.floor(this.remaining / 60)).padStart(2, '0');
        const secs = String(this.remaining % 60).padStart(2, '0');
        this._el.querySelector('#pomo-time').textContent = `${mins}:${secs}`;
        this._el.querySelector('#pomo-mode-label').textContent = this.modes[this.mode].label;

        // Ring
        const r = 52;
        const circ = 2 * Math.PI * r;
        const progress = this.remaining / this.totalSeconds;
        const fg = this._el.querySelector('#pomo-ring-fg');
        fg.style.strokeDasharray  = circ;
        fg.style.strokeDashoffset = circ * (1 - progress);
        fg.style.stroke = this.mode === 'focus' ? '#2D5F3F'
                        : this.mode === 'shortBreak' ? '#0EA5E9' : '#8B5CF6';

        // Start button
        const btn = this._el.querySelector('#pomo-start-btn');
        btn.innerHTML = this.running
            ? '<i class="fas fa-pause"></i> Pause'
            : '<i class="fas fa-play"></i> ' + (this.remaining < this.totalSeconds ? 'Resume' : 'Start');

        // Update page title
        document.title = this.running
            ? `${mins}:${secs} — ReviewHub`
            : 'ReviewHub - AI Study Platform';

        this._updateDots();
    }

    _updateDots() {
        for (let i = 0; i < 4; i++) {
            const dot = this._el?.querySelector(`#pomo-d${i}`);
            if (dot) dot.classList.toggle('done', i < this.sessions);
        }
    }

    // ── Notification permission ──────────────────────────────────

    static requestPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }
}

// Singleton
window.pomodoroTimer = new PomodoroTimer();
PomodoroTimer.requestPermission();
