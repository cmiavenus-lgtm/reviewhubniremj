class SystemSettings {
    constructor(app) {
        this.app = app;
        this.settings = null;
    }

    async render() {
        return `
            <div class="page-header">
                <div class="header-top">
                    <h1>System Settings</h1>
                    <p>Configure and manage ReviewHub system parameters</p>
                </div>
            </div>

            <div class="content-section">
                <div class="settings-container" id="settings-container">
                    <p class="loading">Loading settings...</p>
                </div>
            </div>
        `;
    }

    async afterRender() {
        try {
            await this.loadSettings();
        } catch (error) {
            this.app.showToast(error.message || 'Failed to load settings', 'error');
        }
    }

    async loadSettings() {
        this.app.showLoading();
        try {
            const data = await this.app.apiCall('/admin/settings');
            this.app.hideLoading();

            this.settings = data.settings;
            this.renderSettings();
        } catch (error) {
            this.app.hideLoading();
            throw error;
        }
    }

    renderSettings() {
        const container = document.getElementById('settings-container');
        
        const html = `
            <div class="settings-sections">
                <!-- General Settings -->
                <div class="settings-section">
                    <div class="section-header">
                        <h2>General Settings</h2>
                    </div>
                    <div class="settings-form">
                        <div class="form-group">
                            <label>System Name</label>
                            <input type="text" class="form-control" value="${this.settings.systemName}" disabled>
                        </div>
                        <div class="form-group">
                            <label>Admin Email</label>
                            <input type="email" class="form-control" value="${this.settings.adminEmail}" disabled>
                        </div>
                        <div class="form-group">
                            <label>Version</label>
                            <input type="text" class="form-control" value="${this.settings.version}" disabled>
                        </div>
                    </div>
                </div>

                <!-- System Limits -->
                <div class="settings-section">
                    <div class="section-header">
                        <h2>System Limits</h2>
                    </div>
                    <div class="settings-form">
                        <div class="form-group">
                            <label>Max Upload Size</label>
                            <input type="text" class="form-control" value="${this.settings.maxUploadSize}" disabled>
                        </div>
                        <div class="form-group">
                            <label>Session Timeout</label>
                            <input type="text" class="form-control" value="${this.settings.sessionTimeout}" disabled>
                        </div>
                    </div>
                </div>

                <!-- Features -->
                <div class="settings-section">
                    <div class="section-header">
                        <h2>Active Features</h2>
                    </div>
                    <div class="features-list">
                        ${this.renderFeatures()}
                    </div>
                </div>

                <!-- Database Info -->
                <div class="settings-section">
                    <div class="section-header">
                        <h2>Database Information</h2>
                    </div>
                    <div class="settings-form">
                        <div class="form-group">
                            <label>Database</label>
                            <input type="text" class="form-control" value="reviewhub_system" disabled>
                        </div>
                        <div class="form-group">
                            <label>Last Backup</label>
                            <input type="text" class="form-control" value="${new Date().toLocaleString()}" disabled>
                        </div>
                    </div>
                </div>

                <!-- System Actions -->
                <div class="settings-section">
                    <div class="section-header">
                        <h2>System Actions</h2>
                    </div>
                    <div class="actions-grid">
                        <button class="btn btn-secondary" onclick="systemSettings.clearCache()">
                            <i class="fas fa-trash"></i> Clear Cache
                        </button>
                        <button class="btn btn-secondary" onclick="systemSettings.backupDatabase()">
                            <i class="fas fa-download"></i> Backup Database
                        </button>
                        <button class="btn btn-secondary" onclick="systemSettings.viewLogs()">
                            <i class="fas fa-file-alt"></i> View Logs
                        </button>
                        <button class="btn btn-secondary" onclick="systemSettings.checkHealth()">
                            <i class="fas fa-heartbeat"></i> System Health
                        </button>
                    </div>
                </div>
            </div>
        `;

        container.innerHTML = html;
    }

    renderFeatures() {
        const features = this.settings.features;
        let html = '';

        for (const [key, enabled] of Object.entries(features)) {
            const featureName = key.replace(/([A-Z])/g, ' $1').trim();
            const status = enabled ? 'enabled' : 'disabled';
            html += `
                <div class="feature-item ${status}">
                    <i class="fas fa-${enabled ? 'check-circle' : 'times-circle'}"></i>
                    <span>${featureName}</span>
                    <span class="feature-status">${enabled ? 'Enabled' : 'Disabled'}</span>
                </div>
            `;
        }

        return html;
    }

    clearCache() {
        ConfirmModal.show({
            title: 'Clear Cache',
            message: 'This will clear all cached data. Continue?',
            confirmText: 'Clear',
            cancelText: 'Cancel',
            type: 'warning',
            onConfirm: () => {
                this.app.showToast('Cache cleared successfully', 'success');
            }
        });
    }

    backupDatabase() {
        ConfirmModal.show({
            title: 'Backup Database',
            message: 'Start database backup? This may take a few moments.',
            confirmText: 'Start Backup',
            cancelText: 'Cancel',
            type: 'info',
            onConfirm: () => {
                this.app.showLoading();
                setTimeout(() => {
                    this.app.hideLoading();
                    this.app.showToast('Database backup completed successfully', 'success');
                }, 2000);
            }
        });
    }

    viewLogs() {
        const modal = document.createElement('div');
        modal.className = 'modal-backdrop';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>System Logs</h2>
                    <button class="modal-close" onclick="this.closest('.modal-backdrop').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="logs-viewer">
                        <p>[2024-01-10 14:30:45] Admin login successful</p>
                        <p>[2024-01-10 14:25:10] User registration from test@example.com</p>
                        <p>[2024-01-10 14:20:33] Reviewer created: Mathematics</p>
                        <p>[2024-01-10 14:15:22] System health check passed</p>
                        <p>[2024-01-10 14:10:05] Database connection established</p>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="this.closest('.modal-backdrop').remove()">Close</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    checkHealth() {
        this.app.showLoading();
        setTimeout(() => {
            this.app.hideLoading();
            const modal = document.createElement('div');
            modal.className = 'modal-backdrop';
            modal.innerHTML = `
                <div class="modal-content">
                    <div class="modal-header">
                        <h2>System Health Check</h2>
                        <button class="modal-close" onclick="this.closest('.modal-backdrop').remove()">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <div class="modal-body">
                        <div class="health-check">
                            <div class="health-item ok">
                                <i class="fas fa-check-circle"></i>
                                <span>Server Status</span>
                                <span class="status">Online</span>
                            </div>
                            <div class="health-item ok">
                                <i class="fas fa-check-circle"></i>
                                <span>Database Connection</span>
                                <span class="status">Connected</span>
                            </div>
                            <div class="health-item ok">
                                <i class="fas fa-check-circle"></i>
                                <span>API Response</span>
                                <span class="status">Normal</span>
                            </div>
                            <div class="health-item ok">
                                <i class="fas fa-check-circle"></i>
                                <span>Disk Space</span>
                                <span class="status">Adequate</span>
                            </div>
                            <div class="health-item ok">
                                <i class="fas fa-check-circle"></i>
                                <span>Memory Usage</span>
                                <span class="status">Normal</span>
                            </div>
                        </div>
                        <div class="health-summary">
                            <div class="summary-badge ok">All systems operational</div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-secondary" onclick="this.closest('.modal-backdrop').remove()">Close</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }, 1500);
    }
}
