// ReviewHub App - Main Controller
const API_URL = 'http://localhost:3000/api';

class ReviewHubApp {
    constructor() {
        this.user = null;
        this.token = null;
        this.currentPage = 'home';
    }

    // Initialize app
    init() {
        this.checkAuth();
        this.setupAuthListeners();
    }

    // Check authentication
    checkAuth() {
        this.token = localStorage.getItem('authToken');
        const userData = localStorage.getItem('user');
        const savedPage = localStorage.getItem('currentPage');
        
        if (this.token && userData) {
            this.user = JSON.parse(userData);
            this.currentPage = savedPage || 'home';
            this.showApp();
        } else {
            this.showAuth();
        }
    }

    // Show/Hide sections
    showAuth() {
        document.getElementById('auth-container').style.display = 'flex';
        document.getElementById('app-container').style.display = 'none';
    }

    async showApp() {
        document.getElementById('auth-container').style.display = 'none';
        document.getElementById('app-container').style.display = 'flex';
        await this.loadNavbar();
        await this.loadSidebar();
        this.updateSidebar();
        this.setupNavigation();
        this.loadPage(this.currentPage);
    }

    async loadNavbar() {
        const container = document.getElementById('navbar-container');
        if (container.querySelector('.navbar')) return;
        const res = await fetch('/components/navbar.html');
        container.innerHTML = await res.text();
        this.setupNavbarSearch();
    }

    async loadSidebar() {
        const container = document.getElementById('sidebar-container');
        if (container.querySelector('.sidebar')) return;
        const res = await fetch('/components/sidebar.html');
        container.innerHTML = await res.text();
        this.setupSidebarToggle();
    }

    setupSidebarToggle() {
        const btn = document.getElementById('sidebar-toggle');
        const sidebar = document.getElementById('sidebar');
        const main = document.querySelector('.main-content');
        const navbar = document.querySelector('.navbar');
        const collapsed = localStorage.getItem('sidebarCollapsed') === 'true';

        if (collapsed) {
            sidebar.classList.add('collapsed');
            main.classList.add('sidebar-collapsed');
            navbar.classList.add('sidebar-collapsed');
        }

        btn.addEventListener('click', () => {
            const isCollapsed = sidebar.classList.toggle('collapsed');
            main.classList.toggle('sidebar-collapsed', isCollapsed);
            navbar.classList.toggle('sidebar-collapsed', isCollapsed);
            localStorage.setItem('sidebarCollapsed', isCollapsed);
        });
    }

    // Update sidebar user info
    updateSidebar() {
        if (this.user) {
            document.getElementById('sidebar-user-name').textContent = 
                `${this.user.first_name} ${this.user.last_name}`;
            document.getElementById('sidebar-user-email').textContent = this.user.email;
        }
    }

