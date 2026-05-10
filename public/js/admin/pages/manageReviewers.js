class ManageReviewers {
    constructor(app) {
        this.app = app;
        this.reviewers = [];
        this.currentPage = 1;
        this.subjectFilter = '';
    }

    async render() {
        return `
            <div class="page-header">
                <div class="header-top">
                    <h1>Manage Reviewers</h1>
                    <p>View and manage all study reviewers</p>
                </div>
                <div class="header-actions">
                    <div class="search-input-group">
                        <input type="text" id="reviewer-filter" placeholder="Filter by subject..." class="search-input">
                        <i class="fas fa-filter"></i>
                    </div>
                </div>
            </div>

            <div class="content-section">
                <div class="table-responsive">
                    <table class="admin-table">
                        <thead>
                            <tr>
                                <th>Title</th>
                                <th>Subject</th>
                                <th>Created By</th>
                                <th>Difficulty</th>
                                <th>Created</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="reviewers-table-body">
                            <tr><td colspan="6" class="loading-row"><span class="loading">Loading...</span></td></tr>
                        </tbody>
                    </table>
                </div>

                <div class="pagination-container" id="reviewers-pagination">
                    <!-- Pagination will be rendered here -->
                </div>
            </div>
        `;
    }

    async afterRender() {
        try {
            await this.loadReviewers();
            this.setupFilterListener();
        } catch (error) {
            this.app.showToast(error.message || 'Failed to load reviewers', 'error');
        }
    }

    async loadReviewers() {
        this.app.showLoading();
        try {
            const query = this.subjectFilter ? `&subject=${encodeURIComponent(this.subjectFilter)}` : '';
            const data = await this.app.apiCall(`/admin/reviewers?page=${this.currentPage}&limit=10${query}`);
            this.app.hideLoading();

            this.reviewers = data.reviewers;
            this.renderTable();
            this.renderPagination(data.pagination);
        } catch (error) {
            this.app.hideLoading();
            throw error;
        }
    }

    renderTable() {
        const tbody = document.getElementById('reviewers-table-body');
        if (this.reviewers.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="empty-row">No reviewers found</td></tr>';
            return;
        }

        tbody.innerHTML = this.reviewers.map(reviewer => `
            <tr>
                <td>${reviewer.title}</td>
                <td><span class="badge">${reviewer.subject}</span></td>
                <td>${reviewer.first_name} ${reviewer.last_name}</td>
                <td>
                    <span class="difficulty-badge difficulty-${reviewer.difficulty.toLowerCase()}">
                        ${reviewer.difficulty}
                    </span>
                </td>
                <td>${new Date(reviewer.created_at).toLocaleDateString()}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-icon btn-delete" title="Delete" onclick="manageReviewers.deleteReviewer(${reviewer.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    renderPagination(pagination) {
        const container = document.getElementById('reviewers-pagination');
        if (pagination.pages <= 1) {
            container.innerHTML = '';
            return;
        }

        let html = '<div class="pagination">';
        
        if (pagination.page > 1) {
            html += `<button class="pagination-btn" onclick="manageReviewers.goToPage(${pagination.page - 1})">← Previous</button>`;
        }

        for (let i = 1; i <= pagination.pages; i++) {
            if (i === pagination.page) {
                html += `<span class="pagination-current">${i}</span>`;
            } else {
                html += `<button class="pagination-btn" onclick="manageReviewers.goToPage(${i})">${i}</button>`;
            }
        }

        if (pagination.page < pagination.pages) {
            html += `<button class="pagination-btn" onclick="manageReviewers.goToPage(${pagination.page + 1})">Next →</button>`;
        }

        html += '</div>';
        container.innerHTML = html;
    }

    setupFilterListener() {
        const filterInput = document.getElementById('reviewer-filter');
        if (filterInput) {
            filterInput.addEventListener('input', (e) => {
                this.subjectFilter = e.target.value;
                this.currentPage = 1;
                this.loadReviewers();
            });
        }
    }

    goToPage(page) {
        this.currentPage = page;
        this.loadReviewers();
    }

    deleteReviewer(reviewerId) {
        ConfirmModal.show({
            title: 'Delete Reviewer',
            message: 'Are you sure you want to delete this reviewer? Associated flashcards and exam sessions will also be removed.',
            confirmText: 'Delete',
            cancelText: 'Cancel',
            type: 'danger',
            onConfirm: async () => {
                try {
                    this.app.showLoading();
                    await this.app.apiCall(`/admin/reviewers/${reviewerId}`, { method: 'DELETE' });
                    this.app.hideLoading();
                    this.app.showToast('Reviewer deleted successfully', 'success');
                    this.loadReviewers();
                } catch (error) {
                    this.app.hideLoading();
                    this.app.showToast(error.message || 'Failed to delete reviewer', 'error');
                }
            }
        });
    }
}
