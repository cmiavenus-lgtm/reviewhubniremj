class LibraryPage {
    constructor(app) {
        this.app = app;
        this.reviewers = [];
        this.filteredReviewers = [];
        this.subjects = [];
        this.activities = [];
        this.selectedSubject = null;
        this.activityLimit = 7;
        this.sortBy = 'newest';
        this.currentPage = 1;
        this.itemsPerPage = 20;
        this.recentlyViewed = JSON.parse(localStorage.getItem('recentlyViewed') || '[]');
        this.subjectColors = [
            '#2D5F3F', '#7CB342', '#0EA5E9', '#8B5CF6', 
            '#EC4899', '#F59E0B', '#10B981', '#6366F1',
            '#14B8A6', '#F97316', '#06B6D4', '#A855F7'
        ];
    }

    getSubjectColor(subjectName) {
        const subject = this.subjects.find(s => s.name === subjectName);
        if (subject && subject.color) {
            return subject.color;
        }
        let hash = 0;
        for (let i = 0; i < subjectName.length; i++) {
            hash = subjectName.charCodeAt(i) + ((hash << 5) - hash);
        }
        return this.subjectColors[Math.abs(hash) % this.subjectColors.length];
    }

    renderSkeleton() {
        return `
            <div class="library-container">
                <div class="library-left-panel">
                    <div class="panel-header">
                        <span class="panel-title">My Subjects</span>
                    </div>
                    ${[1,2,3].map(() => '<div class="skeleton-line" style="width: 100%; margin-bottom: 8px;"></div>').join('')}
                </div>
                <div class="library-main-content">
                    <div class="library-top-bar">
                        <div class="skeleton-line" style="width: 200px; height: 32px;"></div>
                        <div class="skeleton-line" style="width: 180px; height: 40px; border-radius: 50px;"></div>
                    </div>
                    <div class="library-toolbar">
                        <div class="skeleton-line" style="width: 320px; height: 36px;"></div>
                        <div style="display: flex; gap: 12px;">
                            <div class="skeleton-line" style="width: 150px; height: 36px;"></div>
                            <div class="skeleton-line" style="width: 200px; height: 36px;"></div>
                        </div>
                    </div>
                    ${[1,2,3,4].map(() => '<div class="skeleton-line" style="width: 100%; height: 60px; margin: 16px 0;"></div>').join('')}
                </div>
                <div class="library-right-panel">
                    <div class="activity-header">
                        <span class="panel-title">Recent Activity</span>
                    </div>
                    ${[1,2,3].map(() => '<div class="activity-skeleton"><div class="skeleton-line" style="width: 80%;"></div><div class="skeleton-line" style="width: 100%; margin-top: 4px;"></div></div>').join('')}
                </div>
            </div>
        `;
    }

    async render() {
        // Show skeleton loaders immediately
        const skeletonHTML = this.renderSkeleton();
        
        // Fetch data
        this.reviewers = await this.fetchReviewers();
        this.subjects = await this.fetchSubjects();
        this.activities = await this.fetchActivity();
        this.filteredReviewers = [...this.reviewers];

        // Setup keyboard shortcuts
        this.setupKeyboardShortcuts();

        return `
            <style>
                /* GitHub-style 3-column Library Page */
                .library-container {
                    display: grid;
                    grid-template-columns: 200px 1fr 220px;
                    gap: 16px;
                    height: calc(100vh - 72px);
                    overflow: hidden;
                }
                .library-left-panel {
                    border-right: 1px solid #E5E7EB;
                    padding-right: 16px;
                    overflow-y: auto;
                }
                .library-main-content {
                    overflow-y: auto;
                    padding: 0 16px 16px 4px;
                    scrollbar-width: none;
                    -ms-overflow-style: none;
                    overflow-x: visible;
                }
                .library-main-content::-webkit-scrollbar {
                    display: none;
                }
                .library-right-panel {
                    overflow-y: hidden;
                    padding-left: 16px;
                    border-left: 1px solid #E5E7EB;
                }
                .panel-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 10px;
                }
                .panel-title {
                    font-size: 12px;
                    font-weight: 600;
                    color: #1A1A2A;
                    font-family: 'Inter', sans-serif;
                }
                .panel-action {
                    font-size: 11px;
                    color: #2D5F3F;
                    background: none;
                    border: none;
                    cursor: pointer;
                    font-family: 'Inter', sans-serif;
                    font-weight: 500;
                }
                .panel-action:hover {
                    text-decoration: underline;
                }
                .subject-list {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                }
                .subject-item {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 6px 10px;
                    border-radius: 6px;
                    cursor: pointer;
                    transition: background 0.15s;
                    font-size: 12px;
                    color: #374151;
                    font-family: 'Inter', sans-serif;
                }
                .subject-item:hover {
                    background: #F1F8F4;
                }
                .subject-item.active {
                    font-weight: 600;
                    color: #2D5F3F;
                    background: #F1F8F4;
                }
                .subject-dot {
                    width: 6px;
                    height: 6px;
                    border-radius: 50%;
                    background: #7CB342;
                    flex-shrink: 0;
                }
                .add-subject-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 6px 10px;
                    margin-top: 6px;
                    font-size: 11px;
                    color: #2D5F3F;
                    background: none;
                    border: none;
                    cursor: pointer;
                    font-family: 'Inter', sans-serif;
                    border-radius: 6px;
                    transition: background 0.15s;
                }
                .add-subject-btn:hover {
                    background: #F1F8F4;
                }
                .empty-subjects {
                    text-align: center;
                    padding: 20px;
                    font-size: 12px;
                    color: #9CA3AF;
                }
                .library-top-bar {
                    padding: 0;
                    border-bottom: none;
                }
                .library-top-bar-row1 {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 12px 0 8px 0;
                }
                .library-top-bar-row2 {
                    display: flex;
                    gap: 6px;
                    padding-bottom: 10px;
                    border-bottom: 1px solid #E5E7EB;
                    flex-wrap: wrap;
                }
                .library-top-title-group {
                    display: flex;
                    align-items: baseline;
                    gap: 10px;
                    min-width: 0;
                    flex: 1;
                }
                .library-top-title-group h1 {
                    white-space: nowrap;
                    flex-shrink: 0;
                }
                .library-top-title-group .lib-subtitle {
                    font-size: 11px;
                    color: #6B7280;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .library-top-actions {
                    display: flex;
                    gap: 8px;
                    align-items: center;
                    flex-shrink: 0;
                    margin-left: 16px;
                }
                .library-title {
                    font-size: 18px;
                    font-weight: 700;
                    color: #1A1A2A;
                    margin: 0;
                    font-family: 'Inter', sans-serif;
                }
                .btn-create-reviewer {
                    background: linear-gradient(135deg, #2D5F3F 0%, #7CB342 100%);
                    color: white;
                    border: none;
                    padding: 6px 14px;
                    border-radius: 50px;
                    font-size: 12px;
                    font-weight: 600;
                    font-family: 'Inter', sans-serif;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    box-shadow: 0 2px 8px rgba(45, 95, 63, 0.2);
                    transition: all 0.2s ease;
                }
                .btn-create-reviewer:hover {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(45, 95, 63, 0.3);
                }
                .library-toolbar {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 10px 0;
                    border-bottom: 1px solid #E5E7EB;
                    gap: 10px;
                }
                .toolbar-search {
                    position: relative;
                    width: 220px;
                }
                .toolbar-search i {
                    position: absolute;
                    left: 12px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: #6B7280;
                    font-size: 14px;
                    pointer-events: none;
                }
                .toolbar-search input {
                    width: 100%;
                    height: 30px;
                    padding: 6px 12px 6px 30px;
                    border: 1px solid #E5E7EB;
                    border-radius: 8px;
                    font-size: 12px;
                    font-family: 'Inter', sans-serif;
                    color: #1A1A2A;
                    background: white;
                    transition: all 0.2s ease;
                    box-sizing: border-box;
                }
                .toolbar-search input:focus {
                    outline: none;
                    border-color: #2D5F3F;
                    box-shadow: 0 0 0 3px rgba(45, 95, 63, 0.1);
                }
                .toolbar-search input::placeholder {
                    color: #9CA3AF;
                }
                .toolbar-filters {
                    display: flex;
                    gap: 8px;
                }
                .toolbar-select {
                    height: 30px;
                    padding: 4px 24px 4px 8px;
                    border: 1px solid #E5E7EB;
                    border-radius: 8px;
                    font-size: 11px;
                    font-family: 'Inter', sans-serif;
                    color: #6B7280;
                    background: white;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    appearance: none;
                    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236B7280' d='M6 9L1 4h10z'/%3E%3C/svg%3E");
                    background-repeat: no-repeat;
                    background-position: right 10px center;
                    box-sizing: border-box;
                }
                .toolbar-select:focus {
                    outline: none;
                    border-color: #2D5F3F;
                    box-shadow: 0 0 0 3px rgba(45, 95, 63, 0.1);
                }
                .reviewers-list {
                    margin-top: 0;
                }
                .reviewer-list-item {
                    display: flex;
                    align-items: center;
                    padding: 10px 0;
                    border-bottom: 1px solid #E5E7EB;
                    transition: all 0.2s ease;
                    animation: fadeInSlide 0.3s ease;
                }
                @keyframes fadeInSlide {
                    from { 
                        opacity: 0; 
                        transform: translateY(10px);
                    }
                    to { 
                        opacity: 1; 
                        transform: translateY(0);
                    }
                }
                .reviewer-list-item:hover {
                    background-color: #F1F8F4;
                    padding-left: 8px;
                    padding-right: 8px;
                    margin-left: -8px;
                    margin-right: -8px;
                    border-radius: 8px;
                }
                .reviewer-info {
                    flex: 1;
                    min-width: 0;
                }
                .reviewer-title {
                    font-size: 13px;
                    font-weight: 600;
                    color: #1A1A2A;
                    margin: 0 0 3px 0;
                    font-family: 'Inter', sans-serif;
                    cursor: pointer;
                    transition: color 0.15s ease;
                }
                .reviewer-title:hover {
                    color: #2D5F3F;
                }
                .reviewer-meta {
                    font-size: 11px;
                    color: #6B7280;
                    display: flex;
                    gap: 12px;
                    align-items: center;
                }
                .reviewer-badge {
                    display: inline-flex;
                    align-items: center;
                    padding: 3px 8px;
                    border-radius: 50px;
                    font-size: 10px;
                    font-weight: 600;
                    margin: 0 16px;
                }
                .badge-easy {
                    background: #2D5F3F;
                    color: white;
                }
                .badge-medium {
                    background: #F59E0B;
                    color: white;
                }
                .badge-hard {
                    background: #DC2626;
                    color: white;
                }
                .reviewer-actions {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                .reviewer-date {
                    font-size: 11px;
                    color: #6B7280;
                    margin-right: 10px;
                    min-width: 70px;
                    text-align: right;
                }
                .action-icon {
                    background: none;
                    border: none;
                    color: #6B7280;
                    font-size: 13px;
                    cursor: pointer;
                    padding: 4px;
                    border-radius: 6px;
                    transition: all 0.15s ease;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    position: relative;
                }
                .action-icon:hover {
                    color: #2D5F3F;
                    background: #F1F8F4;
                    transform: translateY(-2px);
                }
                .action-icon.delete:hover {
                    color: #DC2626;
                    background: #FEE2E2;
                }
                .action-icon::after {
                    content: attr(title);
                    position: absolute;
                    bottom: 100%;
                    left: 50%;
                    transform: translateX(-50%) translateY(-4px);
                    background: #1A1A2A;
                    color: white;
                    padding: 4px 8px;
                    border-radius: 4px;
                    font-size: 11px;
                    white-space: nowrap;
                    opacity: 0;
                    pointer-events: none;
                    transition: opacity 0.2s ease, transform 0.2s ease;
                    font-family: 'Inter', sans-serif;
                    font-weight: 500;
                }
                .action-icon:hover::after {
                    opacity: 1;
                    transform: translateX(-50%) translateY(-8px);
                }
                .empty-library {
                    text-align: center;
                    padding: 80px 20px;
                    animation: fadeIn 0.3s ease;
                }
                .empty-library i {
                    font-size: 48px;
                    color: #9CA3AF;
                    margin-bottom: 16px;
                }
                .empty-library h3 {
                    font-size: 18px;
                    font-weight: 600;
                    color: #1A1A2A;
                    margin: 0 0 8px 0;
                }
                .empty-library p {
                    font-size: 14px;
                    color: #6B7280;
                    margin: 0 0 24px 0;
                }
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                .pagination-container {
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    gap: 8px;
                    padding: 24px 0;
                    margin-top: 16px;
                    border-top: 1px solid #E5E7EB;
                }
                .pagination-btn {
                    background: white;
                    border: 1px solid #E5E7EB;
                    color: #6B7280;
                    padding: 8px 12px;
                    border-radius: 6px;
                    font-size: 13px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    font-family: 'Inter', sans-serif;
                    display: flex;
                    align-items: center;
                    gap: 4px;
                }
                .pagination-btn:hover:not(:disabled) {
                    background: #F1F8F4;
                    border-color: #2D5F3F;
                    color: #2D5F3F;
                }
                .pagination-btn:disabled {
                    opacity: 0.4;
                    cursor: not-allowed;
                }
                .pagination-btn.active {
                    background: linear-gradient(135deg, #2D5F3F 0%, #7CB342 100%);
                    color: white;
                    border-color: transparent;
                }
                .pagination-info {
                    font-size: 13px;
                    color: #6B7280;
                    font-family: 'Inter', sans-serif;
                    padding: 0 12px;
                }
                .activity-list {
                    display: flex;
                    flex-direction: column;
                }
                .activity-item {
                    padding: 8px 0;
                    border-bottom: 1px solid #F3F4F6;
                    position: relative;
                    padding-left: 16px;
                }
                .activity-item::before {
                    content: '';
                    position: absolute;
                    left: 3px;
                    top: 16px;
                    width: 8px;
                    height: 8px;
                    border-radius: 50%;
                    background: #7CB342;
                }
                .activity-item::after {
                    content: '';
                    position: absolute;
                    left: 6.5px;
                    top: 24px;
                    width: 1px;
                    height: calc(100% - 12px);
                    background: #E5E7EB;
                }
                .activity-item:last-child::after {
                    display: none;
                }
                .activity-title {
                    font-size: 11px;
                    font-weight: 600;
                    color: #1A1A2A;
                    margin: 0 0 2px 0;
                    cursor: pointer;
                    font-family: 'Inter', sans-serif;
                }
                .activity-title:hover {
                    color: #2D5F3F;
                }
                .activity-description {
                    font-size: 10px;
                    color: #6B7280;
                    font-style: italic;
                    margin: 0 0 2px 0;
                    line-height: 1.4;
                }
                .activity-time {
                    font-size: 10px;
                    color: #9CA3AF;
                }
                .activity-skeleton {
                    padding: 12px 0;
                    padding-left: 20px;
                }
                .skeleton-line {
                    height: 12px;
                    background: linear-gradient(90deg, #F3F4F6 25%, #E5E7EB 50%, #F3F4F6 75%);
                    background-size: 200% 100%;
                    animation: shimmer 1.5s infinite;
                    border-radius: 6px;
                    margin-bottom: 8px;
                }
                @keyframes shimmer {
                    0% { background-position: 200% 0; }
                    100% { background-position: -200% 0; }
                }
                .activity-empty {
                    text-align: center;
                    padding: 40px 20px;
                    font-size: 12px;
                    color: #9CA3AF;
                }
                .activity-stats {
                    background: #F1F8F4;
                    border-radius: 6px;
                    padding: 10px;
                    margin-top: 10px;
                }
                .stat-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 8px;
                }
                .stat-row:last-child {
                    margin-bottom: 0;
                }
                .stat-label {
                    font-size: 10px;
                    color: #6B7280;
                    font-family: 'Inter', sans-serif;
                }
                .stat-value {
                    font-size: 13px;
                    font-weight: 700;
                    color: #1A1A2A;
                    font-family: 'Inter', sans-serif;
                }
                .activity-header {
                    padding-bottom: 8px;
                    margin-bottom: 10px;
                    border-bottom: 1px solid #E5E7EB;
                }
            </style>

            <div class="library-container">
                <!-- Left Panel: My Subjects -->
                <div class="library-left-panel">
                    <div class="panel-header">
                        <span class="panel-title">My Subjects</span>
                        <button class="panel-action" onclick="libraryPage.openSubjectsModal()">Manage</button>
                    </div>
                    ${this.renderSubjectsList()}
                </div>

                <!-- Main Content -->
                <div class="library-main-content">
                    ${this.renderQuickStats()}
                    
                    <div class="library-top-bar">
                        <div class="library-top-bar-row1">
                            <div class="library-top-title-group">
                                <h1 class="library-title" style="margin: 0; font-size: 18px; font-weight: 700; color: #1A1A2A;">My Library</h1>
                                <span style="color: #D1D5DB; font-size: 14px;">•</span>
                                <span class="lib-subtitle" style="${this.reviewers.length === 0 ? 'font-style: italic;' : ''}">
                                    ${this.reviewers.length === 0 
                                        ? 'No reviewers yet — create your first one' 
                                        : `${this.reviewers.length} reviewer${this.reviewers.length !== 1 ? 's' : ''} across ${[...new Set(this.reviewers.map(r => r.subject))].length} subject${[...new Set(this.reviewers.map(r => r.subject))].length !== 1 ? 's' : ''}`
                                    }
                                </span>
                            </div>
                            <div class="library-top-actions">
                                <button onclick="libraryPage.showKeyboardShortcuts()" style="background: none; border: 1px solid #E5E7EB; color: #6B7280; padding: 5px 10px; border-radius: 50px; font-size: 11px; cursor: pointer; transition: all 0.2s; font-family: 'Inter', sans-serif; font-weight: 500;" onmouseover="this.style.borderColor='#2D5F3F'; this.style.color='#2D5F3F'" onmouseout="this.style.borderColor='#E5E7EB'; this.style.color='#6B7280'">
                                    <i class="fas fa-keyboard"></i> Shortcuts
                                </button>
                                <button class="btn-create-reviewer" onclick="libraryPage.openCreateModal()">
                                    <i class="fas fa-plus"></i> Create New Reviewer
                                </button>
                            </div>
                        </div>
                        <div class="library-top-bar-row2">
                            <button onclick="libraryPage.openAndSwitch('generate')" style="background: #F1F8F4; border: 1px solid #E5E7EB; border-radius: 50px; padding: 4px 10px; font-size: 11px; font-weight: 500; color: #374151; font-family: 'Inter', sans-serif; cursor: pointer; transition: all 0.2s ease;" onmouseover="this.style.background='white'; this.style.borderColor='#2D5F3F'; this.style.color='#2D5F3F'; this.style.boxShadow='0 2px 8px rgba(45,95,63,0.1)'; this.style.transform='translateY(-1px)'" onmouseout="this.style.background='#F1F8F4'; this.style.borderColor='#E5E7EB'; this.style.color='#374151'; this.style.boxShadow='none'; this.style.transform='translateY(0)'">
                                <span style="margin-right: 4px;">⚡</span> Quick Generate
                            </button>
                            <button onclick="libraryPage.openAndSwitch('upload')" style="background: #F1F8F4; border: 1px solid #E5E7EB; border-radius: 50px; padding: 4px 10px; font-size: 11px; font-weight: 500; color: #374151; font-family: 'Inter', sans-serif; cursor: pointer; transition: all 0.2s ease;" onmouseover="this.style.background='white'; this.style.borderColor='#2D5F3F'; this.style.color='#2D5F3F'; this.style.boxShadow='0 2px 8px rgba(45,95,63,0.1)'; this.style.transform='translateY(-1px)'" onmouseout="this.style.background='#F1F8F4'; this.style.borderColor='#E5E7EB'; this.style.color='#374151'; this.style.boxShadow='none'; this.style.transform='translateY(0)'">
                                <span style="margin-right: 4px;">📄</span> Upload Document
                            </button>
                            <button onclick="libraryPage.openAndSwitch('manual')" style="background: #F1F8F4; border: 1px solid #E5E7EB; border-radius: 50px; padding: 4px 10px; font-size: 11px; font-weight: 500; color: #374151; font-family: 'Inter', sans-serif; cursor: pointer; transition: all 0.2s ease;" onmouseover="this.style.background='white'; this.style.borderColor='#2D5F3F'; this.style.color='#2D5F3F'; this.style.boxShadow='0 2px 8px rgba(45,95,63,0.1)'; this.style.transform='translateY(-1px)'" onmouseout="this.style.background='#F1F8F4'; this.style.borderColor='#E5E7EB'; this.style.color='#374151'; this.style.boxShadow='none'; this.style.transform='translateY(0)'">
                                <span style="margin-right: 4px;">✏️</span> Manual
                            </button>
                        </div>
                    </div>

                    <div class="library-toolbar">
                        <div class="toolbar-search">
                            <i class="fas fa-search"></i>
                            <input type="text" id="searchInput" placeholder="Search reviewers..." 
                                oninput="libraryPage.handleSearch(this.value)">
                        </div>
                        <div class="toolbar-filters">
                            <select id="sortFilter" class="toolbar-select" onchange="libraryPage.handleSort()">
                                <option value="newest">Newest First</option>
                                <option value="oldest">Oldest First</option>
                                <option value="alphabetical">A-Z</option>
                                <option value="difficulty">By Difficulty</option>
                            </select>
                            <select id="difficultyFilter" class="toolbar-select" onchange="libraryPage.handleFilter()">
                                <option value="">All Difficulties</option>
                                <option value="Easy">Easy</option>
                                <option value="Medium">Medium</option>
                                <option value="Hard">Hard</option>
                            </select>
                            <select id="gradeLevelFilter" class="toolbar-select" onchange="libraryPage.handleFilter()">
                                <option value="">All Grade Levels</option>
                                <option value="Elementary (Grades 1–6)">Elementary (Grades 1–6)</option>
                                <option value="Junior High School (Grades 7–10)">Junior High School (Grades 7–10)</option>
                                <option value="Senior High School (Grades 11–12)">Senior High School (Grades 11–12)</option>
                                <option value="College">College</option>
                            </select>
                        </div>
                        <div id="clearFilterBtn"></div>
                    </div>

                    ${this.renderRecentlyViewed()}

                    <div class="reviewers-list" id="reviewersGrid">
                        ${this.renderReviewerCards()}
                    </div>
                    
                    ${this.renderPagination()}
                </div>

                <!-- Right Panel: Recent Activity -->
                <div class="library-right-panel">
                    <div class="activity-header">
                        <span class="panel-title">Recent Activity</span>
                    </div>
                    ${this.renderActivityPanel()}
                </div>
            </div>

            <style>
                .modal-github {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0, 0, 0, 0.5);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 10000;
                }
                .modal-content-github {
                    background: white;
                    border-radius: 12px;
                    width: 90%;
                    max-width: 720px;
                    max-height: 90vh;
                    overflow: hidden;
                    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
                    display: flex;
                    flex-direction: column;
                }
                .modal-header-github {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 16px 24px;
                    border-bottom: 1px solid #E5E7EB;
                }
                .modal-title-github {
                    font-size: 18px;
                    font-weight: 600;
                    color: #1A1A2A;
                    margin: 0;
                }
                .modal-close-github {
                    background: none;
                    border: none;
                    color: #6B7280;
                    cursor: pointer;
                    padding: 4px;
                    border-radius: 6px;
                    transition: all 0.15s ease;
                }
                .modal-close-github:hover {
                    background: #F3F4F6;
                    color: #1A1A2A;
                }
                .modal-tabs-github {
                    display: flex;
                    border-bottom: 1px solid #E5E7EB;
                    padding: 0 24px;
                    background: #F8F9FA;
                }
                .tab-btn-github {
                    background: none;
                    border: none;
                    padding: 12px 16px;
                    font-size: 14px;
                    font-weight: 500;
                    color: #6B7280;
                    cursor: pointer;
                    border-bottom: 2px solid transparent;
                    transition: all 0.15s ease;
                    display: flex;
                    align-items: center;
                    font-family: 'Inter', sans-serif;
                }
                .tab-btn-github:hover {
                    color: #1A1A2A;
                }
                .tab-btn-github.active {
                    color: #2D5F3F;
                    border-bottom-color: #2D5F3F;
                }
                .modal-body-github {
                    padding: 24px;
                    overflow-y: auto;
                }
            </style>

            <div id="createModal" class="modal-github" style="display: none;">
                <div class="modal-content-github">
                    <div class="modal-header-github">
                        <h2 class="modal-title-github">Create New Reviewer</h2>
                        <button class="modal-close-github" onclick="libraryPage.closeCreateModal()">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                                <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.75.75 0 1 1 1.06 1.06L9.06 8l3.22 3.22a.75.75 0 1 1-1.06 1.06L8 9.06l-3.22 3.22a.75.75 0 0 1-1.06-1.06L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06z"></path>
                            </svg>
                        </button>
                    </div>
                    <div class="modal-tabs-github">
                        <button class="tab-btn-github active" onclick="libraryPage.switchTab('generate')">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style="margin-right: 6px;">
                                <path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Zm7-3.25v2.992l2.028.812a.75.75 0 0 1-.557 1.392l-2.5-1A.75.75 0 0 1 7 8.25v-3.5a.75.75 0 0 1 1.5 0Z"></path>
                            </svg>
                            AI Generate
                        </button>
                        <button class="tab-btn-github" onclick="libraryPage.switchTab('upload')">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style="margin-right: 6px;">
                                <path d="M2.75 14A1.75 1.75 0 0 1 1 12.25v-2.5a.75.75 0 0 1 1.5 0v2.5c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25v-2.5a.75.75 0 0 1 1.5 0v2.5A1.75 1.75 0 0 1 13.25 14Z"></path>
                                <path d="M7.25 7.689V2a.75.75 0 0 1 1.5 0v5.689l1.97-1.969a.749.749 0 1 1 1.06 1.06l-3.25 3.25a.749.749 0 0 1-1.06 0L4.22 6.78a.749.749 0 1 1 1.06-1.06l1.97 1.969Z"></path>
                            </svg>
                            Upload Document
                        </button>
                        <button class="tab-btn-github" onclick="libraryPage.switchTab('manual')">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style="margin-right: 6px;">
                                <path d="M11.013 1.427a1.75 1.75 0 0 1 2.474 0l1.086 1.086a1.75 1.75 0 0 1 0 2.474l-8.61 8.61c-.21.21-.47.364-.756.445l-3.251.93a.75.75 0 0 1-.927-.928l.929-3.25c.081-.286.235-.547.445-.758l8.61-8.61Zm.176 4.823L9.75 4.81l-6.286 6.287a.253.253 0 0 0-.064.108l-.558 1.953 1.953-.558a.253.253 0 0 0 .108-.064Zm1.238-3.763a.25.25 0 0 0-.354 0L10.811 3.75l1.439 1.44 1.263-1.263a.25.25 0 0 0 0-.354Z"></path>
                            </svg>
                            Manual
                        </button>
                    </div>
                    <div class="modal-body-github">
                        ${this.renderCreateTabs()}
                    </div>
                </div>
            </div>

            <div id="viewerModal" class="modal-github" style="display: none;">
                <div class="modal-content-github" style="max-width: 900px;">
                    <div class="modal-header-github">
                        <h2 class="modal-title-github" id="viewerTitle"></h2>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <button class="btn btn-secondary" id="exportPdfBtn" onclick="libraryPage.exportToPDF()" style="font-size:12px; padding:6px 12px; display:flex; align-items:center; gap:6px;">
                                <i class="fas fa-file-pdf"></i> Export PDF
                            </button>
                            <button class="modal-close-github" onclick="libraryPage.closeViewerModal()">
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                                    <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.75.75 0 1 1 1.06 1.06L9.06 8l3.22 3.22a.75.75 0 1 1-1.06 1.06L8 9.06l-3.22 3.22a.75.75 0 0 1-1.06-1.06L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06z"></path>
                                </svg>
                            </button>
                        </div>
                    </div>
                    <div class="modal-body-github" id="viewerContent"></div>
                </div>
            </div>

            <div id="editModal" class="modal-github" style="display: none;">
                <div class="modal-content-github" style="max-width: 720px;">
                    <div class="modal-header-github">
                        <h2 class="modal-title-github">Edit Reviewer</h2>
                        <button class="modal-close-github" onclick="libraryPage.closeEditModal()">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                                <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.75.75 0 1 1 1.06 1.06L9.06 8l3.22 3.22a.75.75 0 1 1-1.06 1.06L8 9.06l-3.22 3.22a.75.75 0 0 1-1.06-1.06L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06z"></path>
                            </svg>
                        </button>
                    </div>
                    <div class="modal-body-github" id="editModalBody"></div>
                </div>
            </div>

            <div id="subjectsModal" class="modal-github" style="display: none;">
                <div class="modal-content-github" style="max-width: 500px;">
                    <div class="modal-header-github">
                        <h2 class="modal-title-github">My Subjects</h2>
                        <button class="modal-close-github" onclick="libraryPage.closeSubjectsModal()">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                                <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.75.75 0 1 1 1.06 1.06L9.06 8l3.22 3.22a.75.75 0 1 1-1.06 1.06L8 9.06l-3.22 3.22a.75.75 0 0 1-1.06-1.06L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06z"></path>
                            </svg>
                        </button>
                    </div>
                    <div class="modal-body-github" id="subjectsContent"></div>
                </div>
            </div>
        `;
    }

    renderQuickStats() {
        if (this.reviewers.length === 0) return '';

        const uniqueSubjects = [...new Set(this.reviewers.map(r => r.subject))].length;
        const thisWeek = this.reviewers.filter(r => {
            const created = new Date(r.created_at);
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            return created >= weekAgo;
        }).length;

        return `
            <style>
                .quick-stats-banner {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 8px;
                    padding: 10px 0;
                    margin-bottom: 6px;
                }
                .quick-stat-card {
                    background: linear-gradient(135deg, #F1F8F4 0%, #FFFFFF 100%);
                    border: 1px solid #E5E7EB;
                    border-radius: 7px;
                    padding: 8px 12px;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    transition: all 0.2s ease;
                }
                .quick-stat-card:hover {
                    border-color: #7CB342;
                    transform: translateY(-2px);
                    box-shadow: 0 4px 12px rgba(45, 95, 63, 0.1);
                }
                .quick-stat-icon {
                    width: 30px;
                    height: 30px;
                    border-radius: 6px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 14px;
                    flex-shrink: 0;
                }
                .quick-stat-info {
                    flex: 1;
                }
                .quick-stat-value {
                    font-size: 16px;
                    font-weight: 700;
                    color: #1A1A2A;
                    font-family: 'Inter', sans-serif;
                    line-height: 1;
                    margin-bottom: 2px;
                }
                .quick-stat-label {
                    font-size: 10px;
                    color: #6B7280;
                    font-family: 'Inter', sans-serif;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }
            </style>
            <div class="quick-stats-banner">
                <div class="quick-stat-card">
                    <div class="quick-stat-icon" style="background: #E8F5E9; color: #2D5F3F;">
                        <i class="fas fa-book"></i>
                    </div>
                    <div class="quick-stat-info">
                        <div class="quick-stat-value">${this.reviewers.length}</div>
                        <div class="quick-stat-label">Total Reviewers</div>
                    </div>
                </div>
                <div class="quick-stat-card">
                    <div class="quick-stat-icon" style="background: #FFF8E1; color: #F59E0B;">
                        <i class="fas fa-layer-group"></i>
                    </div>
                    <div class="quick-stat-info">
                        <div class="quick-stat-value">${uniqueSubjects}</div>
                        <div class="quick-stat-label">Subjects</div>
                    </div>
                </div>
                <div class="quick-stat-card">
                    <div class="quick-stat-icon" style="background: #E3F2FD; color: #0EA5E9;">
                        <i class="fas fa-calendar-week"></i>
                    </div>
                    <div class="quick-stat-info">
                        <div class="quick-stat-value">${thisWeek}</div>
                        <div class="quick-stat-label">This Week</div>
                    </div>
                </div>
            </div>
        `;
    }

    renderRecentlyViewed() {
        if (this.recentlyViewed.length === 0) return '';

        const recentReviewers = this.recentlyViewed
            .slice(0, 3)
            .map(id => this.reviewers.find(r => r.id === id))
            .filter(r => r);

        if (recentReviewers.length === 0) return '';

        return `
            <style>
                .recently-viewed {
                    padding: 16px 0;
                    padding-top: 20px;
                    border-bottom: 1px solid #E5E7EB;
                    margin-bottom: 16px;
                    overflow: visible;
                }
                .recently-viewed-title {
                    font-size: 12px;
                    font-weight: 600;
                    color: #6B7280;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    margin-bottom: 12px;
                    font-family: 'Inter', sans-serif;
                }
                .recently-viewed-list {
                    display: flex;
                    gap: 12px;
                    overflow-x: auto;
                    overflow-y: visible;
                    padding-bottom: 8px;
                    padding-top: 4px;
                }
                .recently-viewed-list::-webkit-scrollbar {
                    height: 6px;
                }
                .recently-viewed-list::-webkit-scrollbar-thumb {
                    background: #D1D5DB;
                    border-radius: 3px;
                }
                .recently-viewed-card {
                    min-width: 200px;
                    padding: 12px;
                    background: #F9FAFB;
                    border: 1px solid #E5E7EB;
                    border-radius: 8px;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    flex-shrink: 0;
                    margin-top: 2px;
                }
                .recently-viewed-card:hover {
                    background: #F1F8F4;
                    border-color: #7CB342;
                    transform: translateY(-2px);
                    box-shadow: 0 4px 8px rgba(45, 95, 63, 0.1);
                }
                .recently-viewed-card-title {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1A1A2A;
                    margin-bottom: 4px;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    font-family: 'Inter', sans-serif;
                }
                .recently-viewed-card-meta {
                    font-size: 11px;
                    color: #6B7280;
                    display: flex;
                    align-items: center;
                    gap: 6px;
                }
            </style>
            <div class="recently-viewed">
                <div class="recently-viewed-title">Recently Viewed</div>
                <div class="recently-viewed-list">
                    ${recentReviewers.map(r => `
                        <div class="recently-viewed-card" onclick="libraryPage.viewReviewer(${r.id})">
                            <div class="recently-viewed-card-title">${r.title}</div>
                            <div class="recently-viewed-card-meta">
                                <span style="width: 6px; height: 6px; border-radius: 50%; background: ${this.getSubjectColor(r.subject)};"></span>
                                <span>${r.subject}</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    renderReviewerCards() {
        if (this.filteredReviewers.length === 0) {
            const isFiltered = this.selectedSubject || document.getElementById('difficultyFilter')?.value || document.getElementById('gradeLevelFilter')?.value || document.getElementById('searchInput')?.value;
            
            if (isFiltered) {
                return `
                    <div class="empty-library">
                        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" style="margin: 0 auto 16px; opacity: 0.3;">
                            <circle cx="11" cy="11" r="8" stroke="#6B7280" stroke-width="2"/>
                            <path d="M21 21l-4.35-4.35" stroke="#6B7280" stroke-width="2" stroke-linecap="round"/>
                            <path d="M11 8v6M8 11h6" stroke="#6B7280" stroke-width="2" stroke-linecap="round"/>
                        </svg>
                        <h3>No reviewers found</h3>
                        <p>Try adjusting your filters or search terms</p>
                    </div>
                `;
            }
            
            return `
                <div class="empty-library">
                    <svg width="80" height="80" viewBox="0 0 24 24" fill="none" style="margin: 0 auto 20px;">
                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" stroke="#7CB342" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" stroke="#2D5F3F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M12 6v8M8 10h8" stroke="#7CB342" stroke-width="2" stroke-linecap="round"/>
                    </svg>
                    <h3>Your library is empty</h3>
                    <p>Create your first AI-powered study reviewer to get started</p>
                </div>
            `;
        }

        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const paginatedReviewers = this.filteredReviewers.slice(startIndex, endIndex);

        return paginatedReviewers.map(r => `
            <div class="reviewer-list-item">
                <div class="reviewer-info">
                    <div class="reviewer-title" onclick="libraryPage.viewReviewer(${r.id})">
                        ${r.title}
                    </div>
                    <div class="reviewer-meta">
                        <span style="display: inline-flex; align-items: center; gap: 6px;">
                            <span style="width: 6px; height: 6px; border-radius: 50%; background: ${this.getSubjectColor(r.subject)};"></span>
                            ${r.subject}
                        </span>
                        <span>•</span>
                        <span>${r.grade_level}</span>
                    </div>
                </div>
                <span class="reviewer-badge badge-${r.difficulty.toLowerCase()}">
                    ${r.difficulty}
                </span>
                <span class="reviewer-date">${this.formatDate(r.created_at)}</span>
                <div class="reviewer-actions">
                    <button class="action-icon" onclick="libraryPage.viewReviewer(${r.id})" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-icon" onclick="libraryPage.openEditModal(${r.id})" title="Edit">
                        <i class="fas fa-pen"></i>
                    </button>
                    <button class="action-icon" onclick="libraryPage.generateFlashcards(${r.id})" title="Flashcards">
                        <i class="fas fa-layer-group"></i>
                    </button>
                    <button class="action-icon" onclick="libraryPage.startExam(${r.id})" title="Start Exam">
                        <i class="fas fa-file-alt"></i>
                    </button>
                    <button class="action-icon delete" onclick="libraryPage.deleteReviewer(${r.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    renderCreateTabs() {
        const subjectOptions = this.subjects.length === 0 
            ? '<option value="">No subjects - click Manage Subjects</option>'
            : this.subjects.map(s => `<option value="${s.name}">${s.name}</option>`).join('');

        // Get user's grade level from localStorage
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        const userGradeLevel = user.grade_level;
        
        // Map numeric grade to grouped format
        const getGroupedGradeLevel = (grade) => {
            if (!grade) return '';
            const gradeNum = parseInt(grade);
            if (gradeNum >= 1 && gradeNum <= 6) return 'Elementary (Grades 1–6)';
            if (gradeNum >= 7 && gradeNum <= 10) return 'Junior High School (Grades 7–10)';
            if (gradeNum >= 11 && gradeNum <= 12) return 'Senior High School (Grades 11–12)';
            return '';
        };
        
        const defaultGradeLevel = getGroupedGradeLevel(userGradeLevel);

        const gradeLevelOptions = `
            <option value="">Select Grade Level</option>
            <option value="Elementary (Grades 1–6)" ${defaultGradeLevel === 'Elementary (Grades 1–6)' ? 'selected' : ''}>Elementary (Grades 1–6)</option>
            <option value="Junior High School (Grades 7–10)" ${defaultGradeLevel === 'Junior High School (Grades 7–10)' ? 'selected' : ''}>Junior High School (Grades 7–10)</option>
            <option value="Senior High School (Grades 11–12)" ${defaultGradeLevel === 'Senior High School (Grades 11–12)' ? 'selected' : ''}>Senior High School (Grades 11–12)</option>
            <option value="College">College</option>
        `;

        return `
            <style>
                .tab-content {
                    display: none;
                }
                .tab-content.active {
                    display: block;
                    animation: fadeIn 0.2s ease;
                }
                .form-group-github {
                    margin-bottom: 16px;
                }
                .form-label-github {
                    display: block;
                    font-size: 14px;
                    font-weight: 600;
                    color: #1A1A2A;
                    margin-bottom: 6px;
                    font-family: 'Inter', sans-serif;
                }
                .form-input-github {
                    width: 100%;
                    padding: 8px 12px;
                    border: 1px solid #D1D5DB;
                    border-radius: 6px;
                    font-size: 14px;
                    font-family: 'Inter', sans-serif;
                    color: #1A1A2A;
                    background: white;
                    transition: all 0.15s ease;
                    box-sizing: border-box;
                }
                .form-input-github:focus {
                    outline: none;
                    border-color: #2D5F3F;
                    box-shadow: 0 0 0 3px rgba(45, 95, 63, 0.1);
                }
                .form-input-github::placeholder {
                    color: #9CA3AF;
                }
                .form-select-github {
                    width: 100%;
                    padding: 8px 12px;
                    border: 1px solid #D1D5DB;
                    border-radius: 6px;
                    font-size: 14px;
                    font-family: 'Inter', sans-serif;
                    color: #1A1A2A;
                    background: white;
                    cursor: pointer;
                    transition: all 0.15s ease;
                    box-sizing: border-box;
                }
                .form-select-github:focus {
                    outline: none;
                    border-color: #2D5F3F;
                    box-shadow: 0 0 0 3px rgba(45, 95, 63, 0.1);
                }
                .form-row-github {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 12px;
                    margin-bottom: 16px;
                }
                .form-textarea-github {
                    width: 100%;
                    padding: 8px 12px;
                    border: 1px solid #D1D5DB;
                    border-radius: 6px;
                    font-size: 14px;
                    font-family: 'Inter', sans-serif;
                    color: #1A1A2A;
                    background: white;
                    resize: vertical;
                    transition: all 0.15s ease;
                    box-sizing: border-box;
                }
                .form-textarea-github:focus {
                    outline: none;
                    border-color: #2D5F3F;
                    box-shadow: 0 0 0 3px rgba(45, 95, 63, 0.1);
                }
                .btn-submit-github {
                    width: 100%;
                    padding: 10px 20px;
                    background: linear-gradient(135deg, #2D5F3F 0%, #7CB342 100%);
                    color: white;
                    border: none;
                    border-radius: 6px;
                    font-size: 14px;
                    font-weight: 600;
                    font-family: 'Inter', sans-serif;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    transition: all 0.2s ease;
                    margin-top: 24px;
                }
                .btn-submit-github:hover {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(45, 95, 63, 0.3);
                }
                .file-upload-zone {
                    border: 2px dashed #D1D5DB;
                    border-radius: 8px;
                    padding: 32px;
                    text-align: center;
                    transition: all 0.2s ease;
                    background: #F9FAFB;
                    cursor: pointer;
                }
                .file-upload-zone:hover {
                    border-color: #2D5F3F;
                    background: #F1F8F4;
                }
                .file-upload-label {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 12px;
                    cursor: pointer;
                    color: #6B7280;
                }
                .file-upload-text {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                }
                .file-name {
                    font-size: 14px;
                    font-weight: 500;
                    color: #1A1A2A;
                }
                .file-hint {
                    font-size: 12px;
                    color: #9CA3AF;
                }
                .form-hint {
                    display: flex;
                    align-items: center;
                    margin-top: 6px;
                    font-size: 12px;
                    color: #6B7280;
                    background: #F9FAFB;
                    padding: 8px 12px;
                    border-radius: 6px;
                    border: 1px solid #E5E7EB;
                }
            </style>

            <div id="generateTab" class="tab-content active">
                <form onsubmit="libraryPage.handleGenerate(event)">
                    <div class="form-group-github">
                        <label class="form-label-github">Topic</label>
                        <input type="text" name="topic" class="form-input-github" required placeholder="e.g., Photosynthesis, Quadratic Equations, World War II">
                    </div>
                    <div class="form-row-github">
                        <div class="form-group-github">
                            <label class="form-label-github">Subject</label>
                            <select name="subject" class="form-select-github" required>
                                <option value="">Select Subject</option>
                                ${subjectOptions}
                            </select>
                        </div>
                        <div class="form-group-github">
                            <label class="form-label-github">Grade Level</label>
                            <select name="grade_level" class="form-select-github" required>
                                ${gradeLevelOptions}
                            </select>
                        </div>
                        <div class="form-group-github">
                            <label class="form-label-github">Difficulty</label>
                            <select name="difficulty" class="form-select-github" required>
                                <option value="Easy">Easy</option>
                                <option value="Medium">Medium</option>
                                <option value="Hard">Hard</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-group-github">
                        <label class="form-label-github">Number of Flashcards (1-20)</label>
                        <input type="number" name="card_count" class="form-input-github" min="1" max="20" value="10" required placeholder="10">
                        <div class="form-hint">
                            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" style="margin-right: 4px;">
                                <path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"></path>
                            </svg>
                            AI will generate this many term/definition flashcards (max 20)
                        </div>
                    </div>
                    <div class="form-group-github">
                        <label class="form-label-github">Additional Notes (Optional)</label>
                        <textarea name="notes_text" class="form-textarea-github" rows="6" placeholder="Paste your notes here or leave empty for AI to generate from topic knowledge..."></textarea>
                    </div>
                    <button type="submit" class="btn-submit-github">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Zm7-3.25v2.992l2.028.812a.75.75 0 0 1-.557 1.392l-2.5-1A.75.75 0 0 1 7 8.25v-3.5a.75.75 0 0 1 1.5 0Z"></path>
                        </svg>
                        Generate Reviewer with AI
                    </button>
                </form>
            </div>

            <div id="uploadTab" class="tab-content">
                <form onsubmit="libraryPage.handleUpload(event)">
                    <div class="form-group-github">
                        <label class="form-label-github">Upload PDF File</label>
                        <div class="file-upload-zone">
                            <input type="file" name="pdf" accept=".pdf" required id="pdfFileInput" style="display: none;" onchange="libraryPage.handleFileSelect(event)">
                            <label for="pdfFileInput" class="file-upload-label">
                                <svg width="32" height="32" viewBox="0 0 16 16" fill="currentColor" style="opacity: 0.5;">
                                    <path d="M2.75 14A1.75 1.75 0 0 1 1 12.25v-2.5a.75.75 0 0 1 1.5 0v2.5c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25v-2.5a.75.75 0 0 1 1.5 0v2.5A1.75 1.75 0 0 1 13.25 14Z"></path>
                                    <path d="M7.25 7.689V2a.75.75 0 0 1 1.5 0v5.689l1.97-1.969a.749.749 0 1 1 1.06 1.06l-3.25 3.25a.749.749 0 0 1-1.06 0L4.22 6.78a.749.749 0 1 1 1.06-1.06l1.97 1.969Z"></path>
                                </svg>
                                <div class="file-upload-text">
                                    <span class="file-name" id="fileName">Click to upload or drag and drop</span>
                                    <span class="file-hint">PDF files only, up to 10MB</span>
                                </div>
                            </label>
                        </div>
                    </div>
                    <div class="form-row-github">
                        <div class="form-group-github">
                            <label class="form-label-github">Subject</label>
                            <select name="subject" class="form-select-github" required>
                                <option value="">Select Subject</option>
                                ${subjectOptions}
                            </select>
                        </div>
                        <div class="form-group-github">
                            <label class="form-label-github">Grade Level</label>
                            <select name="grade_level" class="form-select-github" required>
                                ${gradeLevelOptions}
                            </select>
                        </div>
                        <div class="form-group-github">
                            <label class="form-label-github">Difficulty</label>
                            <select name="difficulty" class="form-select-github" required>
                                <option value="">Select Difficulty</option>
                                <option value="Easy">Easy</option>
                                <option value="Medium">Medium</option>
                                <option value="Hard">Hard</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-group-github">
                        <label class="form-label-github">Number of Flashcards (1-20)</label>
                        <input type="number" name="card_count" class="form-input-github" min="1" max="20" value="10" required placeholder="10">
                        <div class="form-hint">
                            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" style="margin-right: 4px;">
                                <path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"></path>
                            </svg>
                            AI will generate this many term/definition flashcards (max 20)
                        </div>
                    </div>
                    <button type="submit" class="btn-submit-github">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M2.75 14A1.75 1.75 0 0 1 1 12.25v-2.5a.75.75 0 0 1 1.5 0v2.5c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25v-2.5a.75.75 0 0 1 1.5 0v2.5A1.75 1.75 0 0 1 13.25 14Z"></path>
                            <path d="M7.25 7.689V2a.75.75 0 0 1 1.5 0v5.689l1.97-1.969a.749.749 0 1 1 1.06 1.06l-3.25 3.25a.749.749 0 0 1-1.06 0L4.22 6.78a.749.749 0 1 1 1.06-1.06l1.97 1.969Z"></path>
                        </svg>
                        Upload & Generate Reviewer
                    </button>
                </form>
            </div>

            <div id="manualTab" class="tab-content">
                <form onsubmit="libraryPage.handleManualForm(event)">
                    <div class="form-group-github">
                        <label class="form-label-github">Title</label>
                        <input type="text" name="title" class="form-input-github" required placeholder="e.g., Introduction to Photosynthesis">
                    </div>
                    <div class="form-row-github">
                        <div class="form-group-github">
                            <label class="form-label-github">Subject</label>
                            <select name="subject" class="form-select-github" required>
                                <option value="">Select Subject</option>
                                ${subjectOptions}
                            </select>
                        </div>
                        <div class="form-group-github">
                            <label class="form-label-github">Grade Level</label>
                            <select name="grade_level" class="form-select-github" required>
                                ${gradeLevelOptions}
                            </select>
                        </div>
                        <div class="form-group-github">
                            <label class="form-label-github">Difficulty</label>
                            <select name="difficulty" class="form-select-github" required>
                                <option value="Easy">Easy</option>
                                <option value="Medium">Medium</option>
                                <option value="Hard">Hard</option>
                            </select>
                        </div>
                    </div>
                    
                    <div class="form-group-github">
                        <label class="form-label-github">Overview</label>
                        <textarea name="overview" class="form-textarea-github" rows="5" required placeholder="Write a comprehensive overview of the topic (3-5 paragraphs)..."></textarea>
                        <div class="form-hint">
                            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" style="margin-right: 4px;">
                                <path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"></path>
                            </svg>
                            Introduce the topic, explain its importance, and provide context
                        </div>
                    </div>

                    <div class="form-group-github">
                        <label class="form-label-github">Key Concepts</label>
                        <div id="keyConcepts" style="display: flex; flex-direction: column; gap: 8px;">
                            <div class="concept-row" style="display: grid; grid-template-columns: 1fr 2fr auto; gap: 8px; align-items: start;">
                                <input type="text" class="form-input-github" placeholder="Term" required>
                                <input type="text" class="form-input-github" placeholder="Definition" required>
                                <button type="button" onclick="libraryPage.removeConceptRow(this)" style="background: #FEE2E2; border: none; color: #DC2626; padding: 8px 12px; border-radius: 6px; cursor: pointer; font-size: 14px; height: 38px;" onmouseover="this.style.background='#FCA5A5'" onmouseout="this.style.background='#FEE2E2'">
                                    <i class="fas fa-times"></i>
                                </button>
                            </div>
                        </div>
                        <button type="button" onclick="libraryPage.addConceptRow()" style="margin-top: 8px; background: #F1F8F4; border: 1px solid #E5E7EB; color: #2D5F3F; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: 600; width: 100%; transition: all 0.2s;" onmouseover="this.style.background='#E8F5E9'; this.style.borderColor='#2D5F3F'" onmouseout="this.style.background='#F1F8F4'; this.style.borderColor='#E5E7EB'">
                            <i class="fas fa-plus"></i> Add Key Concept
                        </button>
                        <div class="form-hint" style="margin-top: 8px;">
                            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" style="margin-right: 4px;">
                                <path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"></path>
                            </svg>
                            Add important terms and their definitions (AI will use these for flashcards)
                        </div>
                    </div>

                    <div class="form-group-github">
                        <label class="form-label-github">Main Content</label>
                        <div id="mainContent" style="display: flex; flex-direction: column; gap: 12px;">
                            <div class="content-section" style="background: #F9FAFB; padding: 16px; border-radius: 8px; border: 1px solid #E5E7EB;">
                                <input type="text" class="form-input-github" placeholder="Subtopic (e.g., Process of Photosynthesis)" required style="margin-bottom: 8px;">
                                <textarea class="form-textarea-github" rows="3" placeholder="Explanation..." required style="margin-bottom: 8px;"></textarea>
                                <textarea class="form-textarea-github" rows="2" placeholder="Bullet points (one per line)..." required></textarea>
                                <button type="button" onclick="libraryPage.removeContentSection(this)" style="margin-top: 8px; background: #FEE2E2; border: none; color: #DC2626; padding: 6px 12px; border-radius: 6px; cursor: pointer; font-size: 12px; width: 100%;" onmouseover="this.style.background='#FCA5A5'" onmouseout="this.style.background='#FEE2E2'">
                                    <i class="fas fa-times"></i> Remove Section
                                </button>
                            </div>
                        </div>
                        <button type="button" onclick="libraryPage.addContentSection()" style="margin-top: 8px; background: #F1F8F4; border: 1px solid #E5E7EB; color: #2D5F3F; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: 600; width: 100%; transition: all 0.2s;" onmouseover="this.style.background='#E8F5E9'; this.style.borderColor='#2D5F3F'" onmouseout="this.style.background='#F1F8F4'; this.style.borderColor='#E5E7EB'">
                            <i class="fas fa-plus"></i> Add Content Section
                        </button>
                        <div class="form-hint" style="margin-top: 8px;">
                            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" style="margin-right: 4px;">
                                <path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"></path>
                            </svg>
                            Break down your topic into subtopics with detailed explanations
                        </div>
                    </div>

                    <div class="form-group-github">
                        <label class="form-label-github">Important Reminders</label>
                        <div id="importantReminders" style="display: flex; flex-direction: column; gap: 8px;">
                            <div class="reminder-row" style="display: grid; grid-template-columns: 1fr auto; gap: 8px; align-items: start;">
                                <input type="text" class="form-input-github" placeholder="Study tip, common mistake, or key reminder..." required>
                                <button type="button" onclick="libraryPage.removeReminderRow(this)" style="background: #FEE2E2; border: none; color: #DC2626; padding: 8px 12px; border-radius: 6px; cursor: pointer; font-size: 14px; height: 38px;" onmouseover="this.style.background='#FCA5A5'" onmouseout="this.style.background='#FEE2E2'">
                                    <i class="fas fa-times"></i>
                                </button>
                            </div>
                        </div>
                        <button type="button" onclick="libraryPage.addReminderRow()" style="margin-top: 8px; background: #F1F8F4; border: 1px solid #E5E7EB; color: #2D5F3F; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: 600; width: 100%; transition: all 0.2s;" onmouseover="this.style.background='#E8F5E9'; this.style.borderColor='#2D5F3F'" onmouseout="this.style.background='#F1F8F4'; this.style.borderColor='#E5E7EB'">
                            <i class="fas fa-plus"></i> Add Reminder
                        </button>
                        <div class="form-hint" style="margin-top: 8px;">
                            <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" style="margin-right: 4px;">
                                <path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"></path>
                            </svg>
                            Add study tips, common mistakes, memory tricks, or exam strategies
                        </div>
                    </div>

                    <button type="submit" class="btn-submit-github">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M11.013 1.427a1.75 1.75 0 0 1 2.474 0l1.086 1.086a1.75 1.75 0 0 1 0 2.474l-8.61 8.61c-.21.21-.47.364-.756.445l-3.251.93a.75.75 0 0 1-.927-.928l.929-3.25c.081-.286.235-.547.445-.758l8.61-8.61Zm.176 4.823L9.75 4.81l-6.286 6.287a.253.253 0 0 0-.064.108l-.558 1.953 1.953-.558a.253.253 0 0 0 .108-.064Zm1.238-3.763a.25.25 0 0 0-.354 0L10.811 3.75l1.439 1.44 1.263-1.263a.25.25 0 0 0 0-.354Z"></path>
                        </svg>
                        Create Reviewer (AI will generate questions)
                    </button>
                </form>
            </div>
        `;
    }

    async fetchReviewers() {
        try {
            return await this.app.apiCall('/api/reviewers');
        } catch (error) {
            this.app.showToast('Failed to load reviewers', 'error');
            return [];
        }
    }

    async fetchSubjects() {
        try {
            return await this.app.apiCall('/api/subjects');
        } catch (error) {
            this.app.showToast('Failed to load subjects', 'error');
            return [];
        }
    }

    async fetchActivity() {
        try {
            return await this.app.apiCall('/api/reviewers/activity');
        } catch (error) {
            console.error('Failed to load activity:', error);
            return [];
        }
    }

    renderSubjectsList() {
        if (this.subjects.length === 0) {
            return `
                <div style="text-align: center; padding: 32px 16px;">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" style="margin: 0 auto 16px; opacity: 0.3;">
                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" stroke="#2D5F3F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" stroke="#2D5F3F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                    <p style="font-size: 13px; color: #6B7280; margin: 0 0 16px 0; line-height: 1.5;">Organize your reviewers by subject</p>
                    <button class="add-subject-btn" onclick="libraryPage.openSubjectsModal()" style="width: 100%; justify-content: center;">
                        <i class="fas fa-plus"></i> Add Your First Subject
                    </button>
                </div>
            `;
        }

        return `
            <div class="subject-list">
                ${this.subjects.map(s => `
                    <div class="subject-item ${this.selectedSubject === s.name ? 'active' : ''}" 
                        onclick="libraryPage.filterBySubject('${s.name}')">
                        <span class="subject-dot" style="background: ${this.getSubjectColor(s.name)};"></span>
                        <span>${s.name}</span>
                    </div>
                `).join('')}
            </div>
            <button class="add-subject-btn" onclick="libraryPage.openSubjectsModal()">
                <i class="fas fa-plus"></i> Add Subject
            </button>
        `;
    }

    renderActivityPanel() {
        if (this.activities.length === 0) {
            return `
                <div style="text-align: center; padding: 40px 20px;">
                    <svg width="56" height="56" viewBox="0 0 24 24" fill="none" style="margin: 0 auto 16px; opacity: 0.3;">
                        <circle cx="12" cy="12" r="10" stroke="#6B7280" stroke-width="2"/>
                        <path d="M12 6v6l4 2" stroke="#6B7280" stroke-width="2" stroke-linecap="round"/>
                    </svg>
                    <p style="font-size: 12px; color: #9CA3AF; margin: 0; line-height: 1.5;">Your recent activity will appear here</p>
                </div>
                ${this.renderActivityStats()}
            `;
        }

        const displayedActivities = this.activities.slice(0, 7);
        
        const actionIcons = {
            'created': '✨',
            'viewed': '👁️',
            'deleted': '🗑️',
            'exam_taken': '📝',
            'flashcards_generated': '🎴'
        };

        return `
            <div class="activity-list">
                ${displayedActivities.map(a => `
                    <div class="activity-item">
                        <div class="activity-title" ${a.reviewer_id ? `onclick="libraryPage.viewReviewer(${a.reviewer_id})"` : ''}>
                            ${actionIcons[a.action_type] || '📌'} ${a.title}
                        </div>
                        <div class="activity-description">${a.description}</div>
                        <div class="activity-time">${this.formatTimeAgo(a.created_at)}</div>
                    </div>
                `).join('')}
            </div>
            ${this.renderActivityStats()}
        `;
    }

    loadMoreActivity() {
        this.activityLimit += 8;
        document.querySelector('.library-right-panel').innerHTML = `
            <div class="activity-header">
                <span class="panel-title">Recent Activity</span>
            </div>
            ${this.renderActivityPanel()}
        `;
    }

    renderActivityStats() {
        const uniqueSubjects = [...new Set(this.reviewers.map(r => r.subject))].length;
        const latestReviewer = this.reviewers[0];
        const latestTitle = latestReviewer ? (latestReviewer.title.length > 20 ? latestReviewer.title.substring(0, 20) + '...' : latestReviewer.title) : 'None';

        return `
            <div class="activity-stats">
                <div class="stat-row">
                    <span class="stat-label">Total Reviewers</span>
                    <span class="stat-value">${this.reviewers.length}</span>
                </div>
                <div class="stat-row">
                    <span class="stat-label">Subjects Covered</span>
                    <span class="stat-value">${uniqueSubjects}</span>
                </div>
                <div class="stat-row">
                    <span class="stat-label">Latest</span>
                    <span class="stat-value" style="font-size: 12px; font-weight: 600;">${latestTitle}</span>
                </div>
            </div>
        `;
    }

    filterBySubject(subject) {
        if (this.selectedSubject === subject) {
            this.selectedSubject = null;
        } else {
            this.selectedSubject = subject;
        }
        this.applyFilters();
        document.querySelector('.library-left-panel').innerHTML = `
            <div class="panel-header">
                <span class="panel-title">My Subjects</span>
                <button class="panel-action" onclick="libraryPage.openSubjectsModal()">Manage</button>
            </div>
            ${this.renderSubjectsList()}
        `;
    }

    formatTimeAgo(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const seconds = Math.floor((now - date) / 1000);

        if (seconds < 60) return 'just now';
        if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
        if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
        if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;
        return this.formatDate(dateString);
    }

    handleSearch(query) {
        this.filteredReviewers = this.reviewers.filter(r => 
            r.title.toLowerCase().includes(query.toLowerCase()) ||
            r.subject.toLowerCase().includes(query.toLowerCase())
        );
        this.applyFilters();
    }

    handleFilter() {
        this.applyFilters();
    }

    handleSort() {
        this.sortBy = document.getElementById('sortFilter').value;
        this.applyFilters();
    }

    applyFilters() {
        const difficulty = document.getElementById('difficultyFilter')?.value || '';
        const gradeLevel = document.getElementById('gradeLevelFilter')?.value || '';
        const search = document.getElementById('searchInput')?.value.toLowerCase() || '';

        this.filteredReviewers = this.reviewers.filter(r => {
            const matchSubject = !this.selectedSubject || r.subject === this.selectedSubject;
            const matchDifficulty = !difficulty || r.difficulty === difficulty;
            const matchGradeLevel = !gradeLevel || r.grade_level === gradeLevel;
            const matchSearch = !search || r.title.toLowerCase().includes(search) || r.subject.toLowerCase().includes(search);
            return matchSubject && matchDifficulty && matchGradeLevel && matchSearch;
        });

        switch(this.sortBy) {
            case 'oldest':
                this.filteredReviewers.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
                break;
            case 'alphabetical':
                this.filteredReviewers.sort((a, b) => a.title.localeCompare(b.title));
                break;
            case 'difficulty':
                const diffOrder = { 'Easy': 1, 'Medium': 2, 'Hard': 3 };
                this.filteredReviewers.sort((a, b) => diffOrder[a.difficulty] - diffOrder[b.difficulty]);
                break;
            case 'newest':
            default:
                this.filteredReviewers.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                break;
        }

        this.currentPage = 1;
        
        const reviewersGrid = document.getElementById('reviewersGrid');
        if (reviewersGrid) {
            reviewersGrid.innerHTML = this.renderReviewerCards();
        }
        
        const paginationContainer = document.querySelector('.pagination-container');
        if (paginationContainer) {
            paginationContainer.outerHTML = this.renderPagination();
        } else {
            const reviewersGridEl = document.getElementById('reviewersGrid');
            if (reviewersGridEl) {
                reviewersGridEl.insertAdjacentHTML('afterend', this.renderPagination());
            }
        }
        
        this.updateToolbar();
    }

    clearFilters() {
        this.selectedSubject = null;
        document.getElementById('difficultyFilter').value = '';
        document.getElementById('gradeLevelFilter').value = '';
        document.getElementById('searchInput').value = '';
        this.applyFilters();
        document.querySelector('.library-left-panel').innerHTML = `
            <div class="panel-header">
                <span class="panel-title">My Subjects</span>
                <button class="panel-action" onclick="libraryPage.openSubjectsModal()">Manage</button>
            </div>
            ${this.renderSubjectsList()}
        `;
        this.updateToolbar();
    }

    openCreateModal() {
        document.getElementById('createModal').style.display = 'flex';
    }

    closeCreateModal() {
        document.getElementById('createModal').style.display = 'none';
    }

    switchTab(tab) {
        document.querySelectorAll('.tab-btn-github').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        
        document.getElementById(`${tab}Tab`).classList.add('active');
    }

    async handleGenerate(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);

        this.app.showLoading('AI is generating your reviewer...');
        this.closeCreateModal();
        
        try {
            await this.app.apiCall('/api/reviewers/generate', {
                method: 'POST',
                body: JSON.stringify(data)
            });
            this.app.hideLoading();
            this.app.showToast('Reviewer generated successfully!', 'success');
            await this.refreshPage();
        } catch (error) {
            this.app.hideLoading();
            this.app.showToast('Failed to generate reviewer', 'error');
        }
    }

    async handleUpload(e) {
        e.preventDefault();
        const formData = new FormData(e.target);

        // Get file extension for loading message
        const file = formData.get('file');
        const fileExt = file ? file.name.split('.').pop().toUpperCase() : 'document';

        this.app.showLoading(`Processing ${fileExt} and generating reviewer...`);
        this.closeCreateModal();
        
        try {
            await this.app.apiCall('/api/reviewers/upload', {
                method: 'POST',
                body: formData,
                isFormData: true
            });
            this.app.hideLoading();
            this.app.showToast(`Reviewer created from ${fileExt}!`, 'success');
            await this.refreshPage();
        } catch (error) {
            this.app.hideLoading();
            this.app.showToast(error.message || 'Failed to process file', 'error');
        }
    }

    addConceptRow() {
        const container = document.getElementById('keyConcepts');
        const row = document.createElement('div');
        row.className = 'concept-row';
        row.style.cssText = 'display: grid; grid-template-columns: 1fr 2fr auto; gap: 8px; align-items: start;';
        row.innerHTML = `
            <input type="text" class="form-input-github" placeholder="Term" required>
            <input type="text" class="form-input-github" placeholder="Definition" required>
            <button type="button" onclick="libraryPage.removeConceptRow(this)" style="background: #FEE2E2; border: none; color: #DC2626; padding: 8px 12px; border-radius: 6px; cursor: pointer; font-size: 14px; height: 38px;" onmouseover="this.style.background='#FCA5A5'" onmouseout="this.style.background='#FEE2E2'">
                <i class="fas fa-times"></i>
            </button>
        `;
        container.appendChild(row);
    }

    removeConceptRow(button) {
        const container = document.getElementById('keyConcepts');
        if (container.children.length > 1) {
            button.closest('.concept-row').remove();
        } else {
            this.app.showToast('At least one key concept is required', 'error');
        }
    }

    addContentSection() {
        const container = document.getElementById('mainContent');
        const section = document.createElement('div');
        section.className = 'content-section';
        section.style.cssText = 'background: #F9FAFB; padding: 16px; border-radius: 8px; border: 1px solid #E5E7EB;';
        section.innerHTML = `
            <input type="text" class="form-input-github" placeholder="Subtopic (e.g., Process of Photosynthesis)" required style="margin-bottom: 8px;">
            <textarea class="form-textarea-github" rows="3" placeholder="Explanation..." required style="margin-bottom: 8px;"></textarea>
            <textarea class="form-textarea-github" rows="2" placeholder="Bullet points (one per line)..." required></textarea>
            <button type="button" onclick="libraryPage.removeContentSection(this)" style="margin-top: 8px; background: #FEE2E2; border: none; color: #DC2626; padding: 6px 12px; border-radius: 6px; cursor: pointer; font-size: 12px; width: 100%;" onmouseover="this.style.background='#FCA5A5'" onmouseout="this.style.background='#FEE2E2'">
                <i class="fas fa-times"></i> Remove Section
            </button>
        `;
        container.appendChild(section);
    }

    removeContentSection(button) {
        const container = document.getElementById('mainContent');
        if (container.children.length > 1) {
            button.closest('.content-section').remove();
        } else {
            this.app.showToast('At least one content section is required', 'error');
        }
    }

    addReminderRow() {
        const container = document.getElementById('importantReminders');
        const row = document.createElement('div');
        row.className = 'reminder-row';
        row.style.cssText = 'display: grid; grid-template-columns: 1fr auto; gap: 8px; align-items: start;';
        row.innerHTML = `
            <input type="text" class="form-input-github" placeholder="Study tip, common mistake, or key reminder..." required>
            <button type="button" onclick="libraryPage.removeReminderRow(this)" style="background: #FEE2E2; border: none; color: #DC2626; padding: 8px 12px; border-radius: 6px; cursor: pointer; font-size: 14px; height: 38px;" onmouseover="this.style.background='#FCA5A5'" onmouseout="this.style.background='#FEE2E2'">
                <i class="fas fa-times"></i>
            </button>
        `;
        container.appendChild(row);
    }

    removeReminderRow(button) {
        const container = document.getElementById('importantReminders');
        if (container.children.length > 1) {
            button.closest('.reminder-row').remove();
        } else {
            this.app.showToast('At least one reminder is required', 'error');
        }
    }

    async handleManualForm(e) {
        e.preventDefault();
        const form = e.target;

        // Collect basic info
        const title = form.querySelector('[name="title"]').value;
        const subject = form.querySelector('[name="subject"]').value;
        const grade_level = form.querySelector('[name="grade_level"]').value;
        const difficulty = form.querySelector('[name="difficulty"]').value;
        const overview = form.querySelector('[name="overview"]').value;

        // Collect key concepts
        const key_concepts = [];
        document.querySelectorAll('#keyConcepts .concept-row').forEach(row => {
            const inputs = row.querySelectorAll('input');
            key_concepts.push({
                term: inputs[0].value.trim(),
                definition: inputs[1].value.trim()
            });
        });

        // Collect main content
        const main_content = [];
        document.querySelectorAll('#mainContent .content-section').forEach(section => {
            const inputs = section.querySelectorAll('input, textarea');
            const bulletPoints = inputs[2].value.split('\n').filter(line => line.trim());
            main_content.push({
                subtopic: inputs[0].value.trim(),
                explanation: inputs[1].value.trim(),
                bullet_points: bulletPoints
            });
        });

        // Collect important reminders
        const important_reminders = [];
        document.querySelectorAll('#importantReminders .reminder-row').forEach(row => {
            const input = row.querySelector('input');
            important_reminders.push(input.value.trim());
        });

        // Build content object
        const content = {
            title,
            overview,
            key_concepts,
            main_content,
            important_reminders,
            questions: [] // AI will generate these
        };

        const data = {
            title,
            subject,
            grade_level,
            difficulty,
            content
        };

        this.app.showLoading('Creating reviewer and generating questions with AI...');
        this.closeCreateModal();
        
        try {
            await this.app.apiCall('/api/reviewers/manual', {
                method: 'POST',
                body: JSON.stringify(data)
            });
            this.app.hideLoading();
            this.app.showToast('Reviewer created successfully!', 'success');
            await this.refreshPage();
        } catch (error) {
            this.app.hideLoading();
            this.app.showToast('Failed to create reviewer', 'error');
        }
    }

    async viewReviewer(id) {
        // Track recently viewed
        this.recentlyViewed = this.recentlyViewed.filter(rid => rid !== id);
        this.recentlyViewed.unshift(id);
        this.recentlyViewed = this.recentlyViewed.slice(0, 5);
        localStorage.setItem('recentlyViewed', JSON.stringify(this.recentlyViewed));

        // Update recently viewed UI immediately
        const recentlyViewedContainer = document.querySelector('.recently-viewed');
        if (recentlyViewedContainer) {
            const recentHTML = this.renderRecentlyViewed();
            if (recentHTML) {
                recentlyViewedContainer.outerHTML = recentHTML;
            } else {
                recentlyViewedContainer.remove();
            }
        } else {
            const reviewersGrid = document.getElementById('reviewersGrid');
            if (reviewersGrid) {
                const recentHTML = this.renderRecentlyViewed();
                if (recentHTML) {
                    reviewersGrid.insertAdjacentHTML('beforebegin', recentHTML);
                }
            }
        }

        this.app.showLoading();
        try {
            const reviewer = await this.app.apiCall(`/api/reviewers/${id}`);
            this.app.hideLoading();
            this.displayReviewer(reviewer);
        } catch (error) {
            this.app.hideLoading();
            this.app.showToast('Failed to load reviewer', 'error');
        }
    }

    displayReviewer(r) {
        const content = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
        
        document.getElementById('viewerTitle').textContent = r.title;
        document.getElementById('viewerContent').innerHTML = `
            <style>
                .reviewer-viewer {
                    padding: 8px 0;
                }
                .viewer-section {
                    margin-bottom: 32px;
                }
                .viewer-section h3 {
                    font-size: 18px;
                    font-weight: 600;
                    color: #1A1A2A;
                    margin: 0 0 16px 0;
                    padding-bottom: 8px;
                    border-bottom: 2px solid #E5E7EB;
                }
                .viewer-section p {
                    font-size: 14px;
                    line-height: 1.6;
                    color: #374151;
                    margin: 0;
                }
                .concepts-list {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }
                .concept-item {
                    padding: 12px 16px;
                    background: #F9FAFB;
                    border-left: 3px solid #2D5F3F;
                    border-radius: 6px;
                    font-size: 14px;
                    line-height: 1.5;
                    color: #374151;
                }
                .concept-item strong {
                    color: #1A1A2A;
                    font-weight: 600;
                }
                .content-block {
                    margin-bottom: 24px;
                    padding: 16px;
                    background: #F9FAFB;
                    border-radius: 8px;
                    border: 1px solid #E5E7EB;
                }
                .content-block h4 {
                    font-size: 16px;
                    font-weight: 600;
                    color: #1A1A2A;
                    margin: 0 0 12px 0;
                }
                .content-block p {
                    font-size: 14px;
                    line-height: 1.6;
                    color: #374151;
                    margin: 0 0 12px 0;
                }
                .content-block ul {
                    margin: 0;
                    padding-left: 20px;
                }
                .content-block ul li {
                    font-size: 14px;
                    line-height: 1.6;
                    color: #374151;
                    margin-bottom: 6px;
                }
                .reminders-list {
                    margin: 0;
                    padding-left: 20px;
                }
                .reminders-list li {
                    font-size: 14px;
                    line-height: 1.6;
                    color: #374151;
                    margin-bottom: 8px;
                    padding-left: 8px;
                }
                .question-item {
                    padding: 16px;
                    background: #F9FAFB;
                    border-radius: 8px;
                    border: 1px solid #E5E7EB;
                    margin-bottom: 12px;
                    font-size: 14px;
                    line-height: 1.6;
                    color: #374151;
                }
                .question-item strong {
                    color: #1A1A2A;
                    display: block;
                    margin-bottom: 8px;
                }
                .question-item ul {
                    margin: 8px 0 0 0;
                    padding-left: 20px;
                }
                .question-item ul li {
                    margin-bottom: 4px;
                }
            </style>
            <div class="reviewer-viewer">
                <div class="viewer-section">
                    <h3>Overview</h3>
                    <p>${content.overview}</p>
                </div>
                
                <div class="viewer-section">
                    <h3>Key Concepts</h3>
                    <div class="concepts-list">
                        ${content.key_concepts.map(c => `
                            <div class="concept-item">
                                <strong>${c.term}:</strong> ${c.definition}
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div class="viewer-section">
                    <h3>Main Content</h3>
                    ${content.main_content.map(m => `
                        <div class="content-block">
                            <h4>${m.subtopic}</h4>
                            <p>${m.explanation}</p>
                            <ul>
                                ${m.bullet_points.map(b => `<li>${b}</li>`).join('')}
                            </ul>
                        </div>
                    `).join('')}
                </div>

                <div class="viewer-section">
                    <h3>Important Reminders</h3>
                    <ul class="reminders-list">
                        ${content.important_reminders.map(r => `<li>${r}</li>`).join('')}
                    </ul>
                </div>


            </div>
        `;
        
        document.getElementById('viewerModal').style.display = 'flex';
    }

    closeViewerModal() {
        document.getElementById('viewerModal').style.display = 'none';
    }

    exportToPDF() {
        const title = document.getElementById('viewerTitle').textContent;
        const content = document.getElementById('viewerContent').innerHTML;

        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>${title}</title>
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 13px; color: #1A1A2A; padding: 32px 40px; line-height: 1.6; }
                    h1 { font-size: 22px; font-weight: 700; color: #2D5F3F; margin-bottom: 6px; }
                    .pdf-meta { font-size: 11px; color: #6B7280; margin-bottom: 24px; padding-bottom: 12px; border-bottom: 2px solid #2D5F3F; }
                    .viewer-section { margin-bottom: 24px; }
                    .viewer-section h3 { font-size: 15px; font-weight: 700; color: #1A1A2A; margin-bottom: 10px; padding-bottom: 6px; border-bottom: 1px solid #E5E7EB; }
                    .viewer-section p { font-size: 13px; line-height: 1.7; color: #374151; }
                    .concepts-list { display: flex; flex-direction: column; gap: 8px; }
                    .concept-item { padding: 8px 12px; background: #F9FAFB; border-left: 3px solid #2D5F3F; border-radius: 4px; font-size: 13px; }
                    .concept-item strong { color: #1A1A2A; font-weight: 600; }
                    .content-block { margin-bottom: 16px; padding: 12px; background: #F9FAFB; border-radius: 6px; border: 1px solid #E5E7EB; }
                    .content-block h4 { font-size: 14px; font-weight: 600; color: #1A1A2A; margin-bottom: 8px; }
                    .content-block p { font-size: 13px; line-height: 1.6; color: #374151; margin-bottom: 8px; }
                    .content-block ul { padding-left: 18px; }
                    .content-block ul li { font-size: 13px; line-height: 1.6; color: #374151; margin-bottom: 4px; }
                    .reminders-list { padding-left: 18px; }
                    .reminders-list li { font-size: 13px; line-height: 1.6; color: #374151; margin-bottom: 6px; }
                    .question-item { padding: 12px; background: #F9FAFB; border-radius: 6px; border: 1px solid #E5E7EB; margin-bottom: 10px; font-size: 13px; }
                    .question-item strong { color: #1A1A2A; display: block; margin-bottom: 6px; }
                    .pdf-footer { margin-top: 32px; padding-top: 12px; border-top: 1px solid #E5E7EB; font-size: 11px; color: #9CA3AF; text-align: center; }
                    @media print { body { padding: 20px 28px; } }
                </style>
            </head>
            <body>
                <h1>${title}</h1>
                <div class="pdf-meta">Generated by ReviewHub &nbsp;·&nbsp; ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
                ${content}
                <div class="pdf-footer">ReviewHub &mdash; AI-Powered Study Platform &nbsp;·&nbsp; reviewhub.app</div>
            </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
    }

    toggleAnswers() {
        const answers = document.querySelectorAll('.question-answer');
        const button = document.getElementById('toggleAnswersText');
        const isHidden = answers[0].style.display === 'none';
        
        answers.forEach(answer => {
            answer.style.display = isHidden ? 'block' : 'none';
        });
        
        button.textContent = isHidden ? 'Hide Answers' : 'Show Answers';
    }

    generateFlashcards(id) {
        // Show card count prompt before generating
        const modal = document.createElement('div');
        modal.className = 'modal-github';
        modal.style.display = 'flex';
        modal.innerHTML = `
            <div class="modal-content-github" style="max-width: 400px;">
                <div class="modal-header-github">
                    <h2 class="modal-title-github">Generate Flashcards</h2>
                    <button class="modal-close-github" onclick="this.closest('.modal-github').remove()">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.75.75 0 1 1 1.06 1.06L9.06 8l3.22 3.22a.75.75 0 1 1-1.06 1.06L8 9.06l-3.22 3.22a.75.75 0 0 1-1.06-1.06L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06z"></path></svg>
                    </button>
                </div>
                <div class="modal-body-github">
                    <div class="form-group-github">
                        <label class="form-label-github">How many flashcards do you want?</label>
                        <input type="number" id="flashcardCountInput" class="form-input-github" min="1" max="20" value="10" style="margin-bottom: 6px;">
                        <p style="font-size: 12px; color: #6B7280; margin: 0;">Min: 1 &nbsp;·&nbsp; Max: 20 cards</p>
                    </div>
                    <button id="confirmGenerateBtn" class="btn-submit-github" style="margin-top: 16px;">
                        <i class="fas fa-layer-group"></i> Generate Flashcards
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });

        modal.querySelector('#confirmGenerateBtn').addEventListener('click', async () => {
            let count = parseInt(modal.querySelector('#flashcardCountInput').value);
            if (isNaN(count) || count < 1) count = 1;
            if (count > 20) count = 20;
            modal.remove();
            this.app.showLoading();
            try {
                await this.app.apiCall(`/api/flashcards/generate/${id}`, {
                    method: 'POST',
                    body: JSON.stringify({ card_count: count })
                });
                this.app.hideLoading();
                this.app.showToast('Flashcards generated!', 'success');
                localStorage.setItem('selectedReviewerId', id);
                this.app.loadPage('flashcards');
            } catch (error) {
                this.app.hideLoading();
                this.app.showToast('Failed to generate flashcards', 'error');
            }
        });
    }

    startExam(id) {
        localStorage.setItem('selectedReviewerId', id);
        this.app.loadPage('exam');
    }

    async deleteReviewer(id) {
        const reviewer = this.reviewers.find(r => r.id === id);
        if (!reviewer) return;

        ConfirmModal.show({
            title: 'Delete Reviewer',
            message: `Are you sure you want to delete "<strong>${reviewer.title}</strong>"? This action cannot be undone.`,
            confirmText: 'Delete',
            cancelText: 'Cancel',
            type: 'danger',
            onConfirm: async () => {
                this.app.showLoading();
                try {
                    await this.app.apiCall(`/api/reviewers/${id}`, { method: 'DELETE' });
                    this.app.hideLoading();
                    this.app.showToast('Reviewer deleted', 'success');
                    await this.refreshPage();
                } catch (error) {
                    this.app.hideLoading();
                    this.app.showToast('Failed to delete reviewer', 'error');
                }
            }
        });
    }

    async openEditModal(id) {
        this.app.showLoading();
        let reviewer;
        try {
            reviewer = await this.app.apiCall(`/api/reviewers/${id}`);
            this.app.hideLoading();
        } catch (error) {
            this.app.hideLoading();
            this.app.showToast('Failed to load reviewer', 'error');
            return;
        }

        const content = typeof reviewer.content === 'string' ? JSON.parse(reviewer.content) : reviewer.content;
        const subjectOptions = this.subjects.map(s =>
            `<option value="${s.name}" ${s.name === reviewer.subject ? 'selected' : ''}>${s.name}</option>`
        ).join('');
        const gradeLevels = ['Elementary (Grades 1–6)', 'Junior High School (Grades 7–10)', 'Senior High School (Grades 11–12)', 'College'];

        document.getElementById('editModalBody').innerHTML = `
            <form onsubmit="libraryPage.handleEditForm(event, ${id})">
                <div class="form-group-github">
                    <label class="form-label-github">Title</label>
                    <input type="text" name="title" class="form-input-github" required value="${content.title || reviewer.title}">
                </div>
                <div class="form-row-github">
                    <div class="form-group-github">
                        <label class="form-label-github">Subject</label>
                        <select name="subject" class="form-select-github" required>
                            <option value="">Select Subject</option>
                            ${subjectOptions}
                        </select>
                    </div>
                    <div class="form-group-github">
                        <label class="form-label-github">Grade Level</label>
                        <select name="grade_level" class="form-select-github" required>
                            ${gradeLevels.map(g => `<option value="${g}" ${g === reviewer.grade_level ? 'selected' : ''}>${g}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group-github">
                        <label class="form-label-github">Difficulty</label>
                        <select name="difficulty" class="form-select-github" required>
                            ${['Easy','Medium','Hard'].map(d => `<option value="${d}" ${d === reviewer.difficulty ? 'selected' : ''}>${d}</option>`).join('')}
                        </select>
                    </div>
                </div>
                <div class="form-group-github">
                    <label class="form-label-github">Overview</label>
                    <textarea name="overview" class="form-textarea-github" rows="5" required>${content.overview || ''}</textarea>
                </div>
                <div class="form-group-github">
                    <label class="form-label-github">Key Concepts</label>
                    <div id="editKeyConcepts" style="display: flex; flex-direction: column; gap: 8px;">
                        ${(content.key_concepts || []).map(c => `
                            <div class="concept-row" style="display: grid; grid-template-columns: 1fr 2fr auto; gap: 8px; align-items: start;">
                                <input type="text" class="form-input-github" placeholder="Term" value="${c.term}" required>
                                <input type="text" class="form-input-github" placeholder="Definition" value="${c.definition}" required>
                                <button type="button" onclick="libraryPage.removeEditConceptRow(this)" style="background:#FEE2E2;border:none;color:#DC2626;padding:8px 12px;border-radius:6px;cursor:pointer;font-size:14px;height:38px;">
                                    <i class="fas fa-times"></i>
                                </button>
                            </div>
                        `).join('')}
                    </div>
                    <button type="button" onclick="libraryPage.addEditConceptRow()" style="margin-top:8px;background:#F1F8F4;border:1px solid #E5E7EB;color:#2D5F3F;padding:8px 16px;border-radius:6px;cursor:pointer;font-size:13px;font-weight:600;width:100%;">
                        <i class="fas fa-plus"></i> Add Key Concept
                    </button>
                </div>
                <div class="form-group-github">
                    <label class="form-label-github">Main Content</label>
                    <div id="editMainContent" style="display: flex; flex-direction: column; gap: 12px;">
                        ${(content.main_content || []).map(m => `
                            <div class="content-section" style="background:#F9FAFB;padding:16px;border-radius:8px;border:1px solid #E5E7EB;">
                                <input type="text" class="form-input-github" placeholder="Subtopic" value="${m.subtopic}" required style="margin-bottom:8px;">
                                <textarea class="form-textarea-github" rows="3" placeholder="Explanation..." required style="margin-bottom:8px;">${m.explanation}</textarea>
                                <textarea class="form-textarea-github" rows="2" placeholder="Bullet points (one per line)..." required>${(m.bullet_points || []).join('\n')}</textarea>
                                <button type="button" onclick="libraryPage.removeEditContentSection(this)" style="margin-top:8px;background:#FEE2E2;border:none;color:#DC2626;padding:6px 12px;border-radius:6px;cursor:pointer;font-size:12px;width:100%;">
                                    <i class="fas fa-times"></i> Remove Section
                                </button>
                            </div>
                        `).join('')}
                    </div>
                    <button type="button" onclick="libraryPage.addEditContentSection()" style="margin-top:8px;background:#F1F8F4;border:1px solid #E5E7EB;color:#2D5F3F;padding:8px 16px;border-radius:6px;cursor:pointer;font-size:13px;font-weight:600;width:100%;">
                        <i class="fas fa-plus"></i> Add Content Section
                    </button>
                </div>
                <div class="form-group-github">
                    <label class="form-label-github">Important Reminders</label>
                    <div id="editReminders" style="display: flex; flex-direction: column; gap: 8px;">
                        ${(content.important_reminders || []).map(r => `
                            <div class="reminder-row" style="display:grid;grid-template-columns:1fr auto;gap:8px;align-items:start;">
                                <input type="text" class="form-input-github" value="${r}" required>
                                <button type="button" onclick="libraryPage.removeEditReminderRow(this)" style="background:#FEE2E2;border:none;color:#DC2626;padding:8px 12px;border-radius:6px;cursor:pointer;font-size:14px;height:38px;">
                                    <i class="fas fa-times"></i>
                                </button>
                            </div>
                        `).join('')}
                    </div>
                    <button type="button" onclick="libraryPage.addEditReminderRow()" style="margin-top:8px;background:#F1F8F4;border:1px solid #E5E7EB;color:#2D5F3F;padding:8px 16px;border-radius:6px;cursor:pointer;font-size:13px;font-weight:600;width:100%;">
                        <i class="fas fa-plus"></i> Add Reminder
                    </button>
                </div>
                <button type="submit" class="btn-submit-github" style="margin-top:24px;">
                    <i class="fas fa-save"></i> Save Changes
                </button>
            </form>
        `;
        document.getElementById('editModal').style.display = 'flex';
    }

    closeEditModal() {
        document.getElementById('editModal').style.display = 'none';
    }

    addEditConceptRow() {
        const container = document.getElementById('editKeyConcepts');
        const row = document.createElement('div');
        row.className = 'concept-row';
        row.style.cssText = 'display: grid; grid-template-columns: 1fr 2fr auto; gap: 8px; align-items: start;';
        row.innerHTML = `
            <input type="text" class="form-input-github" placeholder="Term" required>
            <input type="text" class="form-input-github" placeholder="Definition" required>
            <button type="button" onclick="libraryPage.removeEditConceptRow(this)" style="background:#FEE2E2;border:none;color:#DC2626;padding:8px 12px;border-radius:6px;cursor:pointer;font-size:14px;height:38px;">
                <i class="fas fa-times"></i>
            </button>
        `;
        container.appendChild(row);
    }

    removeEditConceptRow(button) {
        const container = document.getElementById('editKeyConcepts');
        if (container.children.length > 1) button.closest('.concept-row').remove();
        else this.app.showToast('At least one key concept is required', 'error');
    }

    addEditContentSection() {
        const container = document.getElementById('editMainContent');
        const section = document.createElement('div');
        section.className = 'content-section';
        section.style.cssText = 'background:#F9FAFB;padding:16px;border-radius:8px;border:1px solid #E5E7EB;';
        section.innerHTML = `
            <input type="text" class="form-input-github" placeholder="Subtopic" required style="margin-bottom:8px;">
            <textarea class="form-textarea-github" rows="3" placeholder="Explanation..." required style="margin-bottom:8px;"></textarea>
            <textarea class="form-textarea-github" rows="2" placeholder="Bullet points (one per line)..." required></textarea>
            <button type="button" onclick="libraryPage.removeEditContentSection(this)" style="margin-top:8px;background:#FEE2E2;border:none;color:#DC2626;padding:6px 12px;border-radius:6px;cursor:pointer;font-size:12px;width:100%;">
                <i class="fas fa-times"></i> Remove Section
            </button>
        `;
        container.appendChild(section);
    }

    removeEditContentSection(button) {
        const container = document.getElementById('editMainContent');
        if (container.children.length > 1) button.closest('.content-section').remove();
        else this.app.showToast('At least one content section is required', 'error');
    }

    addEditReminderRow() {
        const container = document.getElementById('editReminders');
        const row = document.createElement('div');
        row.className = 'reminder-row';
        row.style.cssText = 'display:grid;grid-template-columns:1fr auto;gap:8px;align-items:start;';
        row.innerHTML = `
            <input type="text" class="form-input-github" placeholder="Reminder..." required>
            <button type="button" onclick="libraryPage.removeEditReminderRow(this)" style="background:#FEE2E2;border:none;color:#DC2626;padding:8px 12px;border-radius:6px;cursor:pointer;font-size:14px;height:38px;">
                <i class="fas fa-times"></i>
            </button>
        `;
        container.appendChild(row);
    }

    removeEditReminderRow(button) {
        const container = document.getElementById('editReminders');
        if (container.children.length > 1) button.closest('.reminder-row').remove();
        else this.app.showToast('At least one reminder is required', 'error');
    }

    async handleEditForm(e, id) {
        e.preventDefault();
        const form = e.target;

        const title = form.querySelector('[name="title"]').value;
        const subject = form.querySelector('[name="subject"]').value;
        const grade_level = form.querySelector('[name="grade_level"]').value;
        const difficulty = form.querySelector('[name="difficulty"]').value;
        const overview = form.querySelector('[name="overview"]').value;

        const key_concepts = [];
        document.querySelectorAll('#editKeyConcepts .concept-row').forEach(row => {
            const inputs = row.querySelectorAll('input');
            key_concepts.push({ term: inputs[0].value.trim(), definition: inputs[1].value.trim() });
        });

        const main_content = [];
        document.querySelectorAll('#editMainContent .content-section').forEach(section => {
            const inputs = section.querySelectorAll('input, textarea');
            main_content.push({
                subtopic: inputs[0].value.trim(),
                explanation: inputs[1].value.trim(),
                bullet_points: inputs[2].value.split('\n').filter(l => l.trim())
            });
        });

        const important_reminders = [];
        document.querySelectorAll('#editReminders .reminder-row').forEach(row => {
            important_reminders.push(row.querySelector('input').value.trim());
        });

        const content = { title, overview, key_concepts, main_content, important_reminders, questions: [] };

        this.closeEditModal();
        this.app.showLoading('Saving changes...');
        try {
            await this.app.apiCall(`/api/reviewers/${id}`, {
                method: 'PUT',
                body: JSON.stringify({ title, subject, grade_level, difficulty, content })
            });
            this.app.hideLoading();
            this.app.showToast('Reviewer updated successfully!', 'success');
            await this.refreshPage();
        } catch (error) {
            this.app.hideLoading();
            this.app.showToast('Failed to update reviewer', 'error');
        }
    }

    formatDate(dateString) {
        return new Date(dateString).toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric', 
            year: 'numeric' 
        });
    }

    renderPagination() {
        if (this.filteredReviewers.length === 0) return '';
        
        const totalPages = Math.ceil(this.filteredReviewers.length / this.itemsPerPage);
        
        if (totalPages <= 1) return '';
        
        const startItem = (this.currentPage - 1) * this.itemsPerPage + 1;
        const endItem = Math.min(this.currentPage * this.itemsPerPage, this.filteredReviewers.length);
        
        let pages = [];
        
        if (totalPages <= 7) {
            pages = Array.from({ length: totalPages }, (_, i) => i + 1);
        } else {
            if (this.currentPage <= 3) {
                pages = [1, 2, 3, 4, '...', totalPages];
            } else if (this.currentPage >= totalPages - 2) {
                pages = [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
            } else {
                pages = [1, '...', this.currentPage - 1, this.currentPage, this.currentPage + 1, '...', totalPages];
            }
        }
        
        return `
            <div class="pagination-container">
                <button class="pagination-btn" onclick="libraryPage.goToPage(${this.currentPage - 1})" ${this.currentPage === 1 ? 'disabled' : ''}>
                    <i class="fas fa-chevron-left"></i> Previous
                </button>
                
                ${pages.map(page => {
                    if (page === '...') {
                        return `<span class="pagination-info">...</span>`;
                    }
                    return `
                        <button class="pagination-btn ${page === this.currentPage ? 'active' : ''}" 
                            onclick="libraryPage.goToPage(${page})">
                            ${page}
                        </button>
                    `;
                }).join('')}
                
                <button class="pagination-btn" onclick="libraryPage.goToPage(${this.currentPage + 1})" ${this.currentPage === totalPages ? 'disabled' : ''}>
                    Next <i class="fas fa-chevron-right"></i>
                </button>
                
                <span class="pagination-info" style="margin-left: 8px; border-left: 1px solid #E5E7EB; padding-left: 16px;">
                    ${startItem}-${endItem} of ${this.filteredReviewers.length}
                </span>
            </div>
        `;
    }
    
    goToPage(page) {
        const totalPages = Math.ceil(this.filteredReviewers.length / this.itemsPerPage);
        if (page < 1 || page > totalPages) return;
        
        this.currentPage = page;
        document.getElementById('reviewersGrid').innerHTML = this.renderReviewerCards();
        
        const paginationContainer = document.querySelector('.pagination-container');
        if (paginationContainer) {
            paginationContainer.outerHTML = this.renderPagination();
        }
        
        document.querySelector('.library-main-content').scrollTo({ top: 0, behavior: 'smooth' });
    }

    handleFileSelect(event) {
        const file = event.target.files[0];
        if (file) {
            document.getElementById('fileName').textContent = file.name;
        }
    }

    openSubjectsModal() {
        this.renderSubjectsModal();
        document.getElementById('subjectsModal').style.display = 'flex';
    }

    closeSubjectsModal() {
        document.getElementById('subjectsModal').style.display = 'none';
    }

    renderSubjectsModal() {
        const content = this.subjects.length === 0 ? `
            <div style="text-align: center; padding: 40px 20px; color: #6B7280;">
                <i class="fas fa-book" style="font-size: 32px; margin-bottom: 12px; opacity: 0.5;"></i>
                <p style="margin: 0;">No subjects yet. Add your first one!</p>
            </div>
        ` : `
            <div style="display: flex; flex-direction: column; gap: 8px;">
                ${this.subjects.map(s => `
                    <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px; background: #F9FAFB; border-radius: 8px; border: 1px solid #E5E7EB; transition: all 0.2s;" onmouseover="this.style.borderColor='${s.color || '#2D5F3F'}'" onmouseout="this.style.borderColor='#E5E7EB'">
                        <div style="display: flex; align-items: center; gap: 12px; flex: 1;">
                            <div style="width: 32px; height: 32px; background: ${s.color || '#2D5F3F'}; border-radius: 6px; cursor: pointer; position: relative; box-shadow: 0 2px 4px rgba(0,0,0,0.1);" onclick="libraryPage.openColorPicker(${s.id}, '${s.color || '#2D5F3F'}')" title="Click to change color">
                                <i class="fas fa-palette" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); color: white; font-size: 14px; opacity: 0; transition: opacity 0.2s;" onmouseover="this.style.opacity='1'" onmouseout="this.style.opacity='0'"></i>
                            </div>
                            <span style="font-size: 14px; color: #1A1A2A; font-weight: 500;">${s.name}</span>
                        </div>
                        <button onclick="libraryPage.deleteSubject(${s.id})" style="background: none; border: none; color: #DC2626; cursor: pointer; padding: 6px 10px; border-radius: 4px; transition: all 0.15s;" onmouseover="this.style.background='#FEE2E2'" onmouseout="this.style.background='none'">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </div>
                `).join('')}
            </div>
        `;

        document.getElementById('subjectsContent').innerHTML = `
            <style>
                #newSubjectColor {
                    outline: none;
                    border: none;
                    box-shadow: none;
                    -webkit-appearance: none;
                    padding: 0;
                    cursor: pointer;
                }
                #newSubjectColor:focus {
                    outline: none;
                    box-shadow: none;
                }
            </style>
            ${content}
            <div style="margin-top: 24px; padding-top: 24px; border-top: 1px solid #E5E7EB;">
                <div style="display: flex; gap: 8px; margin-bottom: 12px;">
                    <input type="text" id="newSubjectInput" placeholder="Subject name (e.g., Mathematics)" style="flex: 1; padding: 10px 14px; border: 1px solid #D1D5DB; border-radius: 8px; font-size: 14px; font-family: 'Inter', sans-serif; transition: all 0.2s;" onfocus="this.style.borderColor='#2D5F3F'; this.style.boxShadow='0 0 0 3px rgba(45,95,63,0.1)'" onblur="this.style.borderColor='#D1D5DB'; this.style.boxShadow='none'">
                </div>
                <div style="margin-bottom: 12px;">
                    <label style="display: block; font-size: 12px; color: #6B7280; margin-bottom: 8px; font-weight: 500;">Choose a color</label>
                    <div style="display: grid; grid-template-columns: repeat(8, 1fr); gap: 8px;">
                        ${this.getColorPalette().map(color => `
                            <div class="color-option" data-color="${color}" onclick="libraryPage.selectColor('${color}')" style="width: 100%; aspect-ratio: 1; background: ${color}; border-radius: 6px; cursor: pointer; border: 2px solid transparent; transition: all 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.1);" onmouseover="this.style.transform='scale(1.1)'; this.style.boxShadow='0 4px 8px rgba(0,0,0,0.15)'" onmouseout="this.style.transform='scale(1)'; this.style.boxShadow='0 2px 4px rgba(0,0,0,0.1)'"></div>
                        `).join('')}
                    </div>
                    <input type="color" id="newSubjectColor" value="#2D5F3F" style="margin-top: 12px; width: 100%; height: 40px; border-radius: 8px;">
                </div>
                <button onclick="libraryPage.addSubject()" style="width: 100%; background: linear-gradient(135deg, #2D5F3F 0%, #7CB342 100%); color: white; border: none; padding: 10px 16px; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; transition: all 0.2s;" onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 12px rgba(45,95,63,0.3)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none'">
                    <i class="fas fa-plus"></i> Add Subject
                </button>
            </div>
        `;
    }

    async addSubject() {
        const input = document.getElementById('newSubjectInput');
        const colorInput = document.getElementById('newSubjectColor');
        const name = input.value.trim();
        const color = colorInput?.value || '#2D5F3F';
        if (!name) return;

        if (this.subjects.length >= 20) {
            this.app.showToast('Maximum 20 subjects allowed', 'error');
            return;
        }

        try {
            const newSubject = await this.app.apiCall('/api/subjects', {
                method: 'POST',
                body: JSON.stringify({ name, color })
            });
            this.subjects = await this.fetchSubjects();
            this.renderSubjectsModal();
            this.updateLeftPanel();
            this.app.showToast('Subject added!', 'success');
        } catch (error) {
            this.app.showToast(error.message || 'Failed to add subject', 'error');
        }
    }

    async deleteSubject(id) {
        // Get subject name and reviewer count first
        const subject = this.subjects.find(s => s.id === id);
        if (!subject) return;

        // Count reviewers with this subject
        const reviewerCount = this.reviewers.filter(r => r.subject === subject.name).length;

        const message = reviewerCount > 0 
            ? `This subject has <strong>${reviewerCount} reviewer${reviewerCount !== 1 ? 's' : ''}</strong>. The reviewers will remain but won't be grouped under this subject anymore. Continue?`
            : `Are you sure you want to delete "<strong>${subject.name}</strong>"?`;

        ConfirmModal.show({
            title: 'Delete Subject',
            message: message,
            confirmText: 'Delete',
            cancelText: 'Cancel',
            type: 'danger',
            onConfirm: async () => {
                try {
                    await this.app.apiCall(`/api/subjects/${id}`, { method: 'DELETE' });
                    this.subjects = await this.fetchSubjects();
                    this.renderSubjectsModal();
                    this.updateLeftPanel();
                    
                    if (this.selectedSubject === subject.name) {
                        this.selectedSubject = null;
                        this.applyFilters();
                    }
                    
                    this.app.showToast('Subject deleted', 'success');
                } catch (error) {
                    this.app.showToast('Failed to delete subject', 'error');
                }
            }
        });
    }

    getColorPalette() {
        return [
            '#2D5F3F', '#7CB342', '#0EA5E9', '#8B5CF6',
            '#EC4899', '#F59E0B', '#EF4444', '#10B981',
            '#3B82F6', '#6366F1', '#14B8A6', '#F97316',
            '#84CC16', '#06B6D4', '#A855F7', '#EAB308'
        ];
    }

    selectColor(color) {
        document.getElementById('newSubjectColor').value = color;
        document.querySelectorAll('.color-option').forEach(el => {
            el.style.border = el.dataset.color === color ? '2px solid #1A1A2A' : '2px solid transparent';
        });
    }

    async openColorPicker(subjectId, currentColor) {
        const colors = this.getColorPalette();
        const modal = document.createElement('div');
        modal.id = 'colorPickerModal';
        modal.style.cssText = 'position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 10000;';
        modal.innerHTML = `
            <div style="background: white; border-radius: 16px; padding: 24px; max-width: 400px; width: 90%;">
                <h3 style="margin: 0 0 16px 0; font-size: 18px; color: #1A1A2A;">Change Subject Color</h3>
                <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px;">
                    ${colors.map(color => `
                        <div class="color-picker-option" data-color="${color}" style="width: 100%; aspect-ratio: 1; background: ${color}; border-radius: 8px; cursor: pointer; border: 3px solid ${color === currentColor ? '#1A1A2A' : 'transparent'}; transition: all 0.2s; box-shadow: 0 2px 8px rgba(0,0,0,0.15);" onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'"></div>
                    `).join('')}
                </div>
                <div style="display: flex; gap: 8px;">
                    <button id="cancelColorBtn" style="flex: 1; padding: 10px; border: 1px solid #D1D5DB; background: white; border-radius: 8px; cursor: pointer; font-weight: 500; color: #6B7280;">Cancel</button>
                    <button id="saveColorBtn" style="flex: 1; padding: 10px; background: linear-gradient(135deg, #2D5F3F, #7CB342); color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 600;">Save</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        const selectedOption = modal.querySelector(`[data-color="${currentColor}"]`);
        if (selectedOption) selectedOption.dataset.selected = 'true';
        
        modal.querySelectorAll('.color-picker-option').forEach(option => {
            option.addEventListener('click', function() {
                modal.querySelectorAll('.color-picker-option').forEach(el => {
                    el.style.border = '3px solid transparent';
                    delete el.dataset.selected;
                });
                this.style.border = '3px solid #1A1A2A';
                this.dataset.selected = 'true';
            });
        });
        
        modal.querySelector('#cancelColorBtn').addEventListener('click', () => {
            modal.remove();
        });
        
        modal.querySelector('#saveColorBtn').addEventListener('click', () => {
            const selected = modal.querySelector('.color-picker-option[data-selected="true"]');
            const newColor = selected ? selected.dataset.color : currentColor;
            this.updateSubjectColor(subjectId, newColor);
            modal.remove();
        });
    }

    async updateSubjectColor(subjectId, color) {
        try {
            await this.app.apiCall(`/api/subjects/${subjectId}`, {
                method: 'PUT',
                body: JSON.stringify({ color })
            });
            this.subjects = await this.fetchSubjects();
            this.renderSubjectsModal();
            this.updateLeftPanel();
            this.app.showToast('Color updated!', 'success');
        } catch (error) {
            this.app.showToast('Failed to update color', 'error');
        }
    }

    openAndSwitch(tab) {
        this.openCreateModal();
        setTimeout(() => this.switchTab(tab), 50);
    }

    updateToolbar() {
        const clearBtn = document.getElementById('clearFilterBtn');
        if (!clearBtn) return;
        
        const hasFilters = this.selectedSubject || 
                          document.getElementById('difficultyFilter')?.value || 
                          document.getElementById('gradeLevelFilter')?.value || 
                          document.getElementById('searchInput')?.value;
        
        if (hasFilters) {
            clearBtn.innerHTML = `
                <button onclick="libraryPage.clearFilters()" style="
                    background: none;
                    border: none;
                    color: #DC2626;
                    font-size: 12px;
                    font-weight: 600;
                    cursor: pointer;
                    font-family: 'Inter', sans-serif;
                    white-space: nowrap;
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    padding: 6px 8px;
                    border-radius: 6px;
                    transition: background 0.15s;
                " onmouseover="this.style.background='#FEE2E2'" onmouseout="this.style.background='none'">
                    <i class="fas fa-times"></i> Clear
                </button>
            `;
        } else {
            clearBtn.innerHTML = '';
        }
    }

    updateLeftPanel() {
        const leftPanel = document.querySelector('.library-left-panel');
        if (leftPanel) {
            leftPanel.innerHTML = `
                <div class="panel-header">
                    <span class="panel-title">My Subjects</span>
                    <button class="panel-action" onclick="libraryPage.openSubjectsModal()">Manage</button>
                </div>
                ${this.renderSubjectsList()}
            `;
        }
    }

    async refreshPage() {
        // Fetch new data
        this.reviewers = await this.fetchReviewers();
        this.activities = await this.fetchActivity();
        
        // Reset filtered reviewers to full list BEFORE applyFilters
        this.filteredReviewers = [...this.reviewers];
        this.currentPage = 1;
        
        // Update title bar subtitle
        const subtitle = document.querySelector('.lib-subtitle');
        if (subtitle) {
            if (this.reviewers.length === 0) {
                subtitle.textContent = 'No reviewers yet — create your first one';
                subtitle.style.fontStyle = 'italic';
            } else {
                const uniqueSubjects = [...new Set(this.reviewers.map(r => r.subject))].length;
                subtitle.textContent = `${this.reviewers.length} reviewer${this.reviewers.length !== 1 ? 's' : ''} across ${uniqueSubjects} subject${uniqueSubjects !== 1 ? 's' : ''}`;
                subtitle.style.fontStyle = 'normal';
            }
        }
        
        // Update quick stats banner (only the banner itself, not parent)
        const quickStatsContainer = document.querySelector('.quick-stats-banner');
        const statsHTML = this.renderQuickStats();
        
        if (quickStatsContainer) {
            // Replace existing banner
            if (statsHTML) {
                quickStatsContainer.outerHTML = statsHTML;
            } else {
                // Remove banner if no reviewers
                quickStatsContainer.remove();
            }
        } else if (statsHTML) {
            // Insert banner before top bar if it doesn't exist but we have reviewers
            const topBar = document.querySelector('.library-top-bar');
            if (topBar) {
                topBar.insertAdjacentHTML('beforebegin', statsHTML);
            }
        }
        
        // Update recently viewed
        const recentlyViewedContainer = document.querySelector('.recently-viewed');
        const recentHTML = this.renderRecentlyViewed();
        
        if (recentlyViewedContainer) {
            if (recentHTML) {
                recentlyViewedContainer.outerHTML = recentHTML;
            } else {
                recentlyViewedContainer.remove();
            }
        } else if (recentHTML) {
            const reviewersGrid = document.getElementById('reviewersGrid');
            if (reviewersGrid) {
                reviewersGrid.insertAdjacentHTML('beforebegin', recentHTML);
            }
        }
        
        // Update activity panel
        const activityPanel = document.querySelector('.library-right-panel');
        if (activityPanel) {
            activityPanel.innerHTML = `
                <div class="activity-header">
                    <span class="panel-title">Recent Activity</span>
                </div>
                ${this.renderActivityPanel()}
            `;
        }
        
        // Apply filters LAST - this updates the reviewer grid and pagination
        this.applyFilters();
    }

    async refreshReviewers() {
        this.reviewers = await this.fetchReviewers();
        this.filteredReviewers = [...this.reviewers];
        const mainContent = document.querySelector('.library-main-content');
        if (mainContent) {
            const contentArea = mainContent.querySelector('.content-area');
            if (contentArea) {
                contentArea.innerHTML = this.renderReviewerCards();
            }
        }
    }

    async afterRender() {
        // Initialize all custom selects after page renders
        setTimeout(() => {
            CustomSelectHelper.replaceAllSelects(document.getElementById('page-content'));
        }, 100);
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + K: Focus search
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                document.getElementById('searchInput')?.focus();
            }
            // Ctrl/Cmd + N: New reviewer
            if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
                e.preventDefault();
                this.openCreateModal();
            }
            // Escape: Close modals
            if (e.key === 'Escape') {
                this.closeCreateModal();
                this.closeViewerModal();
                this.closeSubjectsModal();
                this.closeEditModal();
            }
        });
    }

    showKeyboardShortcuts() {
        const modal = document.createElement('div');
        modal.className = 'modal-github';
        modal.innerHTML = `
            <div class="modal-content-github" style="max-width: 500px;">
                <div class="modal-header-github">
                    <h2 class="modal-title-github">Keyboard Shortcuts</h2>
                    <button class="modal-close-github" onclick="this.closest('.modal-github').remove()">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.75.75 0 1 1 1.06 1.06L9.06 8l3.22 3.22a.75.75 0 1 1-1.06 1.06L8 9.06l-3.22 3.22a.75.75 0 0 1-1.06-1.06L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06z"></path>
                        </svg>
                    </button>
                </div>
                <div class="modal-body-github">
                    <style>
                        .shortcut-list {
                            display: flex;
                            flex-direction: column;
                            gap: 12px;
                        }
                        .shortcut-item {
                            display: flex;
                            justify-content: space-between;
                            align-items: center;
                            padding: 12px;
                            background: #F9FAFB;
                            border-radius: 6px;
                            border: 1px solid #E5E7EB;
                        }
                        .shortcut-label {
                            font-size: 14px;
                            color: #1A1A2A;
                            font-family: 'Inter', sans-serif;
                        }
                        .shortcut-keys {
                            display: flex;
                            gap: 4px;
                        }
                        .shortcut-key {
                            padding: 4px 8px;
                            background: white;
                            border: 1px solid #D1D5DB;
                            border-radius: 4px;
                            font-size: 12px;
                            font-weight: 600;
                            color: #6B7280;
                            font-family: 'Inter', monospace;
                            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
                        }
                    </style>
                    <div class="shortcut-list">
                        <div class="shortcut-item">
                            <span class="shortcut-label">Focus search</span>
                            <div class="shortcut-keys">
                                <span class="shortcut-key">Ctrl</span>
                                <span class="shortcut-key">K</span>
                            </div>
                        </div>
                        <div class="shortcut-item">
                            <span class="shortcut-label">Create new reviewer</span>
                            <div class="shortcut-keys">
                                <span class="shortcut-key">Ctrl</span>
                                <span class="shortcut-key">N</span>
                            </div>
                        </div>
                        <div class="shortcut-item">
                            <span class="shortcut-label">Close modal</span>
                            <div class="shortcut-keys">
                                <span class="shortcut-key">Esc</span>
                            </div>
                        </div>
                    </div>
                    <p style="margin-top: 16px; font-size: 12px; color: #6B7280; text-align: center; font-family: 'Inter', sans-serif;">
                        Use <span class="shortcut-key" style="display: inline-block; padding: 2px 6px; margin: 0 2px;">Cmd</span> instead of <span class="shortcut-key" style="display: inline-block; padding: 2px 6px; margin: 0 2px;">Ctrl</span> on Mac
                    </p>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.style.display = 'flex';
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    }
}
