// ReviewHub Admin App - Main Controller
const ADMIN_API_URL = 'http://localhost:3000/api';

class AdminApp {
    constructor() {
        this.admin = null;
        this.token = null;
        this.currentPage = 'dashboard';
    }

    // Initialize app
    init() {
        this.checkAuth();
        this.setupAuthListeners();
    }

    // Check authentication
    checkAuth() {
        this.token = localStorage.getItem('adminToken');
        const adminData = localStorage.getItem('adminUser');
        const savedPage = localStorage.getItem('adminCurrentPage');
        
        console.log('Checking admin auth...', { token: !!this.token, adminData: !!adminData });
        
        if (this.token && adminData) {
            try {
                this.admin = JSON.parse(adminData);
                if (this.admin.role !== 'Admin') {
                    console.warn('User is not admin role:', this.admin.role);
                    this.logout(false);
                    return;
                }
                this.currentPage = savedPage || 'dashboard';
                console.log('Admin auth valid, showing app');
                this.showApp();
            } catch (error) {
                console.error('Error parsing admin data:', error);
                this.logout(false);
            }
        } else {
            console.log('No admin session found, showing auth');
            this.showAuth();
        }
    }

    // Show/Hide sections
    showAuth() {
        const authContainer = document.getElementById('admin-auth-container');
        const appContainer = document.getElementById('admin-container');
        if (authContainer) authContainer.style.display = 'flex';
        if (appContainer) appContainer.style.display = 'none';
    }

    async showApp() {
        const authContainer = document.getElementById('admin-auth-container');
        const appContainer = document.getElementById('admin-container');
        if (authContainer) authContainer.style.display = 'none';
        if (appContainer) appContainer.style.display = 'flex';
        
        await this.loadNavbar();
        await this.loadSidebar();
        this.updateSidebar();
        this.setupNavigation();
        // Always load dashboard after login
        this.loadPage('dashboard');
    }

    async loadNavbar() {
        const container = document.getElementById('admin-navbar-container');
        if (container.querySelector('.navbar')) return;
        
        const navbarHTML = `
            <nav class="navbar admin-header">
                <div class="navbar-left">
                    <button id="sidebar-toggle" class="sidebar-toggle" title="Toggle Sidebar">
                        <i class="fas fa-bars"></i>
                    </button>
                    <div class="navbar-brand">
                        <span style="color: var(--primary); font-weight: 800; font-size: 1.2rem;">Review<span style="color: var(--text-main);">Hub</span></span>
                    </div>
                </div>
                <div class="header-right-section" style="display: flex; align-items: center; gap: 20px;">
                    <div class="search-container">
                        <i class="fas fa-search"></i>
                        <input type="text" id="navbar-search" placeholder="Search...">
                    </div>
                    <div class="header-actions">
                        <button class="notification-btn" title="Notifications">
                            <i class="fas fa-bell"></i>
                            <span class="notification-badge">3</span>
                        </button>
                        <div class="user-menu" style="position: relative;">
                            <button class="user-profile-dropdown">
                                <div class="user-avatar">A</div>
                                <div class="user-info-text">
                                    <span id="navbar-user-name">Admin</span>
                                    <span>System Administrator</span>
                                </div>
                                <i class="fas fa-chevron-down" style="font-size: 0.7rem; margin-left: 5px; color: var(--text-muted);"></i>
                            </button>
                            <div class="dropdown-menu">
                                <a href="#" class="dropdown-item">
                                    <i class="fas fa-user-circle"></i> Profile
                                </a>
                                <a href="#" class="dropdown-item">
                                    <i class="fas fa-cog"></i> Settings
                                </a>
                                <hr class="dropdown-divider">
                                <button id="admin-logout-btn" class="dropdown-item">
                                    <i class="fas fa-sign-out-alt"></i> Logout
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </nav>
        `;
        
        container.innerHTML = navbarHTML;
        this.setupNavbarActions();
    }

