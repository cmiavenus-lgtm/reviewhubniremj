class ExamPage {
    constructor(app) {
        this.app = app;
        this.questions = [];
        this.answers = {};
        this.currentQuestion = 0;
        this.timer = null;
        this.timeRemaining = 0;
        this.startTime = null;
        this.mode = 'all';
        this.reviewerId = null;
        this.reviewerTitle = '';
        this.sessionId = null;
    }

    async render() {
        const [reviewers, examHistory, examStats] = await Promise.all([
            this.app.apiCall('/api/reviewers'),
            this.app.apiCall('/api/exams/history').catch(() => []),
            this.app.apiCall('/api/exams/stats').catch(() => ({ total_exams: 0, average_score: 0, highest_score: 0 }))
        ]);
        
        this.examHistory = examHistory;
        this.examStats = examStats;
        const selectedId = localStorage.getItem('selectedReviewerId');

        return `
            <div id="examPageHeader" style="display: flex; justify-content: space-between; align-items: center; padding: 14px 0; border-bottom: 1px solid #E5E7EB; margin-bottom: 18px;">
                <div>
                    <h1 style="font-size: 18px; font-weight: 700; color: #1A1A2A; margin: 0 0 3px 0;">Sample Exam</h1>
                    <p id="examSubtitle" style="font-size: 13px; color: #6B7280; margin: 0;">
                        <span style="color: #D1D5DB;">•</span> ${reviewers.length} reviewers available
                    </p>
                </div>
                <div id="examHeaderActions" style="display: flex; gap: 8px;">
                    <button style="background: #F1F8F4; border: 1px solid #E5E7EB; border-radius: 50px; padding: 6px 14px; font-size: 13px; font-weight: 500; color: #374151; font-family: 'Inter'; cursor: pointer;" onclick="app.loadPage('library')">
                        <i class="fas fa-book"></i> Browse Reviewers
                    </button>
                    <button style="background: #F1F8F4; border: 1px solid #E5E7EB; border-radius: 50px; padding: 6px 14px; font-size: 13px; font-weight: 500; color: #374151; font-family: 'Inter'; cursor: pointer;" onclick="app.loadPage('progress')">
                        <i class="fas fa-chart-line"></i> View Progress
                    </button>
                </div>
            </div>

            <div class="exam-container">
                <div id="examConfig" class="exam-config">
                    <!-- How It Works Guide (Full Width) -->
                    <div style="grid-column: 1 / -1; margin-bottom: 20px;">
                        <div style="display: grid; grid-template-columns: 1fr auto 1fr auto 1fr; gap: 12px; align-items: center;">
                            <div style="background: white; border: 1px solid #E5E7EB; border-radius: 8px; padding: 16px; display: flex; align-items: center; gap: 12px;">
                                <div style="width: 32px; height: 32px; background: linear-gradient(135deg, #2D5F3F, #7CB342); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: 700; font-size: 14px; font-family: 'Inter', sans-serif; flex-shrink: 0;">1</div>
                                <div>
                                    <div style="font-size: 12px; font-weight: 600; color: #1A1A2A; font-family: 'Inter', sans-serif; margin-bottom: 2px;">Pick a Reviewer</div>
                                    <div style="font-size: 11px; color: #6B7280; font-family: 'Inter', sans-serif;">Choose from your library</div>
                                </div>
                            </div>
                            <i class="fas fa-arrow-right" style="color: #D1D5DB; font-size: 14px;"></i>
                            <div style="background: white; border: 1px solid #E5E7EB; border-radius: 8px; padding: 12px; display: flex; align-items: center; gap: 10px;">
                                <div style="width: 32px; height: 32px; background: linear-gradient(135deg, #2D5F3F, #7CB342); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: 700; font-size: 14px; font-family: 'Inter', sans-serif; flex-shrink: 0;">2</div>
                                <div>
                                    <div style="font-size: 12px; font-weight: 600; color: #1A1A2A; font-family: 'Inter', sans-serif; margin-bottom: 2px;">Set Timer & Mode</div>
                                    <div style="font-size: 11px; color: #6B7280; font-family: 'Inter', sans-serif;">Configure your exam</div>
                                </div>
                            </div>
                            <i class="fas fa-arrow-right" style="color: #D1D5DB; font-size: 14px;"></i>
                            <div style="background: white; border: 1px solid #E5E7EB; border-radius: 8px; padding: 12px; display: flex; align-items: center; gap: 10px;">
                                <div style="width: 32px; height: 32px; background: linear-gradient(135deg, #2D5F3F, #7CB342); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: 700; font-size: 14px; font-family: 'Inter', sans-serif; flex-shrink: 0;">3</div>
                                <div>
                                    <div style="font-size: 12px; font-weight: 600; color: #1A1A2A; font-family: 'Inter', sans-serif; margin-bottom: 2px;">Get AI Results</div>
                                    <div style="font-size: 11px; color: #6B7280; font-family: 'Inter', sans-serif;">Instant grading & feedback</div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Quick Stats Banner (only if user has taken exams) -->
                    <div id="examQuickStats" style="grid-column: 1 / -1; margin-bottom: 16px;">
                        ${examStats.total_exams > 0 ? `
                            <div class="quick-stats-banner" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px;">
                                <div class="quick-stat-card" style="background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 8px; padding: 16px; text-align: center;">
                                    <i class="fas fa-book" style="font-size: 24px; color: #2D5F3F; margin-bottom: 8px;"></i>
                                    <div class="quick-stat-value" style="font-size: 24px; font-weight: 700; color: #1A1A2A; font-family: 'Inter', sans-serif;">${reviewers.length}</div>
                                    <div class="quick-stat-label" style="font-size: 11px; color: #6B7280; text-transform: uppercase; font-family: 'Inter', sans-serif; margin-top: 4px;">Available Reviewers</div>
                                </div>
                                <div class="quick-stat-card" style="background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 8px; padding: 16px; text-align: center;">
                                    <i class="fas fa-clipboard-check" style="font-size: 24px; color: #7CB342; margin-bottom: 8px;"></i>
                                    <div class="quick-stat-value" style="font-size: 24px; font-weight: 700; color: #1A1A2A; font-family: 'Inter', sans-serif;">${examStats.total_exams}</div>
                                    <div class="quick-stat-label" style="font-size: 11px; color: #6B7280; text-transform: uppercase; font-family: 'Inter', sans-serif; margin-top: 4px;">Exams Taken</div>
                                </div>
                                <div class="quick-stat-card" style="background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 8px; padding: 16px; text-align: center;">
                                    <i class="fas fa-trophy" style="font-size: 24px; color: #F59E0B; margin-bottom: 8px;"></i>
                                    <div class="quick-stat-value" style="font-size: 24px; font-weight: 700; color: #1A1A2A; font-family: 'Inter', sans-serif;">${Math.round(examStats.highest_score)}%</div>
                                    <div class="quick-stat-label" style="font-size: 11px; color: #6B7280; text-transform: uppercase; font-family: 'Inter', sans-serif; margin-top: 4px;">Your Best Score</div>
                                </div>
                            </div>
                        ` : `
                            <div style="background: #F1F8F4; border: 1px solid #7CB342; border-radius: 8px; padding: 20px; text-align: center;">
                                <div style="font-size: 32px; margin-bottom: 8px;">🚀</div>
                                <p style="font-size: 14px; font-weight: 600; color: #1A1A2A; margin: 0 0 4px 0; font-family: 'Inter', sans-serif;">Ready to test your knowledge?</p>
                                <p style="font-size: 13px; color: #6B7280; margin: 0; font-family: 'Inter', sans-serif;">Select a reviewer and start your exam.</p>
                            </div>
                        `}
                    </div>
                    
                    <!-- Left: Config Card -->
                    <div class="config-card">
                        <h2>Configure Your Exam</h2>
                        
                        <div class="form-group" style="margin-bottom: 20px;">
                            <label class="form-label-github">Select Reviewer</label>
                            <select id="reviewerSelect" class="form-select-github" onchange="examPage.loadReviewerPreview()">
                                <option value="">Choose a reviewer...</option>
                                ${reviewers.map(r => `
                                    <option value="${r.id}" ${r.id == selectedId ? 'selected' : ''}>
                                        ${r.title}
                                    </option>
                                `).join('')}
                            </select>
                        </div>
                        
                        <!-- Reviewer Preview Card -->
                        <div id="reviewerPreview" style="display: none; margin-bottom: 20px;"></div>

                        <div class="form-group" style="margin-bottom: 20px;">
                            <label class="form-label-github">Timer</label>
                            <div class="timer-options">
                                <button class="timer-btn" onclick="examPage.setTimer(5)">5 min</button>
                                <button class="timer-btn" onclick="examPage.setTimer(10)">10 min</button>
                                <button class="timer-btn" onclick="examPage.setTimer(15)">15 min</button>
                                <button class="timer-btn" onclick="examPage.setTimer(30)">30 min</button>
                                <button class="timer-btn active" onclick="examPage.setTimer(0)">Untimed</button>
                            </div>
                            <div id="estimatedTime" style="font-size: 12px; color: #6B7280; margin-top: 8px; font-family: 'Inter', sans-serif;"></div>
                        </div>

                        <div class="form-group" style="margin-bottom: 24px;">
                            <label class="form-label-github">Mode</label>
                            <div class="mode-options">
                                <button class="mode-btn active" onclick="examPage.setMode('all')">
                                    All at Once
                                </button>
                                <button class="mode-btn" onclick="examPage.setMode('one')">
                                    One at a Time
                                </button>
                            </div>
                        </div>
                        
                        <!-- Exam Tips Card (Collapsible) -->
                        <div style="background: #FEF3C7; border: 1px solid #F59E0B; border-radius: 8px; padding: 14px; margin-bottom: 20px;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; cursor: pointer;" onclick="examPage.toggleTips()">
                                <div style="display: flex; align-items: center; gap: 8px;">
                                    <span style="font-size: 16px;">💡</span>
                                    <span style="font-size: 13px; font-weight: 600; color: #92400E; font-family: 'Inter', sans-serif;">Exam Tips</span>
                                </div>
                                <i id="tipsToggleIcon" class="fas fa-chevron-down" style="color: #92400E; font-size: 11px; transition: transform 0.3s;"></i>
                            </div>
                            <div id="tipsContent" style="display: block;">
                                <ul style="margin: 0; padding-left: 18px; font-size: 12px; color: #92400E; font-family: 'Inter', sans-serif; line-height: 1.7;">
                                    <li>Read each question carefully before answering</li>
                                    <li>Flag questions you're unsure about and come back later</li>
                                    <li>Short answer and essay questions are AI-graded — write in complete sentences</li>
                                    <li>Your answers auto-save as you go</li>
                                </ul>
                            </div>
                        </div>

                        <button class="btn-create-reviewer" onclick="examPage.startExam()">
                            <i class="fas fa-play"></i> Start Exam
                        </button>
                    </div>

                    <!-- Right: Recent Activity Panel -->
                    <div class="exam-activity-panel" style="display: flex; flex-direction: column; gap: 16px;">
                        <div>
                            <div class="activity-header">
                                <span>Recent Exams</span>
                            </div>
                            <div id="examActivityList"></div>
                        </div>
                        <div id="examQuickRetake"></div>
                    </div>
                </div>

                <div id="examArea" style="display: none;">
                    <!-- Full-width progress bar -->
                    <div id="examProgressBarTop" style="position: sticky; top: 0; z-index: 100; height: 4px; background: #E5E7EB; width: 100%; margin-bottom: 16px;">
                        <div id="progressBarTopFill" style="height: 100%; width: 0%; background: linear-gradient(90deg, #2D5F3F, #7CB342); transition: width 0.3s;"></div>
                    </div>
                    
                    <div class="exam-3col-layout">
                        <!-- Left Sidebar: Question Navigator -->
                        <div class="exam-sidebar-left">
                            <h3><i class="fas fa-list"></i> Questions</h3>
                            <div class="question-nav-grid" id="questionNavGrid"></div>
                            <div class="nav-legend">
                                <div class="legend-item">
                                    <div class="legend-box"></div>
                                    <span>Unanswered</span>
                                </div>
                                <div class="legend-item">
                                    <div class="legend-box answered"></div>
                                    <span>Answered</span>
                                </div>
                                <div class="legend-item">
                                    <div class="legend-box current"></div>
                                    <span>Current</span>
                                </div>
                                <div class="legend-item">
                                    <div class="legend-box flagged"></div>
                                    <span>Flagged</span>
                                </div>
                            </div>
                            <div class="panel-action">
                                <a onclick="examPage.jumpToUnanswered()">Jump to unanswered</a>
                            </div>
                        </div>

                        <!-- Center: Question Content -->
                        <div class="exam-main-content">
                            <!-- Auto-save indicator -->
                            <div id="autoSaveIndicator" style="font-size: 11px; color: #9CA3AF; margin-bottom: 8px; opacity: 0; transition: opacity 0.3s; font-family: 'Inter', sans-serif;">
                                <i class="fas fa-check-circle"></i> Auto-saved
                            </div>
                            
                            <div class="exam-header">
                                <div class="exam-info" id="examTitle"></div>
                                <div class="exam-meta">
                                    <span><i class="fas fa-question-circle"></i> <span id="totalQuestions"></span> Questions</span>
                                    <span><i class="fas fa-clock"></i> <span id="examMode"></span></span>
                                </div>
                            </div>

                            <div id="questionsContainer"></div>

                            <div class="exam-footer">
                                <button class="btn btn-secondary" onclick="examPage.prevQuestion()" 
                                    id="prevQuestionBtn" style="display: none;">
                                    <i class="fas fa-chevron-left"></i> Previous
                                </button>
                                <button class="btn btn-primary" onclick="examPage.nextQuestion()" 
                                    id="nextQuestionBtn" style="display: none;">
                                    Next <i class="fas fa-chevron-right"></i>
                                </button>
                            </div>
                        </div>

                        <!-- Right Sidebar: Timer & Progress -->
                        <div class="exam-sidebar-right">
                            <div class="exam-timer-card">
                                <h3>Time Remaining</h3>
                                <div class="timer-display" id="examTimer">--:--</div>
                                <div class="timer-label">Minutes</div>
                            </div>

                            <div class="exam-progress-card">
                                <h3>Progress</h3>
                                <div class="progress-stat">
                                    <span class="progress-stat-label">Answered</span>
                                    <span class="progress-stat-value" id="answeredCount">0 / 0</span>
                                </div>
                                <div class="progress-stat">
                                    <span class="progress-stat-label">Completion</span>
                                    <span class="progress-stat-value" id="completionPercent">0%</span>
                                </div>
                                <div class="progress-bar-exam">
                                    <div class="progress-fill" id="progressFill" style="width: 0%"></div>
                                </div>
                            </div>

                            <div class="exam-submit-card">
                                <p>Ready to submit? Make sure you've answered all questions.</p>
                                <button class="btn-submit-exam" onclick="examPage.submitExam()">
                                    <i class="fas fa-check-circle"></i> Submit Exam
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <div id="resultsArea" style="display: none;">
                    <div class="results-2col-layout" style="display: grid; grid-template-columns: 1fr 280px; gap: 24px; align-items: start; max-width: 1200px; margin: 0 auto;">
                        <!-- Left Column: Main Results -->
                        <div class="results-main">
                            <div id="resultsHeader"></div>
                            <div id="resultsBreakdown"></div>
                        </div>
                        
                        <!-- Right Column: Sticky Sidebar -->
                        <div class="results-sidebar" style="position: sticky; top: 32px;">
                            <div id="resultsSummaryCard"></div>
                            <div id="resultsPerformanceCard"></div>
                            <div id="resultsActionsCard"></div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    setTimer(minutes) {
        this.timeRemaining = minutes * 60;
        document.querySelectorAll('.timer-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        event.target.classList.add('active');
    }

    setMode(mode) {
        this.mode = mode;
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        event.target.classList.add('active');
    }

    toggleTips() {
        const content = document.getElementById('tipsContent');
        const icon = document.getElementById('tipsToggleIcon');
        
        if (content && icon) {
            if (content.style.display === 'none') {
                content.style.display = 'block';
                icon.style.transform = 'rotate(0deg)';
            } else {
                content.style.display = 'none';
                icon.style.transform = 'rotate(-90deg)';
            }
        }
    }

    async startExam() {
        this.reviewerId = document.getElementById('reviewerSelect').value;
        if (!this.reviewerId) {
            this.app.showToast('Please select a reviewer', 'error');
            return;
        }

        this.app.showLoading();
        try {
            const data = await this.app.apiCall(`/api/exams/start/${this.reviewerId}`, { method: 'POST' });
            this.questions = data.questions;
            this.sessionId = data.sessionId;
            this.reviewerTitle = data.reviewerTitle || data.title;
            this.answers = {};
            this.flagged = {};
            this.currentQuestion = 0;
            this.startTime = Date.now();

            document.getElementById('examConfig').style.display = 'none';
            document.getElementById('examArea').style.display = 'block';
            document.getElementById('examTitle').textContent = this.reviewerTitle;
            document.getElementById('totalQuestions').textContent = this.questions.length;
            document.getElementById('examMode').textContent = this.mode === 'all' ? 'All at Once' : 'One at a Time';

            // Update header for active exam
            this.updateHeaderForExam();

            if (this.timeRemaining > 0) {
                this.startTimer();
            } else {
                document.getElementById('examTimer').textContent = 'Untimed';
            }

            this.renderQuestionNav();
            this.renderQuestions();
            this.updateProgress();
            this.app.hideLoading();
        } catch (error) {
            this.app.hideLoading();
            this.app.showToast('Failed to start exam', 'error');
        }
    }

    startTimer() {
        this.timer = setInterval(() => {
            this.timeRemaining--;
            const minutes = Math.floor(this.timeRemaining / 60);
            const seconds = this.timeRemaining % 60;
            const timerEl = document.getElementById('examTimer');
            timerEl.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;

            if (this.timeRemaining <= 60) {
                timerEl.classList.add('danger');
            } else if (this.timeRemaining <= 300) {
                timerEl.classList.add('warning');
            }

            if (this.timeRemaining <= 0) {
                clearInterval(this.timer);
                this.submitExam();
            }
        }, 1000);
    }

    renderQuestionNav() {
        const grid = document.getElementById('questionNavGrid');
        if (!grid) return;
        
        grid.innerHTML = this.questions.map((q, i) => {
            const isAnswered = this.answers[i] !== undefined && this.answers[i] !== '' && this.answers[i] !== null;
            const isCurrent = i === this.currentQuestion;
            const isFlagged = this.flagged[i] || false;
            
            let classes = 'question-nav-btn';
            if (isCurrent) classes += ' active';
            else if (isFlagged) classes += ' flagged';
            else if (isAnswered) classes += ' answered';
            
            return `
                <button class="${classes}" onclick="examPage.jumpToQuestion(${i})">
                    ${i + 1}
                </button>
            `;
        }).join('');
    }
    
    jumpToUnanswered() {
        const unansweredIndex = this.questions.findIndex((q, i) => {
            return this.answers[i] === undefined || this.answers[i] === '' || this.answers[i] === null;
        });
        
        if (unansweredIndex !== -1) {
            if (this.mode === 'one') {
                this.currentQuestion = unansweredIndex;
                this.renderQuestions();
                this.renderQuestionNav();
            } else {
                // In all-at-once mode, scroll to the unanswered question
                const questionBlock = document.querySelector(`[data-question-index="${unansweredIndex}"]`);
                if (questionBlock) {
                    questionBlock.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }
        } else {
            this.app.showToast('All questions answered!', 'success');
        }
    }

    jumpToQuestion(index) {
        if (this.mode === 'one') {
            this.currentQuestion = index;
            this.renderQuestions();
            this.renderQuestionNav();
        } else {
            // In all-at-once mode, scroll to the question
            const questionBlock = document.querySelector(`[data-question-index="${index}"]`);
            if (questionBlock) {
                questionBlock.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }

    updateProgress() {
        const answered = Object.keys(this.answers).filter(k => this.answers[k] !== '' && this.answers[k] !== undefined).length;
        const total = this.questions.length;
        const percent = Math.round((answered / total) * 100);

        document.getElementById('answeredCount').textContent = `${answered} / ${total}`;
        document.getElementById('completionPercent').textContent = `${percent}%`;
        document.getElementById('progressFill').style.width = `${percent}%`;
        
        // Update top progress bar
        const topBar = document.getElementById('progressBarTopFill');
        if (topBar) {
            topBar.style.width = `${percent}%`;
        }
        
        this.renderQuestionNav();
        
        // Update header answered count
        const headerAnswered = document.getElementById('headerAnsweredCount');
        if (headerAnswered) {
            headerAnswered.textContent = `${answered} / ${total}`;
        }
        
        // Show auto-save indicator briefly
        const indicator = document.getElementById('autoSaveIndicator');
        if (indicator) {
            indicator.style.opacity = '1';
            setTimeout(() => {
                indicator.style.opacity = '0';
            }, 1500);
        }
    }

    updateHeaderForExam() {
        const subtitle = document.getElementById('examSubtitle');
        const actions = document.getElementById('examHeaderActions');
        
        if (subtitle) {
            const answered = Object.keys(this.answers).filter(k => this.answers[k] !== '' && this.answers[k] !== undefined).length;
            subtitle.innerHTML = `<span style="color: #D1D5DB;">•</span> Reviewing: ${this.reviewerTitle}`;
        }
        
        if (actions) {
            actions.innerHTML = `
                <button style="background: #F1F8F4; border: 1px solid #E5E7EB; border-radius: 50px; padding: 6px 14px; font-size: 13px; font-weight: 500; color: #374151; font-family: 'Inter'; cursor: pointer;">
                    <i class="fas fa-check-circle"></i> Questions: <span id="headerAnsweredCount">0 / ${this.questions.length}</span> answered
                </button>
                <button style="background: #FEF2F2; border: 1px solid #FCA5A5; border-radius: 50px; padding: 6px 14px; font-size: 13px; font-weight: 500; color: #DC2626; font-family: 'Inter'; cursor: pointer;" onclick="examPage.exitExam()">
                    <i class="fas fa-times"></i> Exit Exam
                </button>
            `;
        }
    }

    updateHeaderForResults() {
        const subtitle = document.getElementById('examSubtitle');
        const actions = document.getElementById('examHeaderActions');
        
        if (subtitle) {
            subtitle.innerHTML = `<span style="color: #D1D5DB;">•</span> Exam complete`;
        }
        
        if (actions) {
            actions.innerHTML = `
                <button style="background: #F1F8F4; border: 1px solid #E5E7EB; border-radius: 50px; padding: 6px 14px; font-size: 13px; font-weight: 500; color: #374151; font-family: 'Inter'; cursor: pointer;" onclick="examPage.retakeExam()">
                    <i class="fas fa-redo"></i> Retake
                </button>
                <button style="background: #F1F8F4; border: 1px solid #E5E7EB; border-radius: 50px; padding: 6px 14px; font-size: 13px; font-weight: 500; color: #374151; font-family: 'Inter'; cursor: pointer;" onclick="examPage.shareResults()">
                    <i class="fas fa-share"></i> Share Results
                </button>
            `;
        }
    }

    exitExam() {
        if (confirm('Are you sure you want to exit? Your progress will be lost.')) {
            if (this.timer) clearInterval(this.timer);
            
            // Clean up scroll handler
            const mainContent = document.querySelector('.exam-main-content');
            if (mainContent && this.scrollHandler) {
                mainContent.removeEventListener('scroll', this.scrollHandler);
                this.scrollHandler = null;
            }
            
            this.retakeExam();
        }
    }

    shareResults() {
        const percentage = Math.round((this.lastResults?.percentage || 0));
        const score = `${this.lastResults?.score || 0}/${this.lastResults?.total || 0}`;
        const summary = `I scored ${percentage}% (${score}) on "${this.reviewerTitle}" exam in ReviewHub! 🎓`;
        
        navigator.clipboard.writeText(summary).then(() => {
            this.app.showToast('Results copied to clipboard!', 'success');
        }).catch(() => {
            this.app.showToast('Failed to copy results', 'error');
        });
    }

    renderQuestions() {
        const container = document.getElementById('questionsContainer');

        if (this.mode === 'all') {
            container.innerHTML = this.questions.map((q, i) => this.renderQuestion(q, i)).join('');
            document.getElementById('prevQuestionBtn').style.display = 'none';
            document.getElementById('nextQuestionBtn').style.display = 'none';
            
            // Setup scroll tracking for all-at-once mode
            setTimeout(() => {
                const mainContent = document.querySelector('.exam-main-content');
                if (mainContent) {
                    // Remove old listener if exists
                    if (this.scrollHandler) {
                        mainContent.removeEventListener('scroll', this.scrollHandler);
                    }
                    
                    let scrollTimeout;
                    this.scrollHandler = () => {
                        clearTimeout(scrollTimeout);
                        scrollTimeout = setTimeout(() => {
                            const questionBlocks = document.querySelectorAll('[data-question-index]');
                            let closestIndex = 0;
                            let closestDistance = Infinity;
                            
                            questionBlocks.forEach(block => {
                                const rect = block.getBoundingClientRect();
                                const distance = Math.abs(rect.top - 200);
                                if (distance < closestDistance) {
                                    closestDistance = distance;
                                    closestIndex = parseInt(block.getAttribute('data-question-index'));
                                }
                            });
                            
                            if (!isNaN(closestIndex) && this.currentQuestion !== closestIndex) {
                                this.currentQuestion = closestIndex;
                                this.renderQuestionNav();
                            }
                        }, 100);
                    };
                    
                    mainContent.addEventListener('scroll', this.scrollHandler);
                }
            }, 100);
        } else {
            container.innerHTML = this.renderQuestion(this.questions[this.currentQuestion], this.currentQuestion);
            document.getElementById('prevQuestionBtn').style.display = this.currentQuestion > 0 ? 'inline-block' : 'none';
            document.getElementById('nextQuestionBtn').style.display = 
                this.currentQuestion < this.questions.length - 1 ? 'inline-block' : 'none';
        }
    }

    renderQuestion(q, index) {
        if (!q || !q.type) {
            console.error('Invalid question at index', index, q);
            return '';
        }
        const questionNum = index + 1;
        const isFlagged = this.flagged[index] || false;
        const flaggedStyle = isFlagged ? 'border-left: 3px solid #F59E0B !important;' : '';

        switch (q.type) {
            case 'multiple_choice':
                return `
                    <div class="question-block" data-question-index="${index}" style="${flaggedStyle}">
                        <div class="question-header">
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <span class="question-number">${questionNum}</span>
                                <span class="question-type">Multiple Choice</span>
                            </div>
                            <button onclick="examPage.toggleFlag(${index})" style="background: none; border: none; cursor: pointer; font-size: 16px; color: ${isFlagged ? '#F59E0B' : '#D1D5DB'}; transition: color 0.2s;" title="Flag question">
                                <i class="fas fa-flag"></i>
                            </button>
                        </div>
                        <div class="question-text">${q.question}</div>
                        <div class="choices">
                            ${q.choices.map((choice, i) => `
                                <div class="choice-option ${this.answers[index] === choice.charAt(0) ? 'selected' : ''}" onclick="examPage.selectChoice(${index}, '${choice.charAt(0)}')">
                                    <input type="radio" name="q${index}" value="${choice.charAt(0)}" 
                                        ${this.answers[index] === choice.charAt(0) ? 'checked' : ''}>
                                    <label>${choice}</label>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;

            case 'true_or_false':
                return `
                    <div class="question-block" data-question-index="${index}" style="${flaggedStyle}">
                        <div class="question-header">
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <span class="question-number">${questionNum}</span>
                                <span class="question-type">True or False</span>
                            </div>
                            <button onclick="examPage.toggleFlag(${index})" style="background: none; border: none; cursor: pointer; font-size: 16px; color: ${isFlagged ? '#F59E0B' : '#D1D5DB'}; transition: color 0.2s;" title="Flag question">
                                <i class="fas fa-flag"></i>
                            </button>
                        </div>
                        <div class="question-text">${q.question}</div>
                        <div class="tf-buttons">
                            <button class="tf-btn ${this.answers[index] === 'True' ? 'selected' : ''}" 
                                onclick="examPage.selectTF(${index}, 'True')">
                                <i class="fas fa-check"></i> TRUE
                            </button>
                            <button class="tf-btn ${this.answers[index] === 'False' ? 'selected' : ''}" 
                                onclick="examPage.selectTF(${index}, 'False')">
                                <i class="fas fa-times"></i> FALSE
                            </button>
                        </div>
                    </div>
                `;

            case 'identification':
                return `
                    <div class="question-block" data-question-index="${index}" style="${flaggedStyle}">
                        <div class="question-header">
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <span class="question-number">${questionNum}</span>
                                <span class="question-type">Identification</span>
                            </div>
                            <button onclick="examPage.toggleFlag(${index})" style="background: none; border: none; cursor: pointer; font-size: 16px; color: ${isFlagged ? '#F59E0B' : '#D1D5DB'}; transition: color 0.2s;" title="Flag question">
                                <i class="fas fa-flag"></i>
                            </button>
                        </div>
                        <div class="question-text">${q.question}</div>
                        <input type="text" class="answer-input" placeholder="Type your answer..." 
                            value="${this.answers[index] || ''}" 
                            oninput="examPage.answers[${index}] = this.value; examPage.updateProgress();">
                    </div>
                `;

            case 'short_answer':
                return `
                    <div class="question-block" data-question-index="${index}" style="${flaggedStyle}">
                        <div class="question-header">
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <span class="question-number">${questionNum}</span>
                                <span class="question-type">Short Answer (5 pts)</span>
                            </div>
                            <button onclick="examPage.toggleFlag(${index})" style="background: none; border: none; cursor: pointer; font-size: 16px; color: ${isFlagged ? '#F59E0B' : '#D1D5DB'}; transition: color 0.2s;" title="Flag question">
                                <i class="fas fa-flag"></i>
                            </button>
                        </div>
                        <div class="question-text">${q.question}</div>
                        <textarea class="answer-textarea" rows="4" placeholder="Write 2-3 sentences..." 
                            oninput="examPage.answers[${index}] = this.value; examPage.updateProgress();">${this.answers[index] || ''}</textarea>
                    </div>
                `;
            
            case 'essay':
                return `
                    <div class="question-block" data-question-index="${index}" style="${flaggedStyle}">
                        <div class="question-header">
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <span class="question-number">${questionNum}</span>
                                <span class="question-type">Essay (5 pts)</span>
                            </div>
                            <button onclick="examPage.toggleFlag(${index})" style="background: none; border: none; cursor: pointer; font-size: 16px; color: ${isFlagged ? '#F59E0B' : '#D1D5DB'}; transition: color 0.2s;" title="Flag question">
                                <i class="fas fa-flag"></i>
                            </button>
                        </div>
                        <div class="question-text">${q.question}</div>
                        <textarea class="answer-textarea" rows="6" placeholder="Write 3-5 sentences..." 
                            oninput="examPage.answers[${index}] = this.value; examPage.updateProgress();">${this.answers[index] || ''}</textarea>
                    </div>
                `;
        }
    }

    toggleFlag(index) {
        this.flagged[index] = !this.flagged[index];
        
        // Re-render just this question block
        const questionBlock = document.querySelector(`[data-question-index="${index}"]`);
        if (questionBlock) {
            questionBlock.outerHTML = this.renderQuestion(this.questions[index], index);
        }
        
        this.renderQuestionNav();
    }

    selectChoice(index, value) {
        this.answers[index] = value;
        
        // Re-render just this question block by replacing its outerHTML
        const questionBlock = document.querySelector(`[data-question-index="${index}"]`);
        if (questionBlock) {
            questionBlock.outerHTML = this.renderQuestion(this.questions[index], index);
        }
        
        this.updateProgress();
    }

    selectTF(index, value) {
        this.answers[index] = value;
        
        // Re-render just this question block by replacing its outerHTML
        const questionBlock = document.querySelector(`[data-question-index="${index}"]`);
        if (questionBlock) {
            questionBlock.outerHTML = this.renderQuestion(this.questions[index], index);
        }
        
        this.updateProgress();
    }

    prevQuestion() {
        if (this.currentQuestion > 0) {
            this.currentQuestion--;
            this.renderQuestions();
            this.renderQuestionNav();
        }
    }

    nextQuestion() {
        if (this.currentQuestion < this.questions.length - 1) {
            this.currentQuestion++;
            this.renderQuestions();
            this.renderQuestionNav();
        }
    }

    async submitExam() {
        if (this.timer) clearInterval(this.timer);
        
        // Clean up scroll handler
        const mainContent = document.querySelector('.exam-main-content');
        if (mainContent && this.scrollHandler) {
            mainContent.removeEventListener('scroll', this.scrollHandler);
            this.scrollHandler = null;
        }

        const timeTaken = Math.floor((Date.now() - this.startTime) / 1000);
        const answersArray = this.questions.map((q, i) => ({
            answer: this.answers[i] || ''
        }));

        this.app.showLoading();
        try {
            const results = await this.app.apiCall('/api/exams/submit', {
                method: 'POST',
                body: JSON.stringify({
                    session_id: this.sessionId,
                    reviewer_id: this.reviewerId,
                    answers: answersArray,
                    time_taken: timeTaken
                })
            });

            this.app.hideLoading();
            this.showResults(results);
        } catch (error) {
            this.app.hideLoading();
            console.error('Submit error:', error);
            this.app.showToast('Failed to submit exam', 'error');
        }
    }

    showResults(results) {
        this.lastResults = results;
        
        document.getElementById('examArea').style.display = 'none';
        document.getElementById('resultsArea').style.display = 'block';
        
        this.updateHeaderForResults();

        const percentage = results.percentage;
        const scoreClass = percentage >= 75 ? 'excellent' : percentage >= 50 ? 'good' : 'needs-improvement';
        const gradeLabel = percentage >= 75 ? 'Excellent' : percentage >= 50 ? 'Good' : 'Needs Improvement';
        const trophyColor = percentage >= 75 ? '#2D5F3F' : percentage >= 50 ? '#F59E0B' : '#EF4444';
        
        // Trigger confetti for excellent scores
        if (percentage >= 75) {
            setTimeout(() => this.triggerConfetti(), 500);
        }
        
        const timeTaken = Math.floor((Date.now() - this.startTime) / 1000);
        const minutes = Math.floor(timeTaken / 60);
        const seconds = timeTaken % 60;
        const timeDisplay = `${minutes}m ${seconds}s`;
        
        const correct = results.results ? results.results.filter(item => item.isCorrect).length : 0;
        const incorrect = results.results ? results.results.filter(item => !item.isCorrect).length : 0;

        // LEFT COLUMN - Header with trophy and score circle inline
        document.getElementById('resultsHeader').innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; padding-bottom: 20px; border-bottom: 2px solid #E5E7EB;">
                <div>
                    <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 8px;">
                        <i class="fas fa-trophy" style="font-size: 40px; color: ${trophyColor};"></i>
                        <div>
                            <h2 style="font-size: 18px; font-weight: 700; color: #1A1A2A; margin: 0; font-family: 'Inter', sans-serif;">Exam Complete</h2>
                            <p style="font-size: 13px; color: #6B7280; margin: 4px 0 0 0; font-family: 'Inter', sans-serif;">${this.reviewerTitle}</p>
                        </div>
                    </div>
                </div>
                <div class="score-circle-compact ${scoreClass}" style="width: 100px; height: 100px; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 4px solid; flex-shrink: 0;">
                    <div style="font-size: 26px; font-weight: 700; line-height: 1; margin-bottom: 3px; font-family: 'Inter', sans-serif;">${Math.round(percentage)}%</div>
                    <div style="font-size: 12px; font-weight: 600; color: #6B7280; font-family: 'Inter', sans-serif;">${results.earnedPoints || 0}/${results.totalPoints || 0}</div>
                </div>
            </div>
            
            <!-- 3-Stat Summary Row -->
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px;">
                <div class="quick-stat-card" style="background: #F1F8F4; border: 1px solid #E5E7EB; border-radius: 8px; padding: 16px; text-align: center;">
                    <i class="fas fa-coins" style="font-size: 18px; color: #2D5F3F; margin-bottom: 6px;"></i>
                    <div style="font-size: 20px; font-weight: 700; color: #1A1A2A; font-family: 'Inter', sans-serif;">${results.earnedPoints || 0}</div>
                    <div style="font-size: 11px; color: #6B7280; text-transform: uppercase; font-family: 'Inter', sans-serif; margin-top: 4px;">Points Earned</div>
                </div>
                <div class="quick-stat-card" style="background: #EFF6FF; border: 1px solid #E5E7EB; border-radius: 8px; padding: 16px; text-align: center;">
                    <i class="fas fa-check-circle" style="font-size: 18px; color: #3B82F6; margin-bottom: 6px;"></i>
                    <div style="font-size: 20px; font-weight: 700; color: #1A1A2A; font-family: 'Inter', sans-serif;">${correct}</div>
                    <div style="font-size: 11px; color: #6B7280; text-transform: uppercase; font-family: 'Inter', sans-serif; margin-top: 4px;">Questions Correct</div>
                </div>
                <div class="quick-stat-card" style="background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 8px; padding: 16px; text-align: center;">
                    <i class="fas fa-clock" style="font-size: 18px; color: #6B7280; margin-bottom: 6px;"></i>
                    <div style="font-size: 20px; font-weight: 700; color: #1A1A2A; font-family: 'Inter', sans-serif;">${timeDisplay}</div>
                    <div style="font-size: 11px; color: #6B7280; text-transform: uppercase; font-family: 'Inter', sans-serif; margin-top: 4px;">Time Taken</div>
                </div>
            </div>
        `;

        // LEFT COLUMN - Question Breakdown
        document.getElementById('resultsBreakdown').innerHTML = `
            <h3 style="font-size: 14px; font-weight: 700; color: #1A1A2A; margin: 0 0 8px 0; padding-bottom: 8px; border-bottom: 1px solid #E5E7EB; font-family: 'Inter', sans-serif;">Question Breakdown</h3>
            ${results.results.map((item, i) => {
                const pointsColor = item.pointsEarned === item.points ? '#2D5F3F' : item.pointsEarned > 0 ? '#F59E0B' : '#EF4444';
                return `
                    <div class="result-item" style="background: ${item.isCorrect ? '#F1F8F4' : '#FEF2F2'}; border: 1px solid #E5E7EB; border-left: 3px solid ${item.isCorrect ? '#2D5F3F' : '#EF4444'}; border-radius: 8px; padding: 16px; margin-bottom: 16px; position: relative;">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                            <div style="display: flex; align-items: center; gap: 12px;">
                                <span style="width: 28px; height: 28px; background: linear-gradient(135deg, #2D5F3F, #7CB342); color: white; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 14px; font-family: 'Inter', sans-serif;">${i + 1}</span>
                                <span style="font-size: 20px; color: ${item.isCorrect ? '#2D5F3F' : '#EF4444'};"><i class="fas fa-${item.isCorrect ? 'check' : 'times'}"></i></span>
                            </div>
                            <span style="background: ${pointsColor}; color: white; font-size: 11px; font-weight: 600; padding: 4px 10px; border-radius: 50px; font-family: 'Inter', sans-serif;">${item.pointsEarned || 0}/${item.points || 1} pts</span>
                        </div>
                        <div style="font-size: 15px; font-weight: 500; color: #1A1A2A; margin-bottom: 12px; font-family: 'Inter', sans-serif;">${item.question}</div>
                        <div style="display: flex; flex-direction: column; gap: 8px;">
                            <div style="background: white; border-radius: 6px; padding: 8px 12px; font-size: 14px; font-family: 'Inter', sans-serif;">
                                <strong style="font-size: 11px; font-weight: 600; color: #6B7280; text-transform: uppercase; display: block; margin-bottom: 4px;">Your Answer</strong>
                                <div>${item.userAnswer || '(No answer)'}</div>
                            </div>
                            ${!item.isCorrect ? `
                                <div style="background: white; border: 1px solid #2D5F3F; border-radius: 6px; padding: 8px 12px; font-size: 14px; font-family: 'Inter', sans-serif;">
                                    <strong style="font-size: 11px; font-weight: 600; color: #2D5F3F; text-transform: uppercase; display: block; margin-bottom: 4px;">Correct Answer</strong>
                                    <div>${item.correctAnswer}</div>
                                </div>
                            ` : ''}
                            ${item.feedback ? `
                                <div style="background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 6px; padding: 12px; font-size: 12px; color: #6B7280; font-style: italic; font-family: 'Inter', sans-serif;">
                                    <strong>Feedback:</strong> ${item.feedback}
                                </div>
                            ` : ''}
                        </div>
                    </div>
                `;
            }).join('')}
        `;

        // RIGHT COLUMN - Score Summary Card
        document.getElementById('resultsSummaryCard').innerHTML = `
            <div style="background: #F1F8F4; border-radius: 8px; padding: 20px; margin-bottom: 16px;">
                <div style="text-align: center; margin-bottom: 16px;">
                    <div style="font-size: 38px; font-weight: 700; color: ${trophyColor}; font-family: 'Inter', sans-serif;">${Math.round(percentage)}%</div>
                    <div style="font-size: 14px; font-weight: 600; color: #6B7280; font-family: 'Inter', sans-serif; margin-top: 4px;">${gradeLabel}</div>
                </div>
                <div style="height: 8px; background: #E5E7EB; border-radius: 4px; overflow: hidden; margin-bottom: 8px;">
                    <div style="height: 100%; background: linear-gradient(90deg, ${percentage >= 75 ? '#2D5F3F' : percentage >= 50 ? '#F59E0B' : '#EF4444'}, ${percentage >= 75 ? '#7CB342' : percentage >= 50 ? '#FCD34D' : '#FCA5A5'}); width: ${percentage}%; transition: width 0.5s;"></div>
                </div>
                <div style="display: flex; justify-content: space-between; font-size: 11px; color: #6B7280; font-family: 'Inter', sans-serif;">
                    <span>${correct} Correct</span>
                    <span>${incorrect} Incorrect</span>
                </div>
            </div>
        `;

        // RIGHT COLUMN - Performance Card
        document.getElementById('resultsPerformanceCard').innerHTML = `
            <div class="activity-stats" style="background: white; border: 1px solid #E5E7EB; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
                <div style="font-size: 11px; font-weight: 600; color: #1A1A2A; margin-bottom: 10px; font-family: 'Inter', sans-serif;">Performance</div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <span style="font-size: 10px; color: #6B7280; font-family: 'Inter', sans-serif; text-transform: uppercase;">Questions Correct</span>
                    <span style="font-size: 13px; font-weight: 700; color: #1A1A2A; font-family: 'Inter', sans-serif;">${correct}/${results.total || 0}</span>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <span style="font-size: 10px; color: #6B7280; font-family: 'Inter', sans-serif; text-transform: uppercase;">Points Earned</span>
                    <span style="font-size: 13px; font-weight: 700; color: #1A1A2A; font-family: 'Inter', sans-serif;">${results.earnedPoints || 0}/${results.totalPoints || 0}</span>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <span style="font-size: 10px; color: #6B7280; font-family: 'Inter', sans-serif; text-transform: uppercase;">Time Taken</span>
                    <span style="font-size: 13px; font-weight: 700; color: #1A1A2A; font-family: 'Inter', sans-serif;">${timeDisplay}</span>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 10px; color: #6B7280; font-family: 'Inter', sans-serif; text-transform: uppercase;">Score Percentage</span>
                    <span style="font-size: 13px; font-weight: 700; color: ${trophyColor}; font-family: 'Inter', sans-serif;">${Math.round(percentage)}%</span>
                </div>
            </div>
        `;

        // RIGHT COLUMN - Actions Card
        document.getElementById('resultsActionsCard').innerHTML = `
            <div style="background: white; border: 1px solid #E5E7EB; border-radius: 8px; padding: 16px;">
                <button style="width: 100%; background: linear-gradient(135deg, #2D5F3F, #7CB342); color: white; border: none; border-radius: 50px; padding: 10px; font-size: 13px; font-weight: 600; cursor: pointer; font-family: 'Inter', sans-serif; display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 10px; transition: all 0.2s;" onclick="examPage.retakeExam()" onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 12px rgba(45, 95, 63, 0.3)';" onmouseout="this.style.transform=''; this.style.boxShadow='';">
                    <i class="fas fa-redo"></i> Retake Exam
                </button>
                <button style="width: 100%; background: white; border: 1px solid #E5E7EB; color: #374151; border-radius: 50px; padding: 10px; font-size: 13px; font-weight: 600; cursor: pointer; font-family: 'Inter', sans-serif; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s;" onclick="app.loadPage('library')" onmouseover="this.style.borderColor='#2D5F3F'; this.style.transform='translateY(-1px)';" onmouseout="this.style.borderColor='#E5E7EB'; this.style.transform='';">  
                    <i class="fas fa-book"></i> Back to Library
                </button>
            </div>
        `;
    }

    retakeExam() {
        document.getElementById('resultsArea').style.display = 'none';
        document.getElementById('examConfig').style.display = 'grid';
        
        // Reset header
        const subtitle = document.getElementById('examSubtitle');
        const actions = document.getElementById('examHeaderActions');
        
        if (subtitle) {
            const reviewerCount = document.querySelectorAll('#reviewerSelect option').length - 1;
            subtitle.innerHTML = `<span style="color: #D1D5DB;">•</span> ${reviewerCount} reviewers available`;
        }
        
        if (actions) {
            actions.innerHTML = `
                <button style="background: #F1F8F4; border: 1px solid #E5E7EB; border-radius: 50px; padding: 6px 14px; font-size: 13px; font-weight: 500; color: #374151; font-family: 'Inter'; cursor: pointer;" onclick="app.loadPage('library')">
                    <i class="fas fa-book"></i> Browse Reviewers
                </button>
                <button style="background: #F1F8F4; border: 1px solid #E5E7EB; border-radius: 50px; padding: 6px 14px; font-size: 13px; font-weight: 500; color: #374151; font-family: 'Inter'; cursor: pointer;" onclick="app.loadPage('progress')">
                    <i class="fas fa-chart-line"></i> View Progress
                </button>
            `;
        }
    }

    async afterRender() {
        setTimeout(() => {
            CustomSelectHelper.replaceAllSelects(document.getElementById('page-content'));
        }, 100);
        
        this.renderActivityPanel();
        this.renderQuickRetakePanel();
        
        // Handle note-to-exam direct session
        const noteExamRaw = localStorage.getItem('noteExamSession');
        if (noteExamRaw) {
            localStorage.removeItem('noteExamSession');
            try {
                const data = JSON.parse(noteExamRaw);
                this.questions = data.questions;
                this.sessionId = data.sessionId;
                this.reviewerId = data.reviewerId;
                this.reviewerTitle = data.reviewerTitle;
                this.answers = {};
                this.flagged = {};
                this.currentQuestion = 0;
                this.startTime = Date.now();

                document.getElementById('examConfig').style.display = 'none';
                document.getElementById('examArea').style.display = 'block';
                document.getElementById('examTitle').textContent = this.reviewerTitle;
                document.getElementById('totalQuestions').textContent = this.questions.length;
                document.getElementById('examMode').textContent = 'All at Once';
                this.updateHeaderForExam();
                document.getElementById('examTimer').textContent = 'Untimed';
                this.renderQuestionNav();
                this.renderQuestions();
                this.updateProgress();
                return;
            } catch (e) {
                console.error('Failed to restore note exam session:', e);
            }
        }
        
        const selectedId = document.getElementById('reviewerSelect')?.value;
        if (selectedId) {
            this.loadReviewerPreview();
        }
    }
    
    async loadReviewerPreview() {
        const reviewerId = document.getElementById('reviewerSelect').value;
        const previewDiv = document.getElementById('reviewerPreview');
        
        if (!reviewerId) {
            previewDiv.style.display = 'none';
            document.getElementById('estimatedTime').textContent = '';
            return;
        }
        
        try {
            const reviewer = await this.app.apiCall(`/api/reviewers/${reviewerId}`);
            const content = typeof reviewer.content === 'string' ? JSON.parse(reviewer.content) : reviewer.content;
            
            // Count question types
            const typeCounts = {
                multiple_choice: 0,
                true_or_false: 0,
                identification: 0,
                short_answer: 0,
                essay: 0
            };
            
            if (content.questions) {
                content.questions.forEach(q => {
                    if (typeCounts[q.type] !== undefined) {
                        typeCounts[q.type]++;
                    }
                });
            }
            
            const totalQuestions = content.questions?.length || 0;
            const estimatedMinutes = Math.ceil(totalQuestions * 1.5);
            
            // Update estimated time
            document.getElementById('estimatedTime').textContent = `Estimated: ~${estimatedMinutes} min`;
            
            // Difficulty colors
            const difficultyColors = {
                'Easy': { bg: '#f1f8e9', color: '#2D5F3F', border: '#7CB342' },
                'Medium': { bg: '#fff8e1', color: '#f57f17', border: '#fbc02d' },
                'Hard': { bg: '#ffebee', color: '#c62828', border: '#ef5350' }
            };
            const diffColor = difficultyColors[reviewer.difficulty] || difficultyColors['Medium'];
            
            previewDiv.innerHTML = `
                <div style="background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 8px; padding: 12px;">
                    <div style="font-size: 14px; font-weight: 600; color: #1A1A2A; margin-bottom: 6px; font-family: 'Inter', sans-serif;">${reviewer.title}</div>
                    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                        <span style="display: flex; align-items: center; gap: 4px; font-size: 12px; color: #6B7280; font-family: 'Inter', sans-serif;">
                            <span style="width: 6px; height: 6px; border-radius: 50%; background: #7CB342;"></span>
                            ${reviewer.subject}
                        </span>
                        <span style="font-size: 12px; color: #9CA3AF;">•</span>
                        <span style="font-size: 12px; color: #6B7280; font-family: 'Inter', sans-serif;">Grade ${reviewer.grade_level}</span>
                        <span style="font-size: 12px; color: #9CA3AF;">•</span>
                        <span style="background: ${diffColor.bg}; color: ${diffColor.color}; border: 1px solid ${diffColor.border}; border-radius: 50px; padding: 2px 8px; font-size: 11px; font-weight: 600; font-family: 'Inter', sans-serif;">${reviewer.difficulty}</span>
                    </div>
                    <div style="font-size: 12px; color: #6B7280; margin-bottom: 10px; font-family: 'Inter', sans-serif;">
                        ${content.key_concepts?.length || 0} key concepts
                    </div>
                    
                    <!-- Question Type Breakdown -->
                    <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                        ${typeCounts.multiple_choice > 0 ? `<span style="background: #F1F8F4; border: 1px solid #E5E7EB; border-radius: 50px; padding: 4px 10px; font-size: 11px; font-weight: 600; color: #6B7280; font-family: 'Inter', sans-serif;">${typeCounts.multiple_choice} MCQ</span>` : ''}
                        ${typeCounts.true_or_false > 0 ? `<span style="background: #F1F8F4; border: 1px solid #E5E7EB; border-radius: 50px; padding: 4px 10px; font-size: 11px; font-weight: 600; color: #6B7280; font-family: 'Inter', sans-serif;">${typeCounts.true_or_false} T/F</span>` : ''}
                        ${typeCounts.identification > 0 ? `<span style="background: #F1F8F4; border: 1px solid #E5E7EB; border-radius: 50px; padding: 4px 10px; font-size: 11px; font-weight: 600; color: #6B7280; font-family: 'Inter', sans-serif;">${typeCounts.identification} ID</span>` : ''}
                        ${typeCounts.short_answer > 0 ? `<span style="background: #F1F8F4; border: 1px solid #E5E7EB; border-radius: 50px; padding: 4px 10px; font-size: 11px; font-weight: 600; color: #6B7280; font-family: 'Inter', sans-serif;">${typeCounts.short_answer} Short</span>` : ''}
                        ${typeCounts.essay > 0 ? `<span style="background: #F1F8F4; border: 1px solid #E5E7EB; border-radius: 50px; padding: 4px 10px; font-size: 11px; font-weight: 600; color: #6B7280; font-family: 'Inter', sans-serif;">${typeCounts.essay} Essay</span>` : ''}
                    </div>
                </div>
            `;
            previewDiv.style.display = 'block';
        } catch (error) {
            console.error('Failed to load reviewer preview:', error);
            previewDiv.style.display = 'none';
        }
    }

    renderActivityPanel() {
        const container = document.getElementById('examActivityList');
        if (!container) return;
        
        if (!this.examHistory || this.examHistory.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 40px 20px;">
                    <svg width="56" height="56" viewBox="0 0 24 24" fill="none" style="margin: 0 auto 16px; opacity: 0.3;">
                        <circle cx="12" cy="12" r="10" stroke="#6B7280" stroke-width="2"/>
                        <path d="M12 6v6l4 2" stroke="#6B7280" stroke-width="2" stroke-linecap="round"/>
                    </svg>
                    <p style="font-size: 12px; color: #9CA3AF; margin: 0; line-height: 1.5; font-family: 'Inter', sans-serif;">No exams taken yet. Start your first one!</p>
                </div>
            `;
        } else {
            const activityHTML = this.examHistory.slice(0, 4).map((exam, index) => {
                const percentage = exam.percentage || 0;
                let badgeColor = '#EF4444';
                let badgeText = 'Poor';
                if (percentage >= 75) {
                    badgeColor = '#2D5F3F';
                    badgeText = 'Excellent';
                } else if (percentage >= 50) {
                    badgeColor = '#F59E0B';
                    badgeText = 'Good';
                }
                
                const date = new Date(exam.created_at);
                const timeAgo = this.formatTimeAgo(date);
                
                return `
                    <div class="activity-item" style="padding: 12px 0; border-bottom: 1px solid #F3F4F6; position: relative; padding-left: 20px;">
                        <div style="position: absolute; left: 3px; top: 16px; width: 8px; height: 8px; border-radius: 50%; background: #7CB342;"></div>
                        ${index < this.examHistory.length - 1 ? '<div style="position: absolute; left: 6.5px; top: 24px; width: 1px; height: calc(100% - 12px); background: #E5E7EB;"></div>' : ''}
                        <div style="font-size: 13px; font-weight: 600; color: #1A1A2A; margin: 0 0 4px 0; cursor: pointer; font-family: 'Inter', sans-serif; display: flex; align-items: center; gap: 8px;" onclick="examPage.preSelectReviewer(${exam.reviewer_id || 0}, '${(exam.reviewer_title || '').replace(/'/g, "\\'")}')"> 
                            ${exam.reviewer_title || 'Untitled'}
                            <span style="background: ${badgeColor}; color: white; font-size: 10px; font-weight: 600; padding: 2px 8px; border-radius: 50px;">${Math.round(percentage)}%</span>
                        </div>
                        <div style="font-size: 12px; color: #6B7280; margin: 0 0 4px 0; font-family: 'Inter', sans-serif;">${exam.score || 0}/${exam.total || 0} correct</div>
                        <div style="font-size: 11px; color: #9CA3AF; font-family: 'Inter', sans-serif;">${timeAgo}</div>
                    </div>
                `;
            }).join('');
            
            container.innerHTML = activityHTML;
        }
        
        // Add stats summary
        const stats = this.examStats || { total_exams: 0, average_score: 0, highest_score: 0 };
        const avgColor = stats.average_score >= 75 ? '#2D5F3F' : stats.average_score >= 50 ? '#F59E0B' : '#EF4444';
        const highColor = stats.highest_score >= 75 ? '#2D5F3F' : stats.highest_score >= 50 ? '#F59E0B' : '#EF4444';
        
        container.innerHTML += `
            <div class="activity-stats" style="background: #F1F8F4; border-radius: 8px; padding: 16px; margin-top: 16px;">
                <div class="stat-row" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                    <span style="font-size: 11px; color: #6B7280; font-family: 'Inter', sans-serif; text-transform: uppercase;">Total Exams</span>
                    <span style="font-size: 16px; font-weight: 700; color: #1A1A2A; font-family: 'Inter', sans-serif;">${stats.total_exams}</span>
                </div>
                <div class="stat-row" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                    <span style="font-size: 11px; color: #6B7280; font-family: 'Inter', sans-serif; text-transform: uppercase;">Average Score</span>
                    <span style="font-size: 16px; font-weight: 700; color: ${avgColor}; font-family: 'Inter', sans-serif;">${Math.round(stats.average_score)}%</span>
                </div>
                <div class="stat-row" style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 11px; color: #6B7280; font-family: 'Inter', sans-serif; text-transform: uppercase;">Highest Score</span>
                    <span style="font-size: 16px; font-weight: 700; color: ${highColor}; font-family: 'Inter', sans-serif;">${Math.round(stats.highest_score)}%</span>
                </div>
            </div>
        `;
        
        container.innerHTML += this.renderStreakTracker();
        container.innerHTML += this.renderSubjectPerformance();
    }
    
    renderQuickRetakePanel() {
        const container = document.getElementById('examQuickRetake');
        if (!container) return;

        const seenReviewers = new Set();
        const retakeItems = [];
        for (const exam of (this.examHistory || [])) {
            if (!seenReviewers.has(exam.reviewer_id) && exam.reviewer_id) {
                seenReviewers.add(exam.reviewer_id);
                retakeItems.push(exam);
                if (retakeItems.length >= 6) break;
            }
        }

        if (retakeItems.length === 0) {
            container.innerHTML = '';
            return;
        }

        container.innerHTML = `
            <div style="border-top: 1px solid #E5E7EB; padding-top: 16px;">
                <div style="font-size: 12px; font-weight: 600; color: #6B7280; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px; font-family: 'Inter', sans-serif;">Quick Retake</div>
                ${retakeItems.map(exam => {
                    const pct = Math.round(exam.percentage || 0);
                    const badgeColor = pct >= 75 ? '#2D5F3F' : pct >= 50 ? '#F59E0B' : '#EF4444';
                    const subject = exam.subject || exam.reviewer_subject || 'General';
                    return `
                        <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #F3F4F6;">
                            <div style="flex: 1; min-width: 0; margin-right: 8px;">
                                <div style="font-size: 13px; font-weight: 600; color: #1A1A2A; font-family: 'Inter', sans-serif; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${exam.reviewer_title || 'Untitled'}</div>
                                <div style="display: flex; align-items: center; gap: 6px; margin-top: 2px;">
                                    <span style="width: 6px; height: 6px; border-radius: 50%; background: #7CB342; flex-shrink: 0;"></span>
                                    <span style="font-size: 11px; color: #6B7280; font-family: 'Inter', sans-serif; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${subject}</span>
                                    <span style="background: ${badgeColor}; color: white; font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 50px; flex-shrink: 0;">${pct}%</span>
                                </div>
                            </div>
                            <button style="background: #F1F8F4; border: 1px solid #E5E7EB; border-radius: 50px; padding: 4px 12px; font-size: 12px; font-weight: 600; color: #2D5F3F; font-family: 'Inter', sans-serif; cursor: pointer; white-space: nowrap; flex-shrink: 0; transition: all 0.2s;"
                                onclick="examPage.preSelectReviewer(${exam.reviewer_id}, '${(exam.reviewer_title || '').replace(/'/g, "\\'")}')"
                                onmouseover="this.style.background='linear-gradient(135deg,#2D5F3F,#7CB342)'; this.style.color='white'; this.style.borderColor='transparent';"
                                onmouseout="this.style.background='#F1F8F4'; this.style.color='#2D5F3F'; this.style.borderColor='#E5E7EB';">
                                ↺ Retake
                            </button>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }
    
    renderStreakTracker() {
        if (!this.examHistory || this.examHistory.length === 0) {
            return `
                <div style="background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 8px; padding: 12px; margin-top: 16px; text-align: center;">
                    <p style="font-size: 12px; color: #9CA3AF; margin: 0; font-family: 'Inter', sans-serif;">Start a streak by taking an exam today!</p>
                </div>
            `;
        }
        
        const dates = this.examHistory.map(e => {
            const d = new Date(e.created_at);
            return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
        }).sort((a, b) => b - a);
        
        const uniqueDates = [...new Set(dates)];
        let streak = 0;
        const today = new Date();
        const todayTime = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
        const oneDayMs = 24 * 60 * 60 * 1000;
        
        for (let i = 0; i < uniqueDates.length; i++) {
            const expectedDate = todayTime - (i * oneDayMs);
            if (uniqueDates[i] === expectedDate) {
                streak++;
            } else {
                break;
            }
        }
        
        if (streak === 0) {
            return `
                <div style="background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 8px; padding: 12px; margin-top: 16px; text-align: center;">
                    <p style="font-size: 12px; color: #9CA3AF; margin: 0; font-family: 'Inter', sans-serif;">Start a streak by taking an exam today!</p>
                </div>
            `;
        }
        
        return `
            <div style="background: #FEF3C7; border-radius: 50px; padding: 8px 16px; margin-top: 16px; display: flex; align-items: center; justify-content: center; gap: 6px;">
                <span style="font-size: 16px;">🔥</span>
                <span style="font-size: 13px; font-weight: 600; color: #92400E; font-family: 'Inter', sans-serif;">${streak} day streak!</span>
            </div>
        `;
    }
    
    renderSubjectPerformance() {
        if (!this.examHistory || this.examHistory.length === 0) {
            return '';
        }
        
        const subjectMap = {};
        this.examHistory.forEach(exam => {
            const subject = exam.reviewer_subject || 'Other';
            if (!subjectMap[subject]) {
                subjectMap[subject] = { total: 0, count: 0 };
            }
            subjectMap[subject].total += parseFloat(exam.percentage) || 0;
            subjectMap[subject].count++;
        });
        
        const subjects = Object.keys(subjectMap).map(subject => ({
            name: subject,
            average: Math.round(subjectMap[subject].total / subjectMap[subject].count)
        })).sort((a, b) => b.average - a.average).slice(0, 4);
        
        if (subjects.length === 0) return '';
        
        const subjectColors = ['#2D5F3F', '#7CB342', '#3B82F6', '#F59E0B', '#8B5CF6'];
        
        return `
            <div style="background: white; border: 1px solid #E5E7EB; border-radius: 8px; padding: 16px; margin-top: 16px;">
                <div style="font-size: 12px; font-weight: 600; color: #6B7280; text-transform: uppercase; margin-bottom: 12px; font-family: 'Inter', sans-serif;">Performance by Subject</div>
                ${subjects.map((subject, index) => {
                    const color = subjectColors[index % subjectColors.length];
                    return `
                        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 10px;">
                            <span style="width: 6px; height: 6px; border-radius: 50%; background: ${color}; flex-shrink: 0;"></span>
                            <span style="font-size: 12px; color: #374151; font-family: 'Inter', sans-serif; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${subject.name}</span>
                            <div style="width: 80px; height: 4px; background: #E5E7EB; border-radius: 2px; overflow: hidden; flex-shrink: 0;">
                                <div style="height: 100%; background: ${color}; width: ${subject.average}%; transition: width 0.3s;"></div>
                            </div>
                            <span style="font-size: 12px; font-weight: 600; color: #1A1A2A; font-family: 'Inter', sans-serif; width: 35px; text-align: right; flex-shrink: 0;">${subject.average}%</span>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }
    
    formatTimeAgo(date) {
        const now = new Date();
        const seconds = Math.floor((now - date) / 1000);
        
        if (seconds < 60) return 'just now';
        if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
        if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
        if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
    
    preSelectReviewer(reviewerId, title) {
        if (!reviewerId) return;
        
        const select = document.getElementById('reviewerSelect');
        if (select) {
            select.value = reviewerId;
            localStorage.setItem('selectedReviewerId', reviewerId);
            
            // Trigger custom select update if using CustomSelectHelper
            if (typeof CustomSelectHelper !== 'undefined') {
                const customSelect = select.closest('.custom-select-wrapper');
                if (customSelect) {
                    const displayText = customSelect.querySelector('.custom-select-display');
                    if (displayText) {
                        displayText.textContent = title;
                    }
                }
            }
            
            this.app.showToast(`Selected: ${title}`, 'success');
        }
    }
    
    triggerConfetti() {
        const colors = ['#2D5F3F', '#7CB342', '#F59E0B', '#3B82F6', '#EF4444', '#8B5CF6'];
        const confettiCount = 15;
        
        for (let i = 0; i < confettiCount; i++) {
            setTimeout(() => {
                const confetti = document.createElement('div');
                confetti.style.position = 'fixed';
                confetti.style.left = Math.random() * 100 + '%';
                confetti.style.top = '-20px';
                confetti.style.width = '10px';
                confetti.style.height = '10px';
                confetti.style.background = colors[Math.floor(Math.random() * colors.length)];
                confetti.style.borderRadius = Math.random() > 0.5 ? '50%' : '0';
                confetti.style.zIndex = '9999';
                confetti.style.pointerEvents = 'none';
                
                const rotation = Math.random() * 360;
                const duration = 2 + Math.random();
                
                confetti.style.animation = `confettiFall ${duration}s ease-out forwards`;
                confetti.style.transform = `rotate(${rotation}deg)`;
                
                document.body.appendChild(confetti);
                
                setTimeout(() => confetti.remove(), duration * 1000);
            }, i * 100);
        }
        
        // Add keyframes if not already added
        if (!document.getElementById('confettiKeyframes')) {
            const style = document.createElement('style');
            style.id = 'confettiKeyframes';
            style.textContent = `
                @keyframes confettiFall {
                    0% {
                        transform: translateY(0) rotate(0deg);
                        opacity: 1;
                    }
                    100% {
                        transform: translateY(100vh) rotate(720deg);
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }
    }
}
