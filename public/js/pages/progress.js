class ProgressPage {
    constructor(app) {
        this.app = app;
        this.selectedYear = new Date().getFullYear();
    }

    async render() {
        const stats = await this.fetchStats();
        const history = await this.fetchHistory();
        const user = this.app.user;

        // Get user initials
        const initials = `${user.first_name?.charAt(0) || ''}${user.last_name?.charAt(0) || ''}`;

        return `
            <div class="gh-profile">
                <!-- Profile Banner -->
                <div class="gh-profile-banner">
                    <div class="gh-profile-left">
                        <div class="gh-avatar">${initials}</div>
                        <div class="gh-profile-info">
                            <h1>${user.first_name} ${user.last_name}</h1>
                            <div class="gh-email">
                                <i class="fas fa-envelope"></i>
                                ${user.email}
                            </div>
                            <div class="gh-profile-meta">
                                ${user.grade_level ? `<span><i class="fas fa-graduation-cap"></i> Grade ${user.grade_level}</span>` : ''}
                                ${user.school ? `<span><i class="fas fa-school"></i> ${user.school}</span>` : ''}
                            </div>
                        </div>
                    </div>
                    <div class="gh-profile-stats">
                        <div class="gh-stat-item">
                            <span class="gh-stat-value">${stats.total_exams}</span>
                            <span class="gh-stat-label">Exams</span>
                        </div>
                        <div class="gh-stat-item">
                            <span class="gh-stat-value">${stats.average_score}%</span>
                            <span class="gh-stat-label">Avg Score</span>
                        </div>
                        <div class="gh-stat-item">
                            <span class="gh-stat-value">${stats.highest_score}%</span>
                            <span class="gh-stat-label">Best</span>
                        </div>
                        <div class="gh-stat-item">
                            <span class="gh-stat-value">${stats.total_reviewers}</span>
                            <span class="gh-stat-label">Reviewers</span>
                        </div>
                    </div>
                </div>

                <!-- Two Column Layout -->
                <div class="gh-two-column">
                    <!-- Left Sidebar -->
                    <div class="gh-sidebar">
                        <div class="gh-sidebar-card">
                            <h3>Profile</h3>
                            <div class="gh-sidebar-item">
                                <i class="fas fa-calendar gh-sidebar-icon"></i>
                                <span class="gh-sidebar-label">Joined</span>
                                <span class="gh-sidebar-value">${this.formatJoinDate(user.created_at)}</span>
                            </div>
                            <div class="gh-sidebar-item">
                                <i class="fas fa-fire gh-sidebar-icon"></i>
                                <span class="gh-sidebar-label">Streak</span>
                                <span class="gh-sidebar-value">${stats.streak || 0} day${stats.streak === 1 ? '' : 's'}</span>
                            </div>
                            <div class="gh-sidebar-item">
                                <i class="fas fa-star gh-sidebar-icon"></i>
                                <span class="gh-sidebar-label">Top Subject</span>
                                <span class="gh-sidebar-value">${stats.top_subject || 'N/A'}</span>
                            </div>
                        </div>
                    </div>

                    <!-- Main Content -->
                    <div class="gh-main">
                        <!-- Contribution Heatmap -->
                        <div class="gh-section">
                            <div class="gh-section-header">
                                <h2>Study Activity</h2>
                                <div style="display: flex; gap: 8px; align-items: center;">
                                    <select id="yearFilter" onchange="progressPage.changeYear(this.value)">
                                        <!-- Years will be populated dynamically -->
                                    </select>
                                </div>
                            </div>
                            <div id="contributionHeatmap"></div>
                        </div>

                        <!-- Pinned Achievements -->
                        <div class="gh-section">
                            <div class="gh-section-header">
                                <h2>Pinned Achievements</h2>
                            </div>
                            <div class="gh-pinned-grid">
                                ${this.renderPinnedCards(stats, history)}
                            </div>
                        </div>

                        <!-- Score History Chart -->
                        ${history.length === 0 ? `
                            <div class="gh-section gh-empty-chart">
                                <div class="gh-cta-banner">
                                    <div class="gh-cta-icon"><i class="fas fa-chart-line"></i></div>
                                    <div class="gh-cta-text">
                                        <h3>No score history yet</h3>
                                        <p>Take your first exam to start tracking your performance over time.</p>
                                    </div>
                                    <button class="gh-cta-btn" onclick="window.app.loadPage('exam')">
                                        Take an Exam <i class="fas fa-arrow-right"></i>
                                    </button>
                                </div>
                            </div>
                        ` : `
                            <div class="gh-section">
                                <div class="gh-section-header">
                                    <h2>Score History</h2>
                                    <a href="#">View all</a>
                                </div>
                                <div class="chart-container">
                                    <canvas id="scoreHistoryChart"></canvas>
                                </div>
                            </div>
                        `}

                        <!-- Recent Exam History -->
                        <div class="gh-section">
                            <div class="gh-section-header">
                                <h2>Recent Exam History</h2>
                            </div>
                            <div class="exam-history-table">
                                ${this.renderExamHistory(history)}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    async fetchStats() {
        try {
            const [exams, reviewers, history] = await Promise.all([
                this.app.apiCall('/api/exams/stats'),
                this.app.apiCall('/api/reviewers'),
                this.app.apiCall('/api/exams/history')
            ]);

            // Calculate streak
            const streak = this.calculateStreak(history);

            // Calculate top subject
            const topSubject = this.calculateTopSubject(reviewers, history);

            return {
                total_exams: exams.total_exams || 0,
                average_score: exams.average_score || 0,
                highest_score: exams.highest_score || 0,
                total_reviewers: reviewers.length,
                streak: streak,
                top_subject: topSubject
            };
        } catch (error) {
            console.error('Error fetching stats:', error);
            return { total_exams: 0, average_score: 0, highest_score: 0, total_reviewers: 0, streak: 0, top_subject: 'N/A' };
        }
    }

    async fetchHistory() {
        try {
            return await this.app.apiCall('/api/exams/history');
        } catch (error) {
            console.error('Error fetching history:', error);
            return [];
        }
    }

    renderExamHistory(history) {
        if (history.length === 0) {
            return '<div class="empty-state">No exam history yet. Take your first exam!</div>';
        }

        return `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Reviewer</th>
                        <th>Score</th>
                        <th>Percentage</th>
                        <th>Time Taken</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody>
                    ${history.map(exam => `
                        <tr>
                            <td>${exam.reviewer_title}</td>
                            <td>${exam.score} / ${exam.total}</td>
                            <td>
                                <span class="score-badge ${this.getScoreClass(exam.percentage)}">
                                    ${exam.percentage}%
                                </span>
                            </td>
                            <td>${this.formatTime(exam.time_taken)}</td>
                            <td>${this.formatDate(exam.created_at)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    }

    renderPinnedCards(stats, history) {
        // Card 1 - Best Exam
        let bestExam = null;
        let bestExamScore = 0;
        if (history.length > 0) {
            bestExam = history.reduce((best, exam) => 
                exam.percentage > best.percentage ? exam : best
            );
            bestExamScore = bestExam.percentage;
        }

        const card1 = `
            <div class="gh-pin-card">
                <div class="gh-pin-header">
                    <div class="gh-pin-icon" style="color: #f59e0b;"><i class="fas fa-trophy"></i></div>
                    <span class="gh-pin-tag">Achievement</span>
                </div>
                <div class="gh-pin-title">Best Exam</div>
                <div class="gh-pin-value" style="font-size: 14px; white-space: normal; line-height: 1.3;">${bestExam ? bestExam.reviewer_title : 'No exams yet'}</div>
                <div class="gh-pin-desc">${bestExam ? `${bestExamScore}% · ${this.formatDate(bestExam.created_at)}` : 'Complete an exam to unlock'}</div>
            </div>
        `;

        // Card 2 - Most Studied
        const card2 = `
            <div class="gh-pin-card">
                <div class="gh-pin-header">
                    <div class="gh-pin-icon" style="color: #2D5F3F;"><i class="fas fa-book-open"></i></div>
                    <span class="gh-pin-tag">Achievement</span>
                </div>
                <div class="gh-pin-title">Most Studied</div>
                <div class="gh-pin-value">${stats.top_subject || 'No data yet'}</div>
                <div class="gh-pin-desc">${stats.top_subject ? 'Your most reviewed subject' : 'Take exams to see your top subject'}</div>
            </div>
        `;

        // Card 3 - Study Streak
        const card3 = `
            <div class="gh-pin-card">
                <div class="gh-pin-header">
                    <div class="gh-pin-icon" style="color: #ef4444;"><i class="fas fa-fire"></i></div>
                    <span class="gh-pin-tag">Achievement</span>
                </div>
                <div class="gh-pin-title">Study Streak</div>
                <div class="gh-pin-value">${stats.streak} day${stats.streak !== 1 ? 's' : ''}</div>
                <div class="gh-pin-desc">${stats.streak > 0 ? 'Keep it up! Study daily to grow your streak.' : 'Study today to start your streak!'}</div>
            </div>
        `;

        return card1 + card2 + card3;
    }

    async afterRender() {
        const history = await this.fetchHistory();
        const stats = await this.fetchStats();
        this.drawScoreChart(history);
        this.populateYearFilter(history);
        this.drawContributionHeatmap(history);
        // Re-render pinned cards with live data
        const pinnedGrid = document.querySelector('.gh-pinned-grid');
        if (pinnedGrid) {
            pinnedGrid.innerHTML = this.renderPinnedCards(stats, history);
        }
        // Update joined date if missing
        if (!this.app.user.created_at) {
            try {
                const response = await this.app.apiCall('/api/auth/me');
                if (response.user && response.user.created_at) {
                    this.app.user.created_at = response.user.created_at;
                    const joinedValues = document.querySelectorAll('.gh-sidebar-item .gh-sidebar-value');
                    if (joinedValues[0]) {
                        joinedValues[0].textContent = this.formatJoinDate(response.user.created_at);
                    }
                }
            } catch (error) {
                console.error('Error fetching user data:', error);
            }
        }
    }

    drawScoreChart(history) {
        const canvas = document.getElementById('scoreHistoryChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        canvas.width = canvas.offsetWidth;
        canvas.height = 250;
        canvas.style.display = 'block';
        const width = canvas.width;
        const height = canvas.height;

        ctx.clearRect(0, 0, width, height);

        if (history.length === 0) {
            ctx.fillStyle = '#6B7280';
            ctx.font = '14px Inter';
            ctx.textAlign = 'center';
            ctx.fillText('No exam data yet', width / 2, height / 2);
            return;
        }

        const data = history.slice(0, 10).reverse();
        const padding = 50;
        const chartWidth = width - padding * 2;
        const chartHeight = height - padding * 2;
        const pointSpacing = chartWidth / (data.length - 1 || 1);

        // Draw grid lines
        ctx.strokeStyle = '#E5E7EB';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = padding + (chartHeight / 4) * i;
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(width - padding, y);
            ctx.stroke();

            ctx.fillStyle = '#6B7280';
            ctx.font = '11px Inter';
            ctx.textAlign = 'right';
            ctx.fillText(`${100 - (i * 25)}%`, padding - 10, y + 4);
        }

        // Draw line
        ctx.strokeStyle = '#2D5F3F';
        ctx.lineWidth = 3;
        ctx.beginPath();

        data.forEach((exam, i) => {
            const x = padding + i * pointSpacing;
            const y = padding + chartHeight - (exam.percentage / 100) * chartHeight;

            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });

        ctx.stroke();

        // Draw points
        data.forEach((exam, i) => {
            const x = padding + i * pointSpacing;
            const y = padding + chartHeight - (exam.percentage / 100) * chartHeight;

            // Point circle
            ctx.fillStyle = '#7CB342';
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, Math.PI * 2);
            ctx.fill();

            // Date label
            ctx.fillStyle = '#6B7280';
            ctx.font = '10px Inter';
            ctx.textAlign = 'center';
            const date = new Date(exam.created_at);
            ctx.fillText(
                date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                x,
                height - padding + 20
            );
        });
    }

    drawContributionHeatmap(history) {
        const container = document.getElementById('contributionHeatmap');
        if (!container) return;

        const cellSize = 14;
        const cellGap = 3;

        // Count exams per day (only for selected year)
        const examCounts = {};
        history.forEach(exam => {
            const examDate = new Date(exam.created_at);
            const examYear = examDate.getFullYear();
            if (examYear === this.selectedYear) {
                const dateStr = examDate.toISOString().split('T')[0];
                examCounts[dateStr] = (examCounts[dateStr] || 0) + 1;
            }
        });

        // Calculate total exams in selected year
        const totalExams = Object.values(examCounts).reduce((a, b) => a + b, 0);

        // Count difficulty breakdown from history for selected year
        const difficultyCounts = { Easy: 0, Medium: 0, Hard: 0 };
        history.forEach(exam => {
            const examYear = new Date(exam.created_at).getFullYear();
            if (examYear === this.selectedYear && exam.difficulty) {
                if (difficultyCounts.hasOwnProperty(exam.difficulty)) {
                    difficultyCounts[exam.difficulty]++;
                }
            }
        });

        // Generate full year data from January 1 to December 31
        const startDate = new Date(this.selectedYear, 0, 1); // January 1
        const endDate = new Date(this.selectedYear, 11, 31); // December 31
        
        // Calculate weeks needed
        const firstDayOfWeek = startDate.getDay(); // 0 = Sunday
        const daysInYear = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
        const totalDays = firstDayOfWeek + daysInYear;
        const weeks = Math.ceil(totalDays / 7);

        // Generate heatmap data
        const heatmapData = [];
        let currentDate = new Date(startDate);
        currentDate.setDate(currentDate.getDate() - firstDayOfWeek); // Start from the Sunday before Jan 1

        for (let week = 0; week < weeks; week++) {
            const weekData = [];
            for (let day = 0; day < 7; day++) {
                const dateStr = currentDate.toISOString().split('T')[0];
                const count = examCounts[dateStr] || 0;
                const isCurrentYear = currentDate.getFullYear() === this.selectedYear;
                weekData.push({ 
                    date: dateStr, 
                    count, 
                    dayOfWeek: day,
                    isCurrentYear 
                });
                currentDate.setDate(currentDate.getDate() + 1);
            }
            heatmapData.push(weekData);
        }

        // Get color based on count
        const getColor = (count, isCurrentYear) => {
            if (!isCurrentYear) return '#f3f4f6'; // Gray out days outside selected year
            if (count === 0) return '#ebedf0';
            if (count === 1) return '#c6e48b';
            if (count === 2) return '#7CB342';
            return '#2D5F3F';
        };

        // Month labels - ONLY for selected year, track by month number
        const months = [];
        let lastMonthNum = -1;
        heatmapData.forEach((week, weekIndex) => {
            // Find first day in this week that belongs to selected year
            for (let day of week) {
                if (day.isCurrentYear) {
                    const date = new Date(day.date + 'T12:00:00');
                    const monthNum = date.getMonth();
                    const yearNum = date.getFullYear();
                    
                    // Only add if it's a new month AND in the selected year
                    if (monthNum !== lastMonthNum && yearNum === this.selectedYear) {
                        months.push({ 
                            month: date.toLocaleDateString('en-US', { month: 'short' }), 
                            weekIndex 
                        });
                        lastMonthNum = monthNum;
                        break; // Only process first valid day in week
                    }
                    break;
                }
            }
        });

        const dayLabels = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

        // Calculate Most Active Day
        const dayOfWeekCounts = {};
        Object.keys(examCounts).forEach(dateStr => {
            const dayName = new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' });
            dayOfWeekCounts[dayName] = (dayOfWeekCounts[dayName] || 0) + examCounts[dateStr];
        });
        
        let mostActiveDay = '—';
        if (Object.keys(dayOfWeekCounts).length > 0) {
            mostActiveDay = Object.keys(dayOfWeekCounts).reduce((a, b) => 
                dayOfWeekCounts[a] > dayOfWeekCounts[b] ? a : b
            );
        }

        // Calculate Most Active Month
        const monthCounts = {};
        Object.keys(examCounts).forEach(dateStr => {
            const date = new Date(dateStr + 'T12:00:00');
            const monthName = date.toLocaleDateString('en-US', { month: 'long' });
            monthCounts[monthName] = (monthCounts[monthName] || 0) + examCounts[dateStr];
        });
        
        let mostActiveMonth = '—';
        if (Object.keys(monthCounts).length > 0) {
            mostActiveMonth = Object.keys(monthCounts).reduce((a, b) => 
                monthCounts[a] > monthCounts[b] ? a : b
            );
        }

        container.innerHTML = `
            <style>
                .contribution-summary { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; font-size: 13px; color: #6B7280; font-family: 'Inter', sans-serif; }
                .difficulty-pills { display: flex; gap: 8px; align-items: center; }
                .difficulty-pill { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 50px; background: #F9FAFB; border: 1px solid #E5E7EB; font-size: 12px; font-weight: 500; }
                .difficulty-dot { width: 8px; height: 8px; border-radius: 50%; }
                .heatmap-wrapper { width: 100%; display: flex; justify-content: center; padding: 12px 0; }
                .heatmap-container { display: inline-flex; gap: 8px; max-width: 100%; }
                .heatmap-days { display: flex; flex-direction: column; gap: ${cellGap}px; padding-top: 24px; }
                .heatmap-day-label { height: ${cellSize}px; font-size: 10px; color: #6B7280; display: flex; align-items: center; line-height: 1; }
                .heatmap-grid { display: flex; gap: ${cellGap}px; padding-top: 24px; flex: 1; overflow: hidden; }
                .heatmap-week { display: flex; flex-direction: column; gap: ${cellGap}px; position: relative; flex-shrink: 0; }
                .heatmap-month-label { position: absolute; top: -18px; left: 0; font-size: 11px; color: #1A1A2A; font-weight: 600; white-space: nowrap; }
                .heatmap-cell { width: ${cellSize}px; height: ${cellSize}px; border-radius: 2px; cursor: pointer; transition: transform 0.15s ease; will-change: transform; }
                .heatmap-cell:hover { transform: scale(1.15); outline: 2px solid rgba(45, 95, 63, 0.4); outline-offset: 1px; }
                .heatmap-legend { display: flex; align-items: center; gap: 8px; margin-top: 20px; font-size: 11px; color: #6B7280; justify-content: center; }
                .heatmap-legend-item { display: flex; align-items: center; gap: 4px; }
                .heatmap-legend-box { width: 11px; height: 11px; border-radius: 2px; }
                .stats-summary-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 16px; }
                .stat-card { background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 10px; padding: 12px 16px; display: flex; align-items: center; gap: 12px; }
                .stat-card-icon { width: 36px; height: 36px; border-radius: 8px; background: #E8F5E9; color: #2D5F3F; display: flex; align-items: center; justify-content: center; font-size: 16px; flex-shrink: 0; }
                .stat-card-text { flex: 1; }
                .stat-card-label { font-size: 11px; color: #6B7280; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
                .stat-card-value { font-size: 15px; font-weight: 700; color: #1A1A2A; }
            </style>
            
            <!-- Contribution Summary Bar -->
            <div class="contribution-summary">
                <div>${totalExams} exam session${totalExams !== 1 ? 's' : ''} in ${this.selectedYear}</div>
                <div class="difficulty-pills">
                    <span class="difficulty-pill">
                        <span class="difficulty-dot" style="background: #2D5F3F;"></span>
                        ${difficultyCounts.Easy} Easy
                    </span>
                    <span class="difficulty-pill">
                        <span class="difficulty-dot" style="background: #F59E0B;"></span>
                        ${difficultyCounts.Medium} Medium
                    </span>
                    <span class="difficulty-pill">
                        <span class="difficulty-dot" style="background: #DC2626;"></span>
                        ${difficultyCounts.Hard} Hard
                    </span>
                </div>
            </div>
            
            <div class="heatmap-wrapper">
                <div class="heatmap-container">
                    <div class="heatmap-days">
                        ${dayLabels.map(label => `
                            <div class="heatmap-day-label">${label}</div>
                        `).join('')}
                    </div>
                    <div class="heatmap-grid">
                        ${heatmapData.map((week, weekIndex) => `
                            <div class="heatmap-week">
                                ${months.find(m => m.weekIndex === weekIndex) ? `
                                    <div class="heatmap-month-label">${months.find(m => m.weekIndex === weekIndex).month}</div>
                                ` : ''}
                                ${week.map(day => `
                                    <div class="heatmap-cell" 
                                        style="background: ${getColor(day.count, day.isCurrentYear)};"
                                        title="${new Date(day.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}: ${day.count} exam${day.count !== 1 ? 's' : ''}">
                                    </div>
                                `).join('')}
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
            
            <!-- Stats Summary Box -->
            <div class="stats-summary-row">
                <div class="stat-card">
                    <div class="stat-card-icon">
                        <i class="fas fa-calendar-day"></i>
                    </div>
                    <div class="stat-card-text">
                        <div class="stat-card-label">Most Active Day</div>
                        <div class="stat-card-value">${mostActiveDay}</div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-card-icon">
                        <i class="fas fa-chart-bar"></i>
                    </div>
                    <div class="stat-card-text">
                        <div class="stat-card-label">Most Active Month</div>
                        <div class="stat-card-value">${mostActiveMonth}</div>
                    </div>
                </div>
            </div>
            
            <div class="heatmap-legend">
                <span>Less</span>
                <div class="heatmap-legend-item">
                    <div class="heatmap-legend-box" style="background: #ebedf0;"></div>
                </div>
                <div class="heatmap-legend-item">
                    <div class="heatmap-legend-box" style="background: #c6e48b;"></div>
                </div>
                <div class="heatmap-legend-item">
                    <div class="heatmap-legend-box" style="background: #7CB342;"></div>
                </div>
                <div class="heatmap-legend-item">
                    <div class="heatmap-legend-box" style="background: #2D5F3F;"></div>
                </div>
                <span>More</span>
            </div>
        `;

        // Debug: Log to console to verify it's working
        console.log('Heatmap rendered for year:', this.selectedYear);
        console.log('Exam counts:', examCounts);
        console.log('Total exams tracked:', totalExams);
        console.log('Difficulty breakdown:', difficultyCounts);
    }

    getScoreClass(percentage) {
        if (percentage >= 75) return 'excellent';
        if (percentage >= 50) return 'good';
        return 'needs-improvement';
    }

    formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${minutes}m ${secs}s`;
    }

    formatDate(dateString) {
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    formatJoinDate(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return 'N/A';
        return date.toLocaleDateString('en-US', {
            month: 'short',
            year: 'numeric'
        });
    }

    calculateStreak(history) {
        const today = new Date().toISOString().split('T')[0];
        const lastLogin = localStorage.getItem('lastLoginDate');
        let streak = parseInt(localStorage.getItem('loginStreak') || '0');

        if (lastLogin === today) {
            return streak; // already counted today
        }

        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];

        if (lastLogin === yesterdayStr) {
            streak += 1; // continued streak
        } else {
            streak = 1; // reset streak
        }

        localStorage.setItem('lastLoginDate', today);
        localStorage.setItem('loginStreak', streak.toString());
        return streak;
    }

    calculateTopSubject(reviewers, history) {
        if (!history || history.length === 0) {
            if (!reviewers || reviewers.length === 0) return 'N/A';
            const subjectCounts = {};
            reviewers.forEach(r => {
                if (r.subject) subjectCounts[r.subject] = (subjectCounts[r.subject] || 0) + 1;
            });
            return Object.keys(subjectCounts).reduce((a, b) => subjectCounts[a] > subjectCounts[b] ? a : b, 'N/A');
        }

        const subjectCounts = {};
        history.forEach(exam => {
            const reviewer = reviewers.find(r => r.title === exam.reviewer_title);
            if (reviewer && reviewer.subject) {
                subjectCounts[reviewer.subject] = (subjectCounts[reviewer.subject] || 0) + 1;
            }
        });

        const topSubject = Object.keys(subjectCounts).reduce((a, b) => 
            subjectCounts[a] > subjectCounts[b] ? a : b, 'N/A'
        );

        return topSubject;
    }

    populateYearFilter(history) {
        const yearFilter = document.getElementById('yearFilter');
        if (!yearFilter) return;

        // Get all unique years from history
        const years = new Set();
        const currentYear = new Date().getFullYear();
        
        // Add current year
        years.add(currentYear);
        
        // Add years from exam history
        history.forEach(exam => {
            const year = new Date(exam.created_at).getFullYear();
            years.add(year);
        });

        // Sort years in descending order
        const sortedYears = Array.from(years).sort((a, b) => b - a);

        // Populate dropdown
        yearFilter.innerHTML = sortedYears.map(year => 
            `<option value="${year}" ${year === this.selectedYear ? 'selected' : ''}>${year}</option>`
        ).join('');

        // Initialize CustomSelect if not already initialized
        if (!yearFilter.dataset.customSelectInitialized) {
            CustomSelectHelper.replaceSelect(yearFilter);
        }
    }

    async changeYear(year) {
        this.selectedYear = parseInt(year);
        const history = await this.fetchHistory();
        this.drawContributionHeatmap(history);
    }
}
