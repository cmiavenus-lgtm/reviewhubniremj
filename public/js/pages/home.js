class HomePage {
    constructor(app) {
        this.app = app;
        this.studyTips = [
            "Take regular breaks every 25 minutes to stay focused.",
            "Review your notes within 24 hours for better retention.",
            "Teach someone else to solidify your understanding.",
            "Use active recall instead of passive reading.",
            "Create mind maps to visualize connections.",
            "Study in a quiet, well-lit environment.",
            "Break large topics into smaller, manageable chunks.",
            "Practice with flashcards for better memorization.",
            "Get enough sleep before exams for optimal performance.",
            "Stay hydrated and eat brain-healthy foods while studying."
        ];
    }

    async render() {
        const user = JSON.parse(localStorage.getItem('user'));
        const stats = await this.fetchStats();
        const recentReviewers = await this.fetchRecentReviewers();
        const examScores = await this.fetchRecentExamScores();
        const dailyTip = this.studyTips[new Date().getDate() % this.studyTips.length];
        const lastStudied = this.getLastStudied();

        return `
            <div class="home-page">
                <div class="home-welcome">
                    <h1>Welcome back, ${user.first_name}! 👋</h1>
                    <p>Ready to continue your learning journey?</p>
                </div>

                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-icon" style="background: #e8f5e9;">
                            <i class="fas fa-book" style="color: #2D5F3F;"></i>
                        </div>
                        <div class="stat-content">
                            <div class="stat-value">${stats.totalReviewers}</div>
                            <div class="stat-label">Total Reviewers</div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon" style="background: #f1f8e9;">
                            <i class="fas fa-layer-group" style="color: #7CB342;"></i>
                        </div>
                        <div class="stat-content">
                            <div class="stat-value">${stats.flashcardsToday}</div>
                            <div class="stat-label">Flashcards Today</div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon" style="background: #e8f5e9;">
                            <i class="fas fa-chart-line" style="color: #2D5F3F;"></i>
                        </div>
                        <div class="stat-content">
                            <div class="stat-value">${stats.avgScore}%</div>
                            <div class="stat-label">Exam Average</div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon" style="background: #fff8e1;">
                            <i class="fas fa-fire" style="color: #f57f17;"></i>
                        </div>
                        <div class="stat-content">
                            <div class="stat-value">${stats.studyStreak}</div>
                            <div class="stat-label">Day Streak</div>
                        </div>
                    </div>
                </div>

                ${lastStudied ? `
                <div class="continue-studying-banner" onclick="app.loadPage('library')">
                    <div class="continue-studying-icon"><i class="fas fa-play-circle"></i></div>
                    <div class="continue-studying-info">
                        <div class="continue-studying-label">Continue Studying</div>
                        <div class="continue-studying-title">${lastStudied.title}</div>
                        <div class="continue-studying-meta">${lastStudied.subject} · Last opened ${this.formatDate(lastStudied.viewedAt)}</div>
                    </div>
                    <div class="continue-studying-actions">
                        <button class="btn btn-primary" style="font-size:11px; padding:6px 12px;" onclick="event.stopPropagation(); app.loadPage('flashcards')">
                            <i class="fas fa-layer-group"></i> Flashcards
                        </button>
                        <button class="btn btn-secondary" style="font-size:11px; padding:6px 12px;" onclick="event.stopPropagation(); app.loadPage('exam')">
                            <i class="fas fa-file-alt"></i> Take Exam
                        </button>
                    </div>
                </div>
                ` : ''}

                <div class="tip-banner">
                    <i class="fas fa-lightbulb"></i>
                    <span><strong>Study Tip:</strong> ${dailyTip}</span>
                </div>

                <div class="home-grid">
                    <div class="home-section">
                        <div class="section-header">
                            <h2>Recent Reviewers</h2>
                            <a href="#" onclick="app.loadPage('library'); return false;">View All</a>
                        </div>
                        <div class="recent-reviewers">
                            ${recentReviewers.length > 0 ? recentReviewers.map(r => `
                                <div class="reviewer-card-mini" onclick="app.trackRecentlyViewed(${JSON.stringify(r)}); app.loadPage('library')">
                                    <div class="reviewer-card-header">
                                        <h3>${r.title}</h3>
                                        <span class="badge badge-${r.difficulty.toLowerCase()}">${r.difficulty}</span>
                                    </div>
                                    <div class="reviewer-card-meta">
                                        <span class="subject-badge">${r.subject}</span>
                                        <span class="date-text">${this.formatDate(r.created_at)}</span>
                                    </div>
                                </div>
                            `).join('') : '<p style="font-size:13px; color:#9CA3AF;">No reviewers yet. Create your first one!</p>'}
                        </div>
                    </div>

                    <div class="home-section">
                        <div class="section-header">
                            <h2>Recent Exam Scores</h2>
                        </div>
                        <div class="chart-container">
                            <canvas id="examScoresChart"></canvas>
                        </div>
                    </div>
                </div>

                <div class="quick-actions">
                    <button class="btn btn-primary" onclick="app.loadPage('library')">
                        <i class="fas fa-plus"></i> Generate New Reviewer
                    </button>
                </div>
            </div>
        `;
    }

    getLastStudied() {
        const recentlyViewed = JSON.parse(localStorage.getItem('recentlyViewed') || '[]');
        return recentlyViewed.length > 0 ? recentlyViewed[0] : null;
    }

    async fetchStats() {
        try {
            const [reviewers, exams, streaks] = await Promise.all([
                this.app.apiCall('/api/reviewers'),
                this.app.apiCall('/api/exams/stats'),
                this.app.apiCall('/api/exams/history')
            ]);

            const today = new Date().toISOString().split('T')[0];
            const studyStreak = this.calculateStreak(streaks);

            return {
                totalReviewers: reviewers.length,
                flashcardsToday: 0,
                avgScore: exams.average_score || 0,
                studyStreak: studyStreak
            };
        } catch (error) {
            console.error('Error fetching stats:', error);
            return { totalReviewers: 0, flashcardsToday: 0, avgScore: 0, studyStreak: 0 };
        }
    }

    async fetchRecentReviewers() {
        try {
            const reviewers = await this.app.apiCall('/api/reviewers');
            return reviewers.slice(0, 3);
        } catch (error) {
            console.error('Error fetching recent reviewers:', error);
            return [];
        }
    }

    async fetchRecentExamScores() {
        try {
            const history = await this.app.apiCall('/api/exams/history');
            return history.slice(0, 5);
        } catch (error) {
            console.error('Error fetching exam scores:', error);
            return [];
        }
    }

    calculateStreak(exams) {
        if (!exams || exams.length === 0) return 0;
        
        const dates = exams.map(e => new Date(e.created_at).toISOString().split('T')[0]);
        const uniqueDates = [...new Set(dates)].sort().reverse();
        
        let streak = 0;
        const today = new Date().toISOString().split('T')[0];
        let checkDate = new Date(today);
        
        for (let date of uniqueDates) {
            const dateStr = checkDate.toISOString().split('T')[0];
            if (date === dateStr) {
                streak++;
                checkDate.setDate(checkDate.getDate() - 1);
            } else {
                break;
            }
        }
        
        return streak;
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffTime = Math.abs(now - date);
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays} days ago`;
        return date.toLocaleDateString();
    }

    async afterRender() {
        const examScores = await this.fetchRecentExamScores();
        this.drawExamChart(examScores);
    }

    drawExamChart(scores) {
        const canvas = document.getElementById('examScoresChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const width = canvas.width = canvas.offsetWidth;
        const height = canvas.height = 140;

        ctx.clearRect(0, 0, width, height);

        if (scores.length === 0) {
            ctx.fillStyle = '#6B7280';
            ctx.font = '14px Inter';
            ctx.textAlign = 'center';
            ctx.fillText('No exam data yet', width / 2, height / 2);
            return;
        }

        const data = scores.slice(0, 5).reverse();
        const barWidth = (width - 60) / data.length;
        const maxScore = 100;
        const chartHeight = height - 40;

        data.forEach((exam, i) => {
            const barHeight = (exam.percentage / maxScore) * chartHeight;
            const x = 30 + i * barWidth + (barWidth * 0.1);
            const y = height - 20 - barHeight;
            const barActualWidth = barWidth * 0.8;

            const gradient = ctx.createLinearGradient(0, y, 0, height - 20);
            gradient.addColorStop(0, '#2D5F3F');
            gradient.addColorStop(1, '#7CB342');
            
            ctx.fillStyle = gradient;
            ctx.fillRect(x, y, barActualWidth, barHeight);

            ctx.fillStyle = '#1A1A2A';
            ctx.font = 'bold 12px Inter';
            ctx.textAlign = 'center';
            ctx.fillText(`${exam.percentage}%`, x + barActualWidth / 2, y - 5);

            ctx.fillStyle = '#6B7280';
            ctx.font = '10px Inter';
            const date = new Date(exam.created_at);
            ctx.fillText(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), 
                x + barActualWidth / 2, height - 5);
        });
    }
}
