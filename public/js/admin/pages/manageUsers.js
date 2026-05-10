class ManageUsers {
    constructor(app) {
        this.app = app;
        this.users = [];
        this.currentPage = 1;
        this.searchQuery = '';
    }

    async render() {
        return `
            <div class="page-header">
                <div class="header-top">
                    <h1>Manage Users</h1>
                    <p>View and manage all registered users</p>
                </div>
                <div class="header-actions">
                    <div class="search-input-group">
                        <input type="text" id="user-search" placeholder="Search users..." class="search-input">
                        <i class="fas fa-search"></i>
                    </div>
                </div>
            </div>

            <div class="content-section">
                <div class="table-responsive">
                    <table class="admin-table">
                        <thead>
                            <tr>
                                <th>User</th>
                                <th>Email</th>
                                <th>Grade</th>
                                <th>School</th>
                                <th>Joined</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="users-table-body">
                            <tr><td colspan="6" class="loading-row"><span class="loading">Loading...</span></td></tr>
                        </tbody>
                    </table>
                </div>

                <div class="pagination-container" id="users-pagination">
                    <!-- Pagination will be rendered here -->
                </div>
            </div>
        `;
    }

    async afterRender() {
        try {
            await this.loadUsers();
            this.setupSearchListener();
            this.setupTableActions();
        } catch (error) {
            this.app.showToast(error.message || 'Failed to load users', 'error');
        }
    }

    async loadUsers() {
        this.app.showLoading();
        try {
            const query = this.searchQuery ? `&search=${encodeURIComponent(this.searchQuery)}` : '';
            const data = await this.app.apiCall(`/admin/users?page=${this.currentPage}&limit=10${query}`);
            this.app.hideLoading();

            this.users = data.users;
            this.renderTable();
            this.renderPagination(data.pagination);
        } catch (error) {
            this.app.hideLoading();
            throw error;
        }
    }

    renderTable() {
        const tbody = document.getElementById('users-table-body');
        if (this.users.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="empty-row">No users found</td></tr>';
            return;
        }

        tbody.innerHTML = this.users.map(user => `
            <tr>
                <td>
                    <div class="user-cell">
                        <div class="user-avatar">${user.first_name.charAt(0)}</div>
                        <div class="user-name-cell">${user.first_name} ${user.last_name}</div>
                    </div>
                </td>
                <td>${user.email}</td>
                <td>${user.grade_level || '-'}</td>
                <td>${user.school || '-'}</td>
                <td>${new Date(user.created_at).toLocaleDateString()}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-icon btn-view" title="View details" onclick="manageUsers.viewUser(${user.id})">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn-icon btn-edit" title="Edit" onclick="manageUsers.editUser(${user.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-icon btn-delete" title="Delete" onclick="manageUsers.deleteUser(${user.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    renderPagination(pagination) {
        const container = document.getElementById('users-pagination');
        if (pagination.pages <= 1) {
            container.innerHTML = '';
            return;
        }

        let html = '<div class="pagination">';
        
        if (pagination.page > 1) {
            html += `<button class="pagination-btn" onclick="manageUsers.goToPage(${pagination.page - 1})">← Previous</button>`;
        }

        for (let i = 1; i <= pagination.pages; i++) {
            if (i === pagination.page) {
                html += `<span class="pagination-current">${i}</span>`;
            } else {
                html += `<button class="pagination-btn" onclick="manageUsers.goToPage(${i})">${i}</button>`;
            }
        }

        if (pagination.page < pagination.pages) {
            html += `<button class="pagination-btn" onclick="manageUsers.goToPage(${pagination.page + 1})">Next →</button>`;
        }

        html += '</div>';
        container.innerHTML = html;
    }

    setupSearchListener() {
        const searchInput = document.getElementById('user-search');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchQuery = e.target.value;
                this.currentPage = 1;
                this.loadUsers();
            });
        }
    }

    setupTableActions() {
        // Actions are handled via onclick attributes
    }

    goToPage(page) {
        this.currentPage = page;
        this.loadUsers();
    }

    async viewUser(userId) {
        try {
            this.app.showLoading();
            const data = await this.app.apiCall(`/admin/users/${userId}`);
            this.app.hideLoading();

            const user = data.user;
            const stats = data.stats;

            const modal = document.createElement('div');
            modal.className = 'modal-backdrop';
            modal.innerHTML = `
                <div class="modal-content">
                    <div class="modal-header">
                        <h2>User Details</h2>
                        <button class="modal-close" onclick="this.closest('.modal-backdrop').remove()">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <div class="modal-body">
                        <div class="detail-group">
                            <label>Name</label>
                            <p>${user.first_name} ${user.last_name}</p>
                        </div>
                        <div class="detail-group">
                            <label>Email</label>
                            <p>${user.email}</p>
                        </div>
                        <div class="detail-group">
                            <label>Grade Level</label>
                            <p>${user.grade_level || '-'}</p>
                        </div>
                        <div class="detail-group">
                            <label>School</label>
                            <p>${user.school || '-'}</p>
                        </div>
                        <div class="detail-group">
                            <label>Joined</label>
                            <p>${new Date(user.created_at).toLocaleDateString()}</p>
                        </div>

                        <hr>

                        <h3>User Statistics</h3>
                        <div class="stats-grid">
                            <div class="stat-box">
                                <div class="stat-label">Reviewers</div>
                                <div class="stat-value">${stats.reviewers}</div>
                            </div>
                            <div class="stat-box">
                                <div class="stat-label">Notes</div>
                                <div class="stat-value">${stats.notes}</div>
                            </div>
                            <div class="stat-box">
                                <div class="stat-label">Flashcards</div>
                                <div class="stat-value">${stats.flashcards}</div>
                            </div>
                            <div class="stat-box">
                                <div class="stat-label">Exams Taken</div>
                                <div class="stat-value">${stats.exams}</div>
                            </div>
                            <div class="stat-box">
                                <div class="stat-label">Avg Score</div>
                                <div class="stat-value">${stats.examStats.average}%</div>
                            </div>
                            <div class="stat-box">
                                <div class="stat-label">Best Score</div>
                                <div class="stat-value">${stats.examStats.best}%</div>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-secondary" onclick="this.closest('.modal-backdrop').remove()">Close</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        } catch (error) {
            this.app.showToast(error.message || 'Failed to load user details', 'error');
        }
    }

    editUser(userId) {
        this.app.showToast('Edit feature coming soon', 'info');
    }

    deleteUser(userId) {
        ConfirmModal.show({
            title: 'Delete User',
            message: 'Are you sure you want to delete this user? All associated data will be removed.',
            confirmText: 'Delete',
            cancelText: 'Cancel',
            type: 'danger',
            onConfirm: async () => {
                try {
                    this.app.showLoading();
                    await this.app.apiCall(`/admin/users/${userId}`, { method: 'DELETE' });
                    this.app.hideLoading();
                    this.app.showToast('User deleted successfully', 'success');
                    this.loadUsers();
                } catch (error) {
                    this.app.hideLoading();
                    this.app.showToast(error.message || 'Failed to delete user', 'error');
                }
            }
        });
    }
}