    async loadSidebar() {
        const container = document.getElementById('admin-sidebar-container');
        if (container.querySelector('.sidebar')) return;
        
        const sidebarHTML = `
            <aside id="sidebar" class="sidebar admin-sidebar" style="background: var(--sidebar-bg);">
                <div class="sidebar-header">
                    <div class="sidebar-user-info">
                        <div class="sidebar-user-avatar">A</div>
                        <div class="sidebar-user-details">
                            <div class="sidebar-user-name" id="sidebar-admin-name">Admin</div>
                            <div class="sidebar-user-email" id="sidebar-admin-email">admin@example.com</div>
                        </div>
                    </div>
                </div>

                <nav class="sidebar-nav">
                    <div class="nav-section">
                        <div class="nav-section-title">Main</div>
                        <a href="#" class="nav-link active" data-page="dashboard">
                            <i class="fas fa-chart-line"></i>
                            <span>Dashboard</span>
                        </a>
                    </div>

                    <div class="nav-section">
                        <div class="nav-section-title">Management</div>
                        <a href="#" class="nav-link" data-page="manage-users">
                            <i class="fas fa-users"></i>
                            <span>Manage Users</span>
                        </a>
                        <a href="#" class="nav-link" data-page="manage-reviewers">
                            <i class="fas fa-book-reader"></i>
                            <span>Manage Reviewers</span>
                        </a>
                        <a href="#" class="nav-link" data-page="manage-subjects">
                            <i class="fas fa-layer-group"></i>
                            <span>Manage Subjects</span>
                        </a>
                    </div>

                    <div class="nav-section">
                        <div class="nav-section-title">Monitoring</div>
                        <a href="#" class="nav-link" data-page="reports">
                            <i class="fas fa-chart-bar"></i>
                            <span>Reports & Analytics</span>
                        </a>
                        <a href="#" class="nav-link" data-page="activity">
                            <i class="fas fa-history"></i>
                            <span>Activity Log</span>
                        </a>
                    </div>

                    <div class="nav-section">
                        <div class="nav-section-title">Configuration</div>
                        <a href="#" class="nav-link" data-page="settings">
                            <i class="fas fa-sliders-h"></i>
                            <span>System Settings</span>
                        </a>
                    </div>
                </nav>

                <div class="sidebar-footer">
                    <div class="sidebar-info">
                        <div class="info-icon">
                            <i class="fas fa-info-circle"></i>
                        </div>
                        <div class="info-text">
                            <span class="info-label">ReviewHub Admin</span>
                            <span class="info-version">v1.0.0</span>
                        </div>
                    </div>
                </div>
            </aside>
        `;
        
        container.innerHTML = sidebarHTML;
        this.setupSidebarToggle();
    }

    setupSidebarToggle() {
        const btn = document.getElementById('sidebar-toggle');
        const sidebar = document.getElementById('sidebar');
        const main = document.querySelector('.main-content');
        const navbar = document.querySelector('.navbar');
        const collapsed = localStorage.getItem('adminSidebarCollapsed') === 'true';

        if (collapsed) {
            sidebar.classList.add('collapsed');
            main.classList.add('sidebar-collapsed');
            navbar.classList.add('sidebar-collapsed');
        }

        btn.addEventListener('click', () => {
            const isCollapsed = sidebar.classList.toggle('collapsed');
            main.classList.toggle('sidebar-collapsed', isCollapsed);
            navbar.classList.toggle('sidebar-collapsed', isCollapsed);
            localStorage.setItem('adminSidebarCollapsed', isCollapsed);
        });
    }

    setupNavbarActions() {
        const userMenuBtn = document.querySelector('.user-profile-dropdown');
        const dropdownMenu = document.querySelector('.dropdown-menu');

        if (userMenuBtn && dropdownMenu) {
            userMenuBtn.addEventListener('click', () => {
                dropdownMenu.classList.toggle('active');
            });

            document.addEventListener('click', (e) => {
                if (!e.target.closest('.user-menu')) {
                    dropdownMenu.classList.remove('active');
                }
            });
        }

        document.getElementById('admin-logout-btn').addEventListener('click', () => this.logout());
    }

    // Update sidebar user info
    updateSidebar() {
        if (this.admin) {
            document.getElementById('sidebar-admin-name').textContent = 
                `${this.admin.first_name} ${this.admin.last_name}`;
            document.getElementById('sidebar-admin-email').textContent = this.admin.email;
            document.getElementById('navbar-user-name').textContent = this.admin.first_name;
        }
    }

    // Setup auth listeners
    setupAuthListeners() {
        document.getElementById('admin-login-form').addEventListener('submit', (e) => this.handleAdminLogin(e));
        document.getElementById('admin-show-forgot').addEventListener('click', (e) => {
            e.preventDefault();
            this.showToast('Password reset feature coming soon!', 'info');
        });
    }

