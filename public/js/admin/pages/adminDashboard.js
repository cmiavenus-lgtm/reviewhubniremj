class AdminDashboard {
    constructor(app) {
        this.app = app;
        this.stats = null;
    }

    async render() {
        return `
            <div class="page-header">
                <div class="header-top">
                    <h1>Dashboard</h1>
                    <p>System overview and statistics</p>
                </div>
                <div class="header-actions">
                    <button class="btn btn-secondary" onclick="location.reload()">
                        <i class="fas fa-sync-alt"></i> Refresh
                    </button>
                </div>
            </div>

            <div class="dashboard-grid">
                <!-- Stats Cards -->
                <div class="stats-container">
                    <div class="stat-card">
                        <div class="stat-card-header">
                            <h3>Total Users</h3>
                            <div class="stat-icon users-icon">
                                <i class="fas fa-users"></i>
                            </div>
                        </div>
                        <div class="stat-card-body">
                            <div class="stat-value" id="stat-users">0</div>
                            <div class="stat-label">Registered users</div>
                        </div>
                    </div>

                    <div class="stat-card">
                        <div class="stat-card-header">
                            <h3>Reviewers</h3>
                            <div class="stat-icon reviewers-icon">
                                <i class="fas fa-book-reader"></i>
                            </div>
                        </div>
                        <div class="stat-card-body">
                            <div class="stat-value" id="stat-reviewers">0</div>
                            <div class="stat-label">Active reviewers</div>
                        </div>
                    </div>

                    <div class="stat-card">
                        <div class="stat-card-header">
                            <h3>Subjects</h3>
                            <div class="stat-icon subjects-icon">
                                <i class="fas fa-layer-group"></i>
                            </div>
                        </div>
                        <div class="stat-card-body">
                            <div class="stat-value" id="stat-subjects">0</div>
                            <div class="stat-label">Total subjects</div>
                        </div>
                    </div>

                    <div class="stat-card">
                        <div class="stat-card-header">
                            <h3>Exams</h3>
                            <div class="stat-icon exams-icon">
                                <i class="fas fa-check-square"></i>
                            </div>
                        </div>
                        <div class="stat-card-body">
                            <div class="stat-value" id="stat-exams">0</div>
                            <div class="stat-label">Completed exams</div>
                        </div>
                    </div>

                    <div class="stat-card">
                        <div class="stat-card-header">
                            <h3>Avg Score</h3>
                            <div class="stat-icon score-icon">
                                <i class="fas fa-chart-line"></i>
                            </div>
                        </div>
                        <div class="stat-card-body">
                            <div class="stat-value" id="stat-avg-score">0%</div>
                            <div class="stat-label">Average exam score</div>
                        </div>
                    </div>
                </div>

                <!-- Recent Users -->
                <div class="dashboard-section">
                    <div class="section-header">
                        <h2>Recent Users</h2>
                        <a href="#" onclick="adminApp.loadPage('manage-users'); return false;" class="link-primary">View all</a>
                    </div>
                    <div class="users-list" id="recent-users-list">
                        <p class="loading">Loading...</p>
                    </div>
                </div>

                <!-- Top Subjects -->
                <div class="dashboard-section">
                    <div class="section-header">
                        <h2>Top Subjects</h2>
                        <a href="#" onclick="adminApp.loadPage('manage-subjects'); return false;" class="link-primary">View all</a>
                    </div>
                    <div class="subjects-list" id="top-subjects-list">
                        <p class="loading">Loading...</p>
                    </div>
                </div>
            </div>
        `;
    }

    async afterRender() {
        try {
            this.app.showLoading();
            const data = await this.app.apiCall('/admin/dashboard/stats');
            this.app.hideLoading();

            if (!data || !data.stats) {
                throw new Error('Invalid response from server');
            }

            this.stats = data;
            this.renderStats();
            this.renderRecentUsers();
            this.renderTopSubjects();
            
            // Log success
            console.log('Dashboard loaded successfully');
        } catch (error) {
            this.app.hideLoading();
            console.error('Dashboard error:', error);
            this.app.showToast(error.message || 'Failed to load dashboard data', 'error');
            
            // Show placeholder content
            this.renderPlaceholder();
        }
    }

    renderPlaceholder() {
        // Show placeholder if data fails to load
        document.getElementById('recent-users-list').innerHTML = '<p class="empty-state">Unable to load user data. Check your connection.</p>';
        document.getElementById('top-subjects-list').innerHTML = '<p class="empty-state">Unable to load subject data. Check your connection.</p>';
    }

    renderStats() {
        document.getElementById('stat-users').textContent = this.stats.stats.totalUsers;
        document.getElementById('stat-reviewers').textContent = this.stats.stats.totalReviewers;
        document.getElementById('stat-subjects').textContent = this.stats.stats.totalSubjects;
        document.getElementById('stat-exams').textContent = this.stats.stats.totalExams;
        document.getElementById('stat-avg-score').textContent = this.stats.stats.averageScore + '%';
    }

    renderRecentUsers() {
        const container = document.getElementById('recent-users-list');
        if (this.stats.recentUsers.length === 0) {
            container.innerHTML = '<p class="empty-state">No users yet</p>';
            return;
        }

        container.innerHTML = this.stats.recentUsers.map(user => `
            <div class="user-item">
                <div class="user-info">
                    <div class="user-avatar">${user.first_name.charAt(0)}</div>
                    <div class="user-details">
                        <div class="user-name">${user.first_name} ${user.last_name}</div>
                        <div class="user-email">${user.email}</div>
                    </div>
                </div>
                <div class="user-date">${new Date(user.created_at).toLocaleDateString()}</div>
            </div>
        `).join('');
    }

    renderTopSubjects() {
        const container = document.getElementById('top-subjects-list');
        if (this.stats.topSubjects.length === 0) {
            container.innerHTML = '<p class="empty-state">No subjects yet</p>';
            return;
        }

        container.innerHTML = this.stats.topSubjects.map(subject => `
            <div class="subject-item">
                <div class="subject-name">${subject.subject}</div>
                <div class="subject-count">${subject.count} reviewers</div>
            </div>
        `).join('');
    }
}