    // Setup auth listeners
    setupAuthListeners() {
        // Check URL hash for register
        if (window.location.hash === '#register') {
            document.getElementById('login-section').style.display = 'none';
            document.getElementById('register-section').style.display = 'block';
        }

        // Toggle between login and register
        document.getElementById('show-register').addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById('login-section').style.display = 'none';
            document.getElementById('register-section').style.display = 'block';
            document.getElementById('forgot-section').style.display = 'none';
        });

        document.getElementById('show-login').addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById('register-section').style.display = 'none';
            document.getElementById('login-section').style.display = 'block';
            document.getElementById('forgot-section').style.display = 'none';
        });

        document.getElementById('show-forgot').addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById('login-section').style.display = 'none';
            document.getElementById('register-section').style.display = 'none';
            document.getElementById('forgot-section').style.display = 'block';
        });

        document.getElementById('show-login-from-forgot').addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById('forgot-section').style.display = 'none';
            document.getElementById('login-section').style.display = 'block';
            document.getElementById('register-section').style.display = 'none';
        });

        // Form submissions
        document.getElementById('login-form').addEventListener('submit', (e) => this.handleLogin(e));
        document.getElementById('register-form').addEventListener('submit', (e) => this.handleRegister(e));
        document.getElementById('forgot-form').addEventListener('submit', (e) => this.handleForgotPassword(e));
        this.setupOTPVerification();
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

        document.getElementById('logout-btn').addEventListener('click', () => this.handleLogout());
    }

    // Handle login
    async handleLogin(e) {
        e.preventDefault();
        
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        try {
            this.showLoading();
            
            // Make login request WITHOUT using apiCall (to avoid 401 loop)
            const response = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();
            this.hideLoading();

            if (!response.ok) {
                throw new Error(data.error || 'Login failed');
            }

            if (data.token) {
                // Check if user is admin
                if (data.user && data.user.role === 'Admin') {
                    // Redirect to admin dashboard
                    localStorage.setItem('adminToken', data.token);
                    localStorage.setItem('adminUser', JSON.stringify(data.user));
                    this.showToast('Admin login successful!', 'success');
                    setTimeout(() => {
                        window.location.href = '/admin.html';
                    }, 500);
                } else {
                    // Regular user login
                    this.token = data.token;
                    this.user = data.user;
                    localStorage.setItem('authToken', this.token);
                    localStorage.setItem('user', JSON.stringify(this.user));
                    
                    // THEN show app
                    this.showApp();
                    this.showToast('Login successful!', 'success');
                }
            }
        } catch (error) {
            this.hideLoading();
            this.showToast(error.message || 'Login failed', 'error');
        }
    }

    // OTP Pre-registration verification logic
    setupOTPVerification() {
        const regForm = document.getElementById('register-form');
        if (!regForm) return;

        const emailInput = document.getElementById('register-email');
        const createBtn = regForm.querySelector('button[type="submit"]');
        createBtn.disabled = true; // Simula pa lang, disabled na ang Create Account

        // Inject OTP UI
        const otpHTML = `
            <div id="otp-section" style="margin-bottom: 15px; display:none;">
                <label>Verification Code *</label>
                <div style="display: flex; gap: 10px;">
                    <input type="text" id="otp-code" placeholder="6-digit code" style="flex:1">
                    <button type="button" id="btn-verify-otp" style="padding: 10px; background: #2D5F3F; color: white; border: none; border-radius: 5px; cursor: pointer;">Verify</button>
                </div>
            </div>
            <button type="button" id="btn-send-otp" style="margin-bottom: 15px; width: 100%; padding: 10px; background: #f0f0f0; border: 1px solid #ccc; border-radius: 5px; cursor: pointer;">Send Verification Code to Email</button>
        `;
        
        emailInput.insertAdjacentHTML('afterend', otpHTML);

        const sendBtn = document.getElementById('btn-send-otp');
        const verifyBtn = document.getElementById('btn-verify-otp');
        const otpSection = document.getElementById('otp-section');

        // Event: I-send ang OTP
        sendBtn.addEventListener('click', async () => {
            const email = emailInput.value;
            if (!email.includes('@')) return this.showToast('Please enter a valid email', 'error');

            try {
                this.showLoading('Sending code...');
                const res = await fetch(`${API_URL}/auth/send-otp`, {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ email })
                });
                const data = await res.json();
                this.hideLoading();

                if (res.ok) {
                    this.showToast(data.message, 'success');
                    otpSection.style.display = 'block';
                    sendBtn.textContent = 'Resend Code';
                } else {
                    this.showToast(data.error, 'error');
                }
            } catch (err) { this.hideLoading(); }
        });

        // Event: I-verify ang OTP
        verifyBtn.addEventListener('click', async () => {
            const email = emailInput.value;
            const code = document.getElementById('otp-code').value;

            try {
                this.showLoading('Verifying...');
                const res = await fetch(`${API_URL}/auth/verify-otp`, {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ email, code })
                });
                const data = await res.json();
                this.hideLoading();

                if (res.ok) {
                    this.showToast('Email Verified!', 'success');
                    createBtn.disabled = false; // PUWEDE NA MAG REGISTER!
                    verifyBtn.disabled = true;
                    verifyBtn.textContent = '✓ Verified';
                    verifyBtn.style.background = '#aaa';
                    emailInput.readOnly = true; // Hindi na pwedeng palitan ang email
                    document.getElementById('otp-code').readOnly = true;
                    sendBtn.style.display = 'none';
                    this.verifiedOTP = code; // I-save para sa final registration
                } else {
                    this.showToast(data.error, 'error');
                }
            } catch (err) { this.hideLoading(); }
        });
    }

    // Handle register
    async handleRegister(e) {
        e.preventDefault();
        
        const password = document.getElementById('register-password').value;
        const confirmPassword = document.getElementById('register-confirm-password').value;

        // I-check kung magkatugma ang passwords
        if (password !== confirmPassword) {
            return this.showToast('Passwords do not match! Pakisigurado na pareho ang tinype mo.', 'error');
        }

        const formData = {
            first_name: document.getElementById('register-firstname').value,
            last_name: document.getElementById('register-lastname').value,
            email: document.getElementById('register-email').value,
            password: password,
            grade_level: document.getElementById('register-grade').value,
            school: document.getElementById('register-school').value,
            otp_code: this.verifiedOTP // Isama ang verified code
        };

        try {
            this.showLoading();
            
            // Make register request WITHOUT using apiCall
            const response = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            const data = await response.json();
            this.hideLoading();

            if (!response.ok) {
                throw new Error(data.error || 'Registration failed');
            }

            // Pagkatapos ng registration, sabihan ang user na mag-verify
            this.showToast(data.message || 'Registration successful! Check your email.', 'success');
            
            // I-reset ang form at ipakita ang login section
            document.getElementById('register-form').reset();
            document.getElementById('show-login').click();

        } catch (error) {
            this.hideLoading();
            this.showToast(error.message || 'Registration failed', 'error');
        }
    }

    // Handle logout
    handleLogout(showMessage = true) {
        ConfirmModal.show({
            title: 'Logout',
            message: 'Are you sure you want to logout? Any unsaved changes will be lost.',
            confirmText: 'Logout',
            cancelText: 'Stay',
            type: 'warning',
            onConfirm: () => {
                localStorage.removeItem('authToken');
                localStorage.removeItem('user');
                localStorage.removeItem('currentPage');
                localStorage.removeItem('adminToken');
                localStorage.removeItem('adminUser');
                this.token = null;
                this.user = null;
                this.currentPage = 'home';
                
                // I-redirect sa landing page at ipakita ang login section
                window.location.href = '/#login';
            }
        });
    }

    // Handle forgot password
    async handleForgotPassword(e) {
        e.preventDefault();
        
        const email = document.getElementById('forgot-email').value;

        this.showLoading();
        this.showToast('Password reset feature coming soon!', 'info');
        this.hideLoading();
        
        // TODO: Implement forgot password API endpoint
        // try {
        //     await this.apiCall('/auth/forgot-password', {
        //         method: 'POST',
        //         body: JSON.stringify({ email })
        //     });
        //     this.hideLoading();
        //     this.showToast('Reset link sent to your email', 'success');
        // } catch (error) {
        //     this.hideLoading();
        //     this.showToast(error.message || 'Failed to send reset link', 'error');
        // }
    }

    // Load page
    loadPage(page) {
        this.currentPage = page;
        localStorage.setItem('currentPage', page);
        
        // Update active nav link
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            if (link.dataset.page === page) {
                link.classList.add('active');
            }
        });

        const content = document.getElementById('page-content');
        content.classList.remove('fade-in');
        content.innerHTML = '';
        
        // Trigger reflow to restart animation
        void content.offsetWidth;
        content.classList.add('fade-in');

        // Load page content
        switch(page) {
            case 'home':
                this.loadHomePage(content);
                break;
            case 'library':
                this.loadLibraryPage(content);
                break;
            case 'flashcards':
                this.loadFlashcardsPage(content);
                break;
            case 'exam':
                this.loadExamPage(content);
                break;
            case 'notes':
                this.loadNotesPage(content);
                break;
            case 'progress':
                this.loadProgressPage(content);
                break;
            case 'settings':
                this.loadSettingsPage(content);
                break;
        }
    }

    // Page loaders using dedicated page classes
    async loadHomePage(content) {
        window.homePage = new HomePage(this);
        content.innerHTML = await window.homePage.render();
        if (window.homePage.afterRender) await window.homePage.afterRender();
    }

    async loadLibraryPage(content) {
        window.libraryPage = new LibraryPage(this);
        content.innerHTML = await window.libraryPage.render();
        if (window.libraryPage.afterRender) await window.libraryPage.afterRender();
    }

    async loadFlashcardsPage(content) {
        window.flashcardsPage = new FlashcardsPage(this);
        content.innerHTML = await window.flashcardsPage.render();
        if (window.flashcardsPage.afterRender) await window.flashcardsPage.afterRender();
    }

    async loadExamPage(content) {
        window.examPage = new ExamPage(this);
        content.innerHTML = await window.examPage.render();
        if (window.examPage.afterRender) await window.examPage.afterRender();
    }

    async loadNotesPage(content) {
        window.notesPage = new NotesPage(this);
        content.innerHTML = await window.notesPage.render();
        if (window.notesPage.afterRender) await window.notesPage.afterRender();
    }

    async loadProgressPage(content) {
        window.progressPage = new ProgressPage(this);
        content.innerHTML = await window.progressPage.render();
        if (window.progressPage.afterRender) await window.progressPage.afterRender();
    }

    async loadSettingsPage(content) {
        window.settingsPage = new SettingsPage(this);
        content.innerHTML = await window.settingsPage.render();
        if (window.settingsPage.afterRender) await window.settingsPage.afterRender();
    }

    // Helper: Update user display
    updateUserDisplay() {
        this.updateSidebar();
    }

    // Track recently viewed reviewer
    trackRecentlyViewed(reviewer) {
        let list = JSON.parse(localStorage.getItem('recentlyViewed') || '[]');
        list = list.filter(r => r.id !== reviewer.id);
        list.unshift({ ...reviewer, viewedAt: new Date().toISOString() });
        localStorage.setItem('recentlyViewed', JSON.stringify(list.slice(0, 10)));
    }

    // Setup navbar search
    setupNavbarSearch() {
        const input = document.getElementById('navbarSearchInput');
        const results = document.getElementById('navbarSearchResults');
        if (!input || !results) return;

        let allReviewers = [];
        let debounceTimer;

        const fetchReviewers = async () => {
            if (allReviewers.length === 0) {
                try { allReviewers = await this.apiCall('/api/reviewers'); } catch(e) { return; }
            }
        };

        input.addEventListener('focus', fetchReviewers);

        input.addEventListener('input', () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                const q = input.value.trim().toLowerCase();
                if (!q) { results.classList.remove('open'); return; }

                const matches = allReviewers.filter(r =>
                    r.title.toLowerCase().includes(q) || r.subject.toLowerCase().includes(q)
                ).slice(0, 6);

                if (matches.length === 0) {
                    results.innerHTML = '<div class="search-result-empty">No reviewers found</div>';
                } else {
                    results.innerHTML = matches.map(r => `
                        <div class="search-result-item" onclick="app.trackRecentlyViewed(${JSON.stringify(r).replace(/"/g, '&quot;')}); app.loadPage('library'); document.getElementById('navbarSearchInput').value=''; document.getElementById('navbarSearchResults').classList.remove('open');">
                            <div class="search-result-icon"><i class="fas fa-book"></i></div>
                            <div>
                                <div class="search-result-title">${r.title}</div>
                                <div class="search-result-meta">${r.subject} · ${r.difficulty}</div>
                            </div>
                        </div>
                    `).join('');
                }
                results.classList.add('open');
            }, 200);
        });

        document.addEventListener('click', (e) => {
            if (!e.target.closest('#navbarSearch')) {
                results.classList.remove('open');
            }
        });
    }

    // Helper: API Call
    async apiCall(endpoint, options = {}) {
        const isFormData = options.isFormData;
        delete options.isFormData;

        const defaultOptions = {
            headers: isFormData ? {} : {
                'Content-Type': 'application/json'
            }
        };

        if (this.token) {
            defaultOptions.headers['Authorization'] = `Bearer ${this.token}`;
        }

        // Remove leading /api if present to avoid double /api/api/
        const cleanEndpoint = endpoint.startsWith('/api/') ? endpoint.substring(4) : endpoint;

        const response = await fetch(`${API_URL}${cleanEndpoint}`, {
            ...defaultOptions,
            ...options,
            headers: {
                ...defaultOptions.headers,
                ...options.headers
            }
        });

        const data = await response.json();

        if (response.status === 401) {
            this.handleLogout(false);
            throw new Error('Session expired. Please login again.');
        }

        if (!response.ok) {
            throw new Error(data.error || 'Request failed');
        }

        return data;
    }

    // Helper: Show Loading
    showLoading(message = 'Loading...') {
        const spinner = document.getElementById('loading-spinner');
        spinner.querySelector('p').textContent = message;
        spinner.style.display = 'flex';
    }

    // Helper: Hide Loading
    hideLoading() {
        document.getElementById('loading-spinner').style.display = 'none';
    }

    // Helper: Show Toast
    showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        const icon = type === 'success' ? 'check-circle' : 
                     type === 'error' ? 'exclamation-circle' : 'info-circle';
        
        toast.innerHTML = `
            <i class="fas fa-${icon}"></i>
            <span>${message}</span>
        `;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.classList.add('fade-out');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    window.app = new ReviewHubApp();
    window.app.init();
});