    // Handle admin login
    async handleAdminLogin(e) {
        e.preventDefault();
        
        const email = document.getElementById('admin-login-email').value.trim();
        const password = document.getElementById('admin-login-password').value;

        // Validation
        if (!email || !password) {
            this.showToast('Email and password are required', 'error');
            return;
        }

        if (password.length < 6) {
            this.showToast('Password must be at least 6 characters', 'error');
            return;
        }

        try {
            this.showLoading();
            
            const response = await fetch(`${ADMIN_API_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();
            this.hideLoading();

            if (!response.ok) {
                this.showToast(data.error || 'Login failed', 'error');
                return;
            }

            if (!data.token || !data.user) {
                this.showToast('Invalid response from server', 'error');
                return;
            }

            // Check if user is admin
            if (data.user.role !== 'Admin') {
                this.showToast('Admin access required. You do not have permission to access this panel.', 'error');
                return;
            }

            // Set admin credentials
            this.token = data.token;
            this.admin = data.user;
            localStorage.setItem('adminToken', this.token);
            localStorage.setItem('adminUser', JSON.stringify(this.admin));
            
            // Clear form
            document.getElementById('admin-login-form').reset();
            
            // Show app and redirect to dashboard
            this.showApp();
            this.showToast('Admin login successful! Welcome back.', 'success');
            
        } catch (error) {
            this.hideLoading();
            console.error('Login error:', error);
            this.showToast(error.message || 'Login failed. Please try again.', 'error');
        }
    }

    // Setup navigation
    setupNavigation() {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = link.dataset.page;
                this.loadPage(page);
            });
        });
    }

    // Load page
    loadPage(page) {
        this.currentPage = page;
        localStorage.setItem('adminCurrentPage', page);
        
        // Update active nav link
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            if (link.dataset.page === page) {
                link.classList.add('active');
            }
        });

        const content = document.getElementById('admin-page-content');
        content.classList.remove('fade-in');
        content.innerHTML = '';
        
        // Trigger reflow to restart animation
        void content.offsetWidth;
        content.classList.add('fade-in');

        // Load page content
        switch(page) {
            case 'dashboard':
                this.loadDashboardPage(content);
                break;
            case 'manage-users':
                this.loadManageUsersPage(content);
                break;
            case 'manage-reviewers':
                this.loadManageReviewersPage(content);
                break;
            case 'manage-subjects':
                this.loadManageSubjectsPage(content);
                break;
            case 'reports':
                this.loadReportsPage(content);
                break;
            case 'activity':
                this.loadActivityPage(content);
                break;
            case 'settings':
                this.loadSettingsPage(content);
                break;
        }
    }

    // Page loaders
    async loadDashboardPage(content) {
        window.adminDashboard = new AdminDashboard(this);
        content.innerHTML = await window.adminDashboard.render();
        if (window.adminDashboard.afterRender) await window.adminDashboard.afterRender();
    }

    async loadManageUsersPage(content) {
        window.manageUsers = new ManageUsers(this);
        content.innerHTML = await window.manageUsers.render();
        if (window.manageUsers.afterRender) await window.manageUsers.afterRender();
    }

    async loadManageReviewersPage(content) {
        window.manageReviewers = new ManageReviewers(this);
        content.innerHTML = await window.manageReviewers.render();
        if (window.manageReviewers.afterRender) await window.manageReviewers.afterRender();
    }

    async loadManageSubjectsPage(content) {
        window.manageSubjects = new ManageSubjects(this);
        content.innerHTML = await window.manageSubjects.render();
        if (window.manageSubjects.afterRender) await window.manageSubjects.afterRender();
    }

    async loadReportsPage(content) {
        window.reportsAnalytics = new ReportsAnalytics(this);
        content.innerHTML = await window.reportsAnalytics.render();
        if (window.reportsAnalytics.afterRender) await window.reportsAnalytics.afterRender();
    }

    async loadActivityPage(content) {
        content.innerHTML = '<h1>Activity Log</h1><p>Coming soon...</p>';
    }

    async loadSettingsPage(content) {
        window.systemSettings = new SystemSettings(this);
        content.innerHTML = await window.systemSettings.render();
        if (window.systemSettings.afterRender) await window.systemSettings.afterRender();
    }

    // API Call Helper
    async apiCall(endpoint, options = {}) {
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.token}`
            }
        };

        try {
            const response = await fetch(`${ADMIN_API_URL}${endpoint}`, {
                ...defaultOptions,
                ...options,
                headers: { ...defaultOptions.headers, ...options.headers }
            });

            // Handle 401 - token expired or invalid
            if (response.status === 401) {
                console.warn('Admin token expired or invalid');
                this.logout(false);
                throw new Error('Session expired. Please login again.');
            }

            // Handle 403 - forbidden
            if (response.status === 403) {
                throw new Error('You do not have permission to access this resource');
            }

            // Handle 404 - not found
            if (response.status === 404) {
                throw new Error('Resource not found');
            }

            // Handle other errors
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || `Server error: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('API Call Error:', error);
            throw error;
        }
    }

    // Logout
    logout(showMessage = true) {
        const logoutConfirm = () => {
            // Clear all admin data
            localStorage.removeItem('adminToken');
            localStorage.removeItem('adminUser');
            localStorage.removeItem('adminCurrentPage');
            localStorage.removeItem('adminSidebarCollapsed');
            
            this.token = null;
            this.admin = null;
            this.currentPage = 'dashboard';

            // Redirect to landing page immediately
            window.location.href = '/';
        };

        ConfirmModal.show({
            title: 'Logout',
            message: 'Are you sure you want to logout?',
            confirmText: 'Logout',
            cancelText: 'Cancel',
            type: 'warning',
            onConfirm: logoutConfirm
        });
    }

    // Toast notifications
    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
                <span>${message}</span>
            </div>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;
        container.appendChild(toast);

        setTimeout(() => {
            toast.remove();
        }, 4000);
    }

    // Loading indicator
    showLoading() {
        let loader = document.getElementById('page-loader');
        if (!loader) {
            loader = document.createElement('div');
            loader.id = 'page-loader';
            loader.className = 'page-loader';
            loader.innerHTML = '<div class="loader-spinner"></div>';
            document.body.appendChild(loader);
        }
        loader.style.display = 'flex';
    }

    hideLoading() {
        const loader = document.getElementById('page-loader');
        if (loader) loader.style.display = 'none';
    }
}
