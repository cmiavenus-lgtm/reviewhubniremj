class SettingsPage {
    constructor(app) {
        this.app = app;
        this.activeTab = 'profile';
        this.gradeLevelSelect = null;
    }

    async render() {
        const user = JSON.parse(localStorage.getItem('user'));

        return `
            <div class="page-header">
                <div class="page-header-icon">
                    <i class="fas fa-cog"></i>
                </div>
                <div>
                    <h1>Settings</h1>
                    <p><i class="fas fa-cog"></i> Manage your account settings and preferences</p>
                </div>
            </div>

            <div class="settings-layout">
                <!-- Sidebar Tabs -->
                <div class="settings-sidebar">
                    <div class="settings-tabs">
                        <button class="settings-tab active" data-tab="profile" onclick="settingsPage.switchTab('profile')">
                            <i class="fas fa-user"></i>
                            <span>Profile</span>
                        </button>
                        <button class="settings-tab" data-tab="security" onclick="settingsPage.switchTab('security')">
                            <i class="fas fa-lock"></i>
                            <span>Security</span>
                        </button>
                        <button class="settings-tab" data-tab="help" onclick="settingsPage.switchTab('help')">
                            <i class="fas fa-question-circle"></i>
                            <span>Help</span>
                        </button>
                        <button class="settings-tab" data-tab="about" onclick="settingsPage.switchTab('about')">
                            <i class="fas fa-info-circle"></i>
                            <span>About</span>
                        </button>
                    </div>
                </div>

                <!-- Content Area -->
                <div class="settings-content">
                    ${this.renderTabContent(user)}
                </div>
            </div>
        `;
    }

    renderTabContent(user) {
        switch(this.activeTab) {
            case 'profile':
                return this.renderProfileTab(user);
            case 'security':
                return this.renderSecurityTab();
            case 'help':
                return this.renderHelpTab();
            case 'about':
                return this.renderAboutTab();
            default:
                return this.renderProfileTab(user);
        }
    }

    renderProfileTab(user) {
        return `
            <div class="settings-tab-content" data-tab="profile">
                <div class="settings-tab-header">
                    <i class="fas fa-user"></i>
                    <h2>Profile Information</h2>
                </div>

                <form onsubmit="settingsPage.updateProfile(event)" class="settings-form">
                    <div class="form-section">
                        <h3 class="form-section-title">Personal Information</h3>
                        <div class="form-row">
                            <div class="form-group">
                                <label>First Name <span class="required">*</span></label>
                                <input type="text" name="first_name" value="${user.first_name}" required>
                            </div>
                            <div class="form-group">
                                <label>Last Name <span class="required">*</span></label>
                                <input type="text" name="last_name" value="${user.last_name}" required>
                            </div>
                        </div>

                        <div class="form-group">
                            <label><i class="fas fa-envelope"></i> Email Address</label>
                            <input type="email" value="${user.email}" disabled>
                            <small>Email cannot be changed for security reasons</small>
                        </div>
                    </div>

                    <div class="form-section">
                        <h3 class="form-section-title">Academic Information</h3>
                        <div class="form-row">
                            <div class="form-group">
                                <label><i class="fas fa-graduation-cap"></i> Grade Level</label>
                                <div id="gradeLevelSelect"></div>
                                <input type="hidden" name="grade_level" id="gradeLevelValue" value="${user.grade_level || ''}">
                            </div>
                            <div class="form-group">
                                <label><i class="fas fa-school"></i> School</label>
                                <input type="text" name="school" value="${user.school || ''}" 
                                    placeholder="Enter your school name">
                            </div>
                        </div>
                    </div>

                    <div class="form-actions">
                        <button type="submit" class="btn btn-primary">
                            <i class="fas fa-save"></i> Save Changes
                        </button>
                    </div>
                </form>
            </div>
        `;
    }

    renderSecurityTab() {
        return `
            <div class="settings-tab-content" data-tab="security">
                <div class="settings-tab-header">
                    <i class="fas fa-lock"></i>
                    <h2>Security Settings</h2>
                </div>

                <form onsubmit="settingsPage.changePassword(event)" class="settings-form">
                    <div class="form-section">
                        <h3 class="form-section-title">Change Password</h3>
                        <p class="form-section-desc">Ensure your account is using a long, random password to stay secure.</p>
                        
                        <div class="form-group">
                            <label><i class="fas fa-key"></i> Current Password <span class="required">*</span></label>
                            <div class="password-input-wrapper">
                                <input type="password" name="current_password" id="current_password" required placeholder="Enter your current password">
                                <button type="button" class="toggle-password" onclick="settingsPage.togglePassword('current_password')">
                                    <i class="fas fa-eye"></i>
                                </button>
                            </div>
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                <label><i class="fas fa-lock"></i> New Password <span class="required">*</span></label>
                                <div class="password-input-wrapper">
                                    <input type="password" name="new_password" id="new_password" required minlength="6" placeholder="Enter new password">
                                    <button type="button" class="toggle-password" onclick="settingsPage.togglePassword('new_password')">
                                        <i class="fas fa-eye"></i>
                                    </button>
                                </div>
                            </div>
                            <div class="form-group">
                                <label><i class="fas fa-check-circle"></i> Confirm New Password <span class="required">*</span></label>
                                <div class="password-input-wrapper">
                                    <input type="password" name="confirm_password" id="confirm_password" required minlength="6" placeholder="Confirm new password">
                                    <button type="button" class="toggle-password" onclick="settingsPage.togglePassword('confirm_password')">
                                        <i class="fas fa-eye"></i>
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div class="info-box">
                            <h4><i class="fas fa-shield-alt"></i> Password Requirements:</h4>
                            <ul>
                                <li><i class="fas fa-check"></i> At least 6 characters long</li>
                                <li><i class="fas fa-check"></i> Use a mix of letters and numbers</li>
                                <li><i class="fas fa-check"></i> Avoid common passwords like "123456" or "password"</li>
                                <li><i class="fas fa-check"></i> Don't reuse passwords from other accounts</li>
                            </ul>
                        </div>
                    </div>

                    <div class="form-actions">
                        <button type="submit" class="btn btn-primary">
                            <i class="fas fa-lock"></i> Update Password
                        </button>
                    </div>
                </form>

                <div class="danger-zone">
                    <div class="danger-zone-header">
                        <div class="danger-icon">
                            <i class="fas fa-exclamation-triangle"></i>
                        </div>
                        <div>
                            <h3>Delete Account</h3>
                            <p class="danger-subtitle">Permanently remove your account and all associated data</p>
                        </div>
                    </div>
                    <div class="danger-zone-content">
                        <div class="danger-warning">
                            <i class="fas fa-info-circle"></i>
                            <div>
                                <h4>What happens when you delete your account?</h4>
                                <ul>
                                    <li>All your reviewers and study materials will be permanently deleted</li>
                                    <li>Your flashcard progress and exam history will be lost</li>
                                    <li>All personal notes and saved content will be removed</li>
                                    <li>Your account cannot be recovered after deletion</li>
                                </ul>
                            </div>
                        </div>
                        <div class="danger-action">
                            <button class="btn btn-danger" onclick="settingsPage.deleteAccount()">
                                <i class="fas fa-trash-alt"></i> Delete My Account
                            </button>
                            <p class="danger-note">This action is irreversible. Please be certain before proceeding.</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    renderHelpTab() {
        return `
            <div class="settings-tab-content" data-tab="help">
                <div class="settings-tab-header">
                    <i class="fas fa-question-circle"></i>
                    <h2>Help & Support Center</h2>
                    <p style="margin-top: 8px; color: var(--text-secondary); font-size: 14px;">Everything you need to master ReviewHub and ace your studies</p>
                </div>

                <div class="help-section">
                    <h3><i class="fas fa-rocket"></i> Getting Started</h3>
                    <div class="help-card">
                        <p style="margin-bottom: 16px;">Welcome to ReviewHub! Here's your complete guide to navigating the platform and maximizing your study efficiency:</p>
                        <div class="help-steps-grid">
                            <div class="help-step-card">
                                <div class="step-icon"><i class="fas fa-home"></i></div>
                                <h4>Home Dashboard</h4>
                                <p>View study statistics, recent reviewers, exam performance, and daily study tips</p>
                            </div>
                            <div class="help-step-card">
                                <div class="step-icon"><i class="fas fa-book"></i></div>
                                <h4>Library</h4>
                                <p>Access, organize, and create new reviewers using AI generation, PDF upload, or manual entry</p>
                            </div>
                            <div class="help-step-card">
                                <div class="step-icon"><i class="fas fa-layer-group"></i></div>
                                <h4>Flashcards</h4>
                                <p>Generate and study interactive flashcards with flip animations and progress tracking</p>
                            </div>
                            <div class="help-step-card">
                                <div class="step-icon"><i class="fas fa-file-alt"></i></div>
                                <h4>Sample Exam</h4>
                                <p>Take timed practice exams with multiple question types and instant scoring</p>
                            </div>
                            <div class="help-step-card">
                                <div class="step-icon"><i class="fas fa-sticky-note"></i></div>
                                <h4>My Notes</h4>
                                <p>Create, edit, and convert personal notes into AI-generated reviewers</p>
                            </div>
                            <div class="help-step-card">
                                <div class="step-icon"><i class="fas fa-chart-line"></i></div>
                                <h4>Progress</h4>
                                <p>Monitor exam history, study streaks, score trends, and performance analytics</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="help-section">
                    <h3><i class="fas fa-robot"></i> AI Reviewer Generation</h3>
                    <div class="help-card">
                        <h4 style="margin-bottom: 12px;">How to Generate AI-Powered Reviewers:</h4>
                        <ol class="help-steps">
                            <li><strong>Navigate to Library:</strong> Click "Library" in the sidebar</li>
                            <li><strong>Click "Create New Reviewer":</strong> Opens the creation modal with three options</li>
                            <li><strong>Choose Your Method:</strong>
                                <ul style="margin-top: 8px; margin-left: 20px;">
                                    <li><strong>AI Generate:</strong> Enter topic, subject, grade level, difficulty, and optional notes</li>
                                    <li><strong>Upload PDF:</strong> Upload study materials in PDF format for AI analysis</li>
                                    <li><strong>Manual Entry:</strong> Create reviewers manually with custom content</li>
                                </ul>
                            </li>
                            <li><strong>AI Processing:</strong> Our AI analyzes your input and generates comprehensive study materials</li>
                            <li><strong>Review Generated Content:</strong> View overview, key concepts, main content, reminders, and questions</li>
                        </ol>
                        <div class="info-box" style="margin-top: 16px;">
                            <h4><i class="fas fa-lightbulb"></i> Pro Tips:</h4>
                            <ul>
                                <li>Provide detailed notes for better AI-generated content</li>
                                <li>Choose appropriate difficulty levels for your grade</li>
                                <li>PDFs with clear text work best (avoid scanned images)</li>
                                <li>Review generated content and use it as a study guide</li>
                            </ul>
                        </div>
                    </div>
                </div>

                <div class="help-section">
                    <h3><i class="fas fa-file-pdf"></i> PDF Upload Feature</h3>
                    <div class="help-card">
                        <h4 style="margin-bottom: 12px;">Uploading and Processing PDFs:</h4>
                        <ol class="help-steps">
                            <li><strong>Prepare Your PDF:</strong> Ensure it contains clear, readable text (not scanned images)</li>
                            <li><strong>Go to Library → Create New Reviewer → Upload PDF Tab</strong></li>
                            <li><strong>Select Your File:</strong> Click "Choose File" and select your PDF document</li>
                            <li><strong>Set Parameters:</strong> Choose subject, grade level, and difficulty</li>
                            <li><strong>Upload & Process:</strong> AI extracts text and generates structured reviewer</li>
                        </ol>
                        <div class="info-box" style="margin-top: 16px;">
                            <h4><i class="fas fa-exclamation-triangle"></i> Important Notes:</h4>
                            <ul>
                                <li>Maximum file size: 10MB</li>
                                <li>Supported format: PDF only</li>
                                <li>Text-based PDFs work best (OCR not supported)</li>
                                <li>Processing time: 10-30 seconds depending on file size</li>
                            </ul>
                        </div>
                    </div>
                </div>

                <div class="help-section">
                    <h3><i class="fas fa-layer-group"></i> Flashcards System</h3>
                    <div class="help-card">
                        <h4 style="margin-bottom: 12px;">Using Flashcards for Active Recall:</h4>
                        <ol class="help-steps">
                            <li><strong>Select a Reviewer:</strong> Choose from your library using the dropdown</li>
                            <li><strong>Generate Flashcards:</strong> Click "Generate Flashcards" to create cards from key concepts</li>
                            <li><strong>Study Mode:</strong> Click cards to flip between term and definition</li>
                            <li><strong>Navigate:</strong> Use Previous/Next buttons or keyboard arrows</li>
                            <li><strong>Mark Progress:</strong> Click "Known" (green) or "Still Learning" (orange)</li>
                            <li><strong>Track Progress:</strong> View progress bar and card counter</li>
                            <li><strong>Complete Session:</strong> Review summary and restart or return to library</li>
                        </ol>
                        <div class="info-box" style="margin-top: 16px;">
                            <h4><i class="fas fa-keyboard"></i> Keyboard Shortcuts:</h4>
                            <ul>
                                <li><strong>Space / Click:</strong> Flip card</li>
                                <li><strong>← Left Arrow:</strong> Previous card</li>
                                <li><strong>→ Right Arrow:</strong> Next card</li>
                                <li><strong>K Key:</strong> Mark as Known</li>
                                <li><strong>L Key:</strong> Mark as Still Learning</li>
                            </ul>
                        </div>
                    </div>
                </div>

                <div class="help-section">
                    <h3><i class="fas fa-file-alt"></i> Practice Exams</h3>
                    <div class="help-card">
                        <h4 style="margin-bottom: 12px;">Taking Sample Exams:</h4>
                        <ol class="help-steps">
                            <li><strong>Select Reviewer:</strong> Choose which reviewer to test yourself on</li>
                            <li><strong>Configure Exam:</strong> Set timer (5/10/15/30 min or untimed) and display mode</li>
                            <li><strong>Start Exam:</strong> Timer begins automatically</li>
                            <li><strong>Answer Questions:</strong> Four question types supported:
                                <ul style="margin-top: 8px; margin-left: 20px;">
                                    <li><strong>Multiple Choice:</strong> Select one correct answer from four options</li>
                                    <li><strong>True or False:</strong> Choose between two options</li>
                                    <li><strong>Identification:</strong> Type short answers</li>
                                    <li><strong>Short Answer:</strong> Provide detailed responses</li>
                                </ul>
                            </li>
                            <li><strong>Submit:</strong> Click "Submit Exam" or wait for timer to expire</li>
                            <li><strong>Review Results:</strong> See score, percentage, and detailed answer breakdown</li>
                        </ol>
                        <div class="info-box" style="margin-top: 16px;">
                            <h4><i class="fas fa-trophy"></i> Scoring System:</h4>
                            <ul>
                                <li><strong>Green (≥75%):</strong> Excellent performance</li>
                                <li><strong>Orange (50-74%):</strong> Good, needs improvement</li>
                                <li><strong>Red (<50%):</strong> Review material and try again</li>
                            </ul>
                        </div>
                    </div>
                </div>

                <div class="help-section">
                    <h3><i class="fas fa-sticky-note"></i> Notes Management</h3>
                    <div class="help-card">
                        <h4 style="margin-bottom: 12px;">Creating and Converting Notes:</h4>
                        <ol class="help-steps">
                            <li><strong>Create Note:</strong> Click "New Note" button</li>
                            <li><strong>Add Content:</strong> Enter title and write your notes</li>
                            <li><strong>Save:</strong> Click "Save" to store your note</li>
                            <li><strong>Edit:</strong> Click any note to edit title or content</li>
                            <li><strong>Search:</strong> Use search bar to find notes by title</li>
                            <li><strong>Convert to Reviewer:</strong> Click "Convert to Reviewer" to generate AI study materials</li>
                            <li><strong>Delete:</strong> Remove notes you no longer need</li>
                        </ol>
                        <div class="info-box" style="margin-top: 16px;">
                            <h4><i class="fas fa-magic"></i> Convert to Reviewer Feature:</h4>
                            <p>Transform your personal notes into comprehensive AI-generated reviewers with key concepts, explanations, and practice questions. Perfect for turning class notes into study materials!</p>
                        </div>
                    </div>
                </div>

                <div class="help-section">
                    <h3><i class="fas fa-chart-line"></i> Progress Tracking</h3>
                    <div class="help-card">
                        <h4 style="margin-bottom: 12px;">Monitoring Your Performance:</h4>
                        <div class="help-steps-grid">
                            <div class="help-step-card">
                                <div class="step-icon"><i class="fas fa-chart-bar"></i></div>
                                <h4>Exam Statistics</h4>
                                <p>Total exams taken, average score, highest score, and performance trends</p>
                            </div>
                            <div class="help-step-card">
                                <div class="step-icon"><i class="fas fa-fire"></i></div>
                                <h4>Study Streaks</h4>
                                <p>Daily activity calendar showing your study consistency over 30 days</p>
                            </div>
                            <div class="help-step-card">
                                <div class="step-icon"><i class="fas fa-history"></i></div>
                                <h4>Exam History</h4>
                                <p>Detailed log of all past exams with scores, dates, and reviewer names</p>
                            </div>
                            <div class="help-step-card">
                                <div class="step-icon"><i class="fas fa-chart-line"></i></div>
                                <h4>Score Trends</h4>
                                <p>Visual charts showing your improvement over time</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="help-section">
                    <h3><i class="fas fa-keyboard"></i> Keyboard Shortcuts</h3>
                    <div class="help-card">
                        <div class="shortcuts-grid">
                            <div class="shortcut-item">
                                <kbd>Ctrl + N</kbd>
                                <span>Create new reviewer/note</span>
                            </div>
                            <div class="shortcut-item">
                                <kbd>Ctrl + S</kbd>
                                <span>Save current work</span>
                            </div>
                            <div class="shortcut-item">
                                <kbd>Space</kbd>
                                <span>Flip flashcard</span>
                            </div>
                            <div class="shortcut-item">
                                <kbd>← →</kbd>
                                <span>Navigate flashcards</span>
                            </div>
                            <div class="shortcut-item">
                                <kbd>K</kbd>
                                <span>Mark flashcard as Known</span>
                            </div>
                            <div class="shortcut-item">
                                <kbd>L</kbd>
                                <span>Mark as Still Learning</span>
                            </div>
                            <div class="shortcut-item">
                                <kbd>Esc</kbd>
                                <span>Close modal/dialog</span>
                            </div>
                            <div class="shortcut-item">
                                <kbd>Ctrl + F</kbd>
                                <span>Search/Filter</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="help-section">
                    <h3><i class="fas fa-comments"></i> Frequently Asked Questions</h3>
                    <div class="faq-list">
                        <details class="faq-item">
                            <summary><i class="fas fa-question-circle"></i> How do I create a new reviewer?</summary>
                            <p>Navigate to Library → Click "Create New Reviewer" → Choose from three options: AI Generate (enter topic and notes), Upload PDF (select file), or Manual Entry (write custom content). The AI will process your input and generate comprehensive study materials.</p>
                        </details>
                        <details class="faq-item">
                            <summary><i class="fas fa-question-circle"></i> Can I edit my reviewers after creating them?</summary>
                            <p>Currently, reviewers cannot be edited after creation to maintain content integrity. However, you can delete the reviewer and create a new one with updated information. We're working on an edit feature for future updates.</p>
                        </details>
                        <details class="faq-item">
                            <summary><i class="fas fa-question-circle"></i> How do flashcards work?</summary>
                            <p>Select a reviewer in the Flashcards page → Click "Generate Flashcards" → The system extracts key concepts from your reviewer → Study by clicking to flip cards → Mark cards as "Known" or "Still Learning" → Track your progress with the progress bar and counter.</p>
                        </details>
                        <details class="faq-item">
                            <summary><i class="fas fa-question-circle"></i> What happens if I fail an exam?</summary>
                            <p>Don't worry! All exam results are saved in your Progress page. Use the detailed results to identify weak areas, review those topics in your reviewer, and retake the exam. Failure is part of learning—use it to improve!</p>
                        </details>
                        <details class="faq-item">
                            <summary><i class="fas fa-question-circle"></i> How does the AI generate reviewers?</summary>
                            <p>We use Groq AI with the llama-3.3-70b-versatile model to analyze your notes, PDFs, or topics. The AI creates structured study materials including overview, key concepts, detailed explanations, important reminders, and practice questions tailored to your grade level and difficulty preference.</p>
                        </details>
                        <details class="faq-item">
                            <summary><i class="fas fa-question-circle"></i> Can I use ReviewHub offline?</summary>
                            <p>ReviewHub requires an internet connection for AI generation and data synchronization. However, once reviewers are loaded, you can view them temporarily. We're exploring offline capabilities for future versions.</p>
                        </details>
                        <details class="faq-item">
                            <summary><i class="fas fa-question-circle"></i> How is my data protected?</summary>
                            <p>Your data is secured with industry-standard encryption. Passwords are hashed using bcrypt, and all API requests use JWT authentication. We never share your personal information or study materials with third parties.</p>
                        </details>
                        <details class="faq-item">
                            <summary><i class="fas fa-question-circle"></i> What file formats are supported for upload?</summary>
                            <p>Currently, we support PDF files only. The PDF must contain text (not scanned images) for optimal AI processing. Maximum file size is 10MB. We're working on supporting more formats like DOCX and TXT in future updates.</p>
                        </details>
                        <details class="faq-item">
                            <summary><i class="fas fa-question-circle"></i> How do I delete my account?</summary>
                            <p>Go to Settings → Security tab → Scroll to "Danger Zone" → Click "Delete My Account" → Confirm by typing "DELETE". This action is irreversible and will permanently remove all your data.</p>
                        </details>
                        <details class="faq-item">
                            <summary><i class="fas fa-question-circle"></i> Can I export my reviewers?</summary>
                            <p>Export functionality is currently in development. For now, you can view and copy content from the reviewer viewer modal. We plan to add PDF and DOCX export options in future updates.</p>
                        </details>
                    </div>
                </div>

                <div class="help-section">
                    <h3><i class="fas fa-tools"></i> Troubleshooting</h3>
                    <div class="help-card">
                        <h4 style="margin-bottom: 12px;">Common Issues and Solutions:</h4>
                        <div class="troubleshooting-list">
                            <div class="trouble-item">
                                <h4><i class="fas fa-exclamation-circle"></i> AI Generation Failed</h4>
                                <p><strong>Solution:</strong> Check your internet connection, ensure your input is clear and detailed, try reducing content length, or try again in a few moments.</p>
                            </div>
                            <div class="trouble-item">
                                <h4><i class="fas fa-exclamation-circle"></i> PDF Upload Not Working</h4>
                                <p><strong>Solution:</strong> Verify file is under 10MB, ensure it's a text-based PDF (not scanned image), check file isn't corrupted, try a different PDF.</p>
                            </div>
                            <div class="trouble-item">
                                <h4><i class="fas fa-exclamation-circle"></i> Login Session Expired</h4>
                                <p><strong>Solution:</strong> Your session expires after inactivity for security. Simply log in again to continue. Enable "Remember Me" for longer sessions.</p>
                            </div>
                            <div class="trouble-item">
                                <h4><i class="fas fa-exclamation-circle"></i> Flashcards Not Generating</h4>
                                <p><strong>Solution:</strong> Ensure the reviewer has key concepts in its content. Try regenerating the reviewer or create flashcards from a different reviewer.</p>
                            </div>
                            <div class="trouble-item">
                                <h4><i class="fas fa-exclamation-circle"></i> Exam Timer Not Working</h4>
                                <p><strong>Solution:</strong> Refresh the page and restart the exam. Ensure JavaScript is enabled in your browser. Clear browser cache if issue persists.</p>
                            </div>
                            <div class="trouble-item">
                                <h4><i class="fas fa-exclamation-circle"></i> Progress Not Updating</h4>
                                <p><strong>Solution:</strong> Refresh the page to sync latest data. Ensure you're completing exams fully before checking progress. Check internet connection.</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="help-section">
                    <h3><i class="fas fa-lightbulb"></i> Study Tips & Best Practices</h3>
                    <div class="tips-grid">
                        <div class="tip-card">
                            <i class="fas fa-check-circle"></i>
                            <h4>Consistent Practice</h4>
                            <p>Study 30-60 minutes daily rather than cramming. Consistency builds long-term retention and reduces stress.</p>
                        </div>
                        <div class="tip-card">
                            <i class="fas fa-brain"></i>
                            <h4>Active Recall</h4>
                            <p>Use flashcards and practice exams to actively test yourself. This strengthens memory better than passive reading.</p>
                        </div>
                        <div class="tip-card">
                            <i class="fas fa-clock"></i>
                            <h4>Spaced Repetition</h4>
                            <p>Review material at increasing intervals (1 day, 3 days, 1 week). This technique maximizes retention.</p>
                        </div>
                        <div class="tip-card">
                            <i class="fas fa-chart-line"></i>
                            <h4>Track Progress</h4>
                            <p>Monitor exam scores to identify weak areas. Focus extra study time on topics where you score lowest.</p>
                        </div>
                        <div class="tip-card">
                            <i class="fas fa-tasks"></i>
                            <h4>Break It Down</h4>
                            <p>Divide large topics into smaller sections. Study one section at a time for better comprehension.</p>
                        </div>
                        <div class="tip-card">
                            <i class="fas fa-moon"></i>
                            <h4>Rest & Sleep</h4>
                            <p>Get 7-9 hours of sleep. Your brain consolidates learning during sleep—don't sacrifice rest for study.</p>
                        </div>
                    </div>
                </div>

                <div class="help-section">
                    <h3><i class="fas fa-phone"></i> Contact Support</h3>
                    <div class="contact-card">
                        <p style="margin-bottom: 20px;">Need more help? Our support team is here to assist you with any questions or issues.</p>
                        <div class="contact-info">
                            <div class="contact-item">
                                <i class="fas fa-envelope"></i>
                                <div>
                                    <strong>Email Support</strong>
                                    <p>carlanderson22k@gmail.com</p>
                                    <small>Response time: 24-48 hours</small>
                                </div>
                            </div>
                        </div>
                        <div class="info-box" style="margin-top: 20px;">
                            <h4><i class="fas fa-info-circle"></i> When Contacting Support:</h4>
                            <ul>
                                <li>Describe the issue in detail</li>
                                <li>Include screenshots if possible</li>
                                <li>Mention your browser and device</li>
                                <li>Provide steps to reproduce the problem</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    renderAboutTab() {
        return `
            <div class="settings-tab-content" data-tab="about">
                <div class="about-header">
                    <div class="about-logo">
                        <i class="fas fa-book-reader"></i>
                    </div>
                    <h2>Review Hub</h2>
                    <p>AI-Powered Study Platform</p>
                    <div class="about-version">
                        <span class="version-badge">Version 1.0.0</span>
                        <span class="version-badge">Released 2026</span>
                    </div>
                </div>

                <div class="about-section">
                    <h3><i class="fas fa-info-circle"></i> What is Review Hub?</h3>
                    <p>ReviewHub is an innovative AI-powered study platform designed to revolutionize the way students learn and prepare for exams. By leveraging cutting-edge artificial intelligence technology, ReviewHub transforms traditional study materials into comprehensive, interactive learning experiences. Whether you're uploading PDFs, pasting notes, or creating custom reviewers, our platform generates structured study materials complete with key concepts, detailed explanations, and practice questions tailored to your academic needs.</p>
                    <p>Built with students in mind, ReviewHub combines the power of AI with intuitive design to create a seamless learning environment. From flashcard generation for active recall to timed practice exams with instant feedback, every feature is crafted to enhance your study efficiency and boost your academic performance.</p>
                </div>

                <div class="about-section">
                    <h3><i class="fas fa-eye"></i> Vision</h3>
                    <p>To become the leading AI-powered educational platform that transforms how students worldwide approach learning, making quality education accessible, personalized, and effective for every learner. We envision a future where technology bridges the gap between traditional studying and modern learning needs, empowering students to achieve their full academic potential through intelligent, adaptive study tools.</p>
                </div>

                <div class="about-section">
                    <h3><i class="fas fa-bullseye"></i> Mission</h3>
                    <p>Our mission is to empower students with intelligent, user-friendly study tools that make learning more efficient, engaging, and effective. We strive to democratize access to high-quality educational resources by harnessing the power of artificial intelligence to create personalized learning experiences. Through continuous innovation and student-centered design, we aim to reduce study stress, improve knowledge retention, and help students achieve academic excellence while fostering a genuine love for learning.</p>
                    <p>We are committed to providing a platform that not only helps students prepare for exams but also develops critical thinking skills, promotes active learning strategies, and builds confidence in their academic journey.</p>
                </div>

                <div class="about-section">
                    <h3><i class="fas fa-star"></i> Core Features</h3>
                    <div class="features-grid-2x3">
                        <div class="feature-card">
                            <i class="fas fa-robot"></i>
                            <h4>AI Reviewer Generation</h4>
                            <p>Transform notes and PDFs into structured study materials with comprehensive explanations and practice questions</p>
                        </div>
                        <div class="feature-card">
                            <i class="fas fa-layer-group"></i>
                            <h4>Flashcard System</h4>
                            <p>Interactive flashcards for active recall practice with progress tracking and spaced repetition</p>
                        </div>
                        <div class="feature-card">
                            <i class="fas fa-file-alt"></i>
                            <h4>Practice Exams</h4>
                            <p>Timed exams with multiple question types, automatic scoring, and detailed performance feedback</p>
                        </div>
                        <div class="feature-card">
                            <i class="fas fa-chart-bar"></i>
                            <h4>Progress Tracking</h4>
                            <p>Monitor your study performance, track improvement over time, and identify areas for growth</p>
                        </div>
                        <div class="feature-card">
                            <i class="fas fa-book"></i>
                            <h4>Smart Library</h4>
                            <p>Organize and manage all your study materials in one centralized, searchable location</p>
                        </div>
                        <div class="feature-card">
                            <i class="fas fa-sticky-note"></i>
                            <h4>Notes Management</h4>
                            <p>Create, edit, and convert your personal notes into AI-generated reviewers instantly</p>
                        </div>
                    </div>
                </div>

                <div class="about-section">
                    <h3><i class="fas fa-code"></i> Technology Stack</h3>
                    <div class="tech-grid">
                        <div class="tech-item">
                            <strong>Frontend:</strong> HTML5, CSS3, Vanilla JavaScript
                        </div>
                        <div class="tech-item">
                            <strong>Backend:</strong> Node.js + Express.js
                        </div>
                        <div class="tech-item">
                            <strong>Database:</strong> MySQL (reviewhub_system)
                        </div>
                        <div class="tech-item">
                            <strong>AI Engine:</strong> Groq API (llama-3.3-70b-versatile)
                        </div>
                        <div class="tech-item">
                            <strong>Authentication:</strong> JWT + bcrypt
                        </div>
                        <div class="tech-item">
                            <strong>PDF Processing:</strong> pdf2json
                        </div>
                    </div>
                </div>

                <div class="about-section">
                    <h3><i class="fas fa-users"></i> Development Team</h3>
                    <p style="text-align: center; margin-bottom: 24px; font-size: 15px; color: var(--text-secondary);">
                        Built with passion and dedication by a talented team of developers committed to transforming education through technology.
                    </p>
                    <div class="team-grid">
                        <div class="team-card">
                            <div class="team-avatar">
                                <span>JD</span>
                            </div>
                            <h4>Jay Mark Del Valle</h4>
                            <p class="team-role">Backend Developer</p>
                            <p class="team-desc">Server architecture, API development, database design, and AI integration specialist</p>
                        </div>
                        <div class="team-card">
                            <div class="team-avatar">
                                <span>RR</span>
                            </div>
                            <h4>Renee Rose</h4>
                            <p class="team-role">Frontend Developer</p>
                            <p class="team-desc">UI/UX design, responsive layouts, user interface implementation, and user experience optimization</p>
                        </div>
                        <div class="team-card">
                            <div class="team-avatar">
                                <span>MC</span>
                            </div>
                            <h4>Mia Venus Cambe</h4>
                            <p class="team-role">Database & Optimization</p>
                            <p class="team-desc">Database architecture, query optimization, performance tuning, and data integrity management</p>
                        </div>
                    </div>
                </div>

                <div class="about-section">
                    <h3><i class="fas fa-heart"></i> Our Commitment</h3>
                    <div class="commitment-grid">
                        <div class="commitment-card">
                            <i class="fas fa-shield-alt"></i>
                            <h4>Privacy & Security</h4>
                            <p>Your data is encrypted and secure. We never share your personal information or study materials with third parties.</p>
                        </div>
                        <div class="commitment-card">
                            <i class="fas fa-sync"></i>
                            <h4>Continuous Improvement</h4>
                            <p>We regularly update ReviewHub with new features, performance enhancements, and AI model improvements.</p>
                        </div>
                        <div class="commitment-card">
                            <i class="fas fa-users-cog"></i>
                            <h4>Student-Centered Design</h4>
                            <p>Every feature is designed with student needs in mind, ensuring an intuitive and effective learning experience.</p>
                        </div>
                        <div class="commitment-card">
                            <i class="fas fa-graduation-cap"></i>
                            <h4>Academic Excellence</h4>
                            <p>We're dedicated to helping students achieve their academic goals through innovative technology and proven learning methods.</p>
                        </div>
                    </div>
                </div>

                <div class="about-footer">
                    <p>© 2026 ReviewHub. All rights reserved.</p>
                    <p class="about-tagline">Empowering Students Through AI-Powered Learning</p>
                    <p style="font-size: 12px; color: var(--text-secondary); margin-top: 12px;">
                        Made with <i class="fas fa-heart" style="color: var(--danger);"></i> for students, by students
                    </p>
                </div>
            </div>
        `;
    }

    switchTab(tabName) {
        this.activeTab = tabName;
        
        // Update active tab button
        document.querySelectorAll('.settings-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        
        // Get content container and apply animation
        const contentContainer = document.querySelector('.settings-content');
        contentContainer.classList.remove('fade-in');
        
        // Force reflow to restart animation
        void contentContainer.offsetWidth;
        
        // Re-render content
        const user = JSON.parse(localStorage.getItem('user'));
        contentContainer.innerHTML = this.renderTabContent(user);
        
        // Add animation class
        contentContainer.classList.add('fade-in');
        
        // Initialize CustomSelect for profile tab
        if (tabName === 'profile') {
            this.initializeGradeLevelSelect(user);
        }
    }

    initializeGradeLevelSelect(user) {
        const container = document.getElementById('gradeLevelSelect');
        if (!container) return;

        // Map numeric grade to grouped format
        const getGroupedGradeLevel = (grade) => {
            if (!grade) return '';
            const gradeNum = parseInt(grade);
            if (gradeNum >= 1 && gradeNum <= 6) return 'Elementary (Grades 1–6)';
            if (gradeNum >= 7 && gradeNum <= 10) return 'Junior High School (Grades 7–10)';
            if (gradeNum >= 11 && gradeNum <= 12) return 'Senior High School (Grades 11–12)';
            return grade; // Return as-is if already grouped or College
        };

        const currentValue = getGroupedGradeLevel(user.grade_level) || '';

        this.gradeLevelSelect = new CustomSelect(container, {
            options: [
                { value: 'Elementary (Grades 1–6)', label: 'Elementary (Grades 1–6)' },
                { value: 'Junior High School (Grades 7–10)', label: 'Junior High School (Grades 7–10)' },
                { value: 'Senior High School (Grades 11–12)', label: 'Senior High School (Grades 11–12)' },
                { value: 'College', label: 'College' }
            ],
            value: currentValue,
            placeholder: 'Select grade level',
            onChange: (value) => {
                document.getElementById('gradeLevelValue').value = value;
            }
        });
    }

    async afterRender() {
        const user = JSON.parse(localStorage.getItem('user'));
        this.initializeGradeLevelSelect(user);
    }

    togglePassword(inputId) {
        const input = document.getElementById(inputId);
        const button = input.nextElementSibling;
        const icon = button.querySelector('i');
        
        if (input.type === 'password') {
            input.type = 'text';
            icon.classList.remove('fa-eye');
            icon.classList.add('fa-eye-slash');
        } else {
            input.type = 'password';
            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
        }
    }

    async updateProfile(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);

        this.app.showLoading();
        try {
            const response = await this.app.apiCall('/api/auth/update-profile', {
                method: 'PUT',
                body: JSON.stringify(data)
            });

            const user = JSON.parse(localStorage.getItem('user'));
            Object.assign(user, data);
            localStorage.setItem('user', JSON.stringify(user));

            this.app.updateUserDisplay();
            this.app.hideLoading();
            this.app.showToast('Profile updated successfully', 'success');
        } catch (error) {
            this.app.hideLoading();
            this.app.showToast('Failed to update profile', 'error');
        }
    }

    async changePassword(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);

        if (data.new_password !== data.confirm_password) {
            this.app.showToast('Passwords do not match', 'error');
            return;
        }

        this.app.showLoading();
        try {
            await this.app.apiCall('/api/auth/change-password', {
                method: 'PUT',
                body: JSON.stringify({
                    current_password: data.current_password,
                    new_password: data.new_password
                })
            });

            this.app.hideLoading();
            this.app.showToast('Password changed successfully', 'success');
            e.target.reset();
        } catch (error) {
            this.app.hideLoading();
            this.app.showToast(error.message || 'Failed to change password', 'error');
        }
    }

    async deleteAccount() {
        const confirmed = confirm(
            'Are you absolutely sure you want to delete your account? This action cannot be undone.'
        );

        if (!confirmed) return;

        const doubleConfirm = prompt('Type "DELETE" to confirm account deletion:');
        if (doubleConfirm !== 'DELETE') {
            this.app.showToast('Account deletion cancelled', 'info');
            return;
        }

        this.app.showLoading();
        try {
            await this.app.apiCall('/api/auth/delete-account', { method: 'DELETE' });
            this.app.hideLoading();
            this.app.showToast('Account deleted', 'success');
            setTimeout(() => this.app.handleLogout(), 1500);
        } catch (error) {
            this.app.hideLoading();
            this.app.showToast('Failed to delete account', 'error');
        }
    }
}
