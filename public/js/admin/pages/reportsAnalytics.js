class ReportsAnalytics {
    constructor(app) {
        this.app = app;
        this.reportType = 'daily';
    }

    async render() {
        return `
            <div class="page-header">
                <div class="header-top">
                    <h1>Reports & Analytics</h1>
                    <p>System activity and performance metrics</p>
                </div>
                <div class="header-actions">
                    <select id="report-type-filter" class="form-control">
                        <option value="daily">Today</option>
                        <option value="weekly">This Week</option>
                        <option value="monthly">This Month</option>
                    </select>
                </div>
            </div>

            <div class="content-section">
                <div class="reports-grid">
                    <!-- User Growth -->
                    <div class="report-card">
                        <h3>User Growth</h3>
                        <div id="user-growth-chart" class="chart-placeholder">
                            <p>Loading...</p>
                        </div>
                    </div>

                    <!-- Exam Performance -->
                    <div class="report-card">
                        <h3>Exam Performance</h3>
                        <div id="exam-performance-chart" class="chart-placeholder">
                            <p>Loading...</p>
                        </div>
                    </div>

                    <!-- Activity by Type -->
                    <div class="report-card">
                        <h3>Activity by Type</h3>
                        <div id="activity-chart" class="chart-placeholder">
                            <p>Loading...</p>
                        </div>
                    </div>

                    <!-- Subject Popularity -->
                    <div class="report-card">
                        <h3>Subject Popularity</h3>
                        <div id="subjects-chart" class="chart-placeholder">
                            <p>Loading...</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    async afterRender() {
        try {
            this.setupFilterListener();
            await this.loadReports();
        } catch (error) {
            this.app.showToast(error.message || 'Failed to load reports', 'error');
        }
    }

    setupFilterListener() {
        const filterSelect = document.getElementById('report-type-filter');
        if (filterSelect) {
            filterSelect.addEventListener('change', (e) => {
                this.reportType = e.target.value;
                this.loadReports();
            });
        }
    }

    async loadReports() {
        this.app.showLoading();
        try {
            const data = await this.app.apiCall(`/admin/reports?type=${this.reportType}`);
            this.app.hideLoading();

            this.renderUserGrowth(data.userGrowth);
            this.renderExamPerformance(data.examPerformance);
            this.renderActivity(data.activityByType);
            this.renderSubjectPopularity(data.subjectPopularity);
        } catch (error) {
            this.app.hideLoading();
            throw error;
        }
    }

    renderUserGrowth(data) {
        const container = document.getElementById('user-growth-chart');
        if (!data || data.length === 0) {
            container.innerHTML = '<p class="empty">No data available</p>';
            return;
        }

        let html = '<div class="chart-list">';
        data.forEach(item => {
            html += `
                <div class="chart-item">
                    <span class="chart-label">${new Date(item.date).toLocaleDateString()}</span>
                    <div class="chart-bar">
                        <div class="bar-fill" style="width: ${Math.min(item.count * 10, 100)}%"></div>
                    </div>
                    <span class="chart-value">${item.count}</span>
                </div>
            `;
        });
        html += '</div>';
        container.innerHTML = html;
    }

    renderExamPerformance(data) {
        const container = document.getElementById('exam-performance-chart');
        if (!data || data.length === 0) {
            container.innerHTML = '<p class="empty">No data available</p>';
            return;
        }

        let html = '<div class="chart-list">';
        data.forEach(item => {
            const avgScore = parseFloat(item.avgScore || 0).toFixed(2);
            html += `
                <div class="chart-item">
                    <span class="chart-label">${new Date(item.date).toLocaleDateString()}</span>
                    <div class="chart-bar">
                        <div class="bar-fill" style="width: ${avgScore}%"></div>
                    </div>
                    <span class="chart-value">${avgScore}% (${item.totalExams} exams)</span>
                </div>
            `;
        });
        html += '</div>';
        container.innerHTML = html;
    }

    renderActivity(data) {
        const container = document.getElementById('activity-chart');
        if (!data || data.length === 0) {
            container.innerHTML = '<p class="empty">No data available</p>';
            return;
        }

        let html = '<div class="activity-list">';
        data.forEach(item => {
            html += `
                <div class="activity-item">
                    <span class="activity-type">${item.action_type}</span>
                    <span class="activity-count">${item.count} events</span>
                </div>
            `;
        });
        html += '</div>';
        container.innerHTML = html;
    }

    renderSubjectPopularity(data) {
        const container = document.getElementById('subjects-chart');
        if (!data || data.length === 0) {
            container.innerHTML = '<p class="empty">No data available</p>';
            return;
        }

        let html = '<div class="subject-list">';
        data.forEach(subject => {
            html += `
                <div class="subject-item">
                    <span class="subject-name">${subject.subject}</span>
                    <div class="subject-bar">
                        <div class="bar-fill" style="width: ${Math.min(subject.usageCount * 15, 100)}%"></div>
                    </div>
                    <span class="subject-count">${subject.usageCount}</span>
                </div>
            `;
        });
        html += '</div>';
        container.innerHTML = html;
    }
}
