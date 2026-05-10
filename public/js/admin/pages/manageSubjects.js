class ManageSubjects {
    constructor(app) {
        this.app = app;
        this.subjects = [];
    }

    async render() {
        return `
            <div class="page-header">
                <div class="header-top">
                    <h1>Manage Subjects</h1>
                    <p>View and manage all subjects in the system</p>
                </div>
            </div>

            <div class="content-section">
                <div class="subjects-grid" id="subjects-container">
                    <p class="loading">Loading subjects...</p>
                </div>
            </div>
        `;
    }

    async afterRender() {
        try {
            await this.loadSubjects();
        } catch (error) {
            this.app.showToast(error.message || 'Failed to load subjects', 'error');
        }
    }

    async loadSubjects() {
        this.app.showLoading();
        try {
            const data = await this.app.apiCall('/admin/subjects');
            this.app.hideLoading();

            this.subjects = data.subjects;
            this.renderSubjects();
        } catch (error) {
            this.app.hideLoading();
            throw error;
        }
    }

    renderSubjects() {
        const container = document.getElementById('subjects-container');
        if (this.subjects.length === 0) {
            container.innerHTML = '<div class="empty-state"><p>No subjects found</p></div>';
            return;
        }

        container.innerHTML = this.subjects.map(subject => `
            <div class="subject-card">
                <div class="subject-header">
                    <i class="fas fa-book"></i>
                    <h3>${subject.subject}</h3>
                </div>
                <div class="subject-stats">
                    <div class="stat">
                        <div class="stat-label">Reviewers</div>
                        <div class="stat-value">${subject.reviewerCount}</div>
                    </div>
                    <div class="stat">
                        <div class="stat-label">Users</div>
                        <div class="stat-value">${subject.userCount}</div>
                    </div>
                </div>
                <button class="btn btn-small" onclick="manageSubjects.viewSubjectDetails('${subject.subject}')">
                    View Details
                </button>
            </div>
        `).join('');
    }

    async viewSubjectDetails(subject) {
        const subj = this.subjects.find(s => s.subject === subject);
        if (!subj) return;

        const modal = document.createElement('div');
        modal.className = 'modal-backdrop';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>${subject} Details</h2>
                    <button class="modal-close" onclick="this.closest('.modal-backdrop').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="detail-group">
                        <label>Subject Name</label>
                        <p>${subject}</p>
                    </div>
                    <div class="detail-group">
                        <label>Total Reviewers</label>
                        <p>${subj.reviewerCount}</p>
                    </div>
                    <div class="detail-group">
                        <label>Active Users</label>
                        <p>${subj.userCount}</p>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="this.closest('.modal-backdrop').remove()">Close</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }
}
