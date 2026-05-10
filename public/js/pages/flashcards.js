class FlashcardsPage {
    constructor(app) {
        this.app = app;
        this.flashcards = [];
        this.currentIndex = 0;
        this.isFlipped = false;
        this.knownCards = [];
        this.learningCards = [];
        this.starredCards = new Set();
        this.isShuffled = true;
        this.originalOrder = [];
        this.studyStarredOnly = false;
        this.isFullscreen = false;
        this.answeredQuestion = false;
        this.learnIndex = 0;
        this.learnLimit = 5;
        this.learnCards = [];
        this.reviewers = [];
        this.filteredReviewers = [];
        this.activities = [];
        this.selectedReviewerId = null;
        this.subjects = [];
        this.reviewerProgress = {};
        this.subjectColors = [
            '#2D5F3F', '#7CB342', '#0EA5E9', '#8B5CF6', 
            '#EC4899', '#F59E0B', '#10B981', '#6366F1',
            '#14B8A6', '#F97316', '#06B6D4', '#A855F7'
        ];
        this.activeMainTab = 'reviewers';
        this.currentPage = 1;
        this.itemsPerPage = 20;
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

    switchMainTab(tab) {
        this.activeMainTab = tab;
        
        // Update tab button styles
        const reviewersBtn = document.getElementById('reviewersTabBtn');
        const quickStudyBtn = document.getElementById('quickStudyTabBtn');
        
        if (tab === 'reviewers') {
            reviewersBtn.style.cssText = 'background: linear-gradient(135deg, #2D5F3F, #7CB342); color: white; border-radius: 50px; padding: 6px 20px; font-weight: 600; font-size: 13px; border: none; cursor: pointer; font-family: "Inter", sans-serif;';
            quickStudyBtn.style.cssText = 'background: white; color: #6B7280; border: 1px solid #E5E7EB; border-radius: 50px; padding: 6px 20px; font-weight: 600; font-size: 13px; cursor: pointer; font-family: "Inter", sans-serif;';
            
            document.getElementById('reviewerListSection').style.display = 'block';
            const quickStudySection = document.getElementById('quickStudySection');
            if (quickStudySection) quickStudySection.style.display = 'none';
        } else if (tab === 'quickStudy') {
            reviewersBtn.style.cssText = 'background: white; color: #6B7280; border: 1px solid #E5E7EB; border-radius: 50px; padding: 6px 20px; font-weight: 600; font-size: 13px; cursor: pointer; font-family: "Inter", sans-serif;';
            quickStudyBtn.style.cssText = 'background: linear-gradient(135deg, #2D5F3F, #7CB342); color: white; border-radius: 50px; padding: 6px 20px; font-weight: 600; font-size: 13px; border: none; cursor: pointer; font-family: "Inter", sans-serif;';
            
            document.getElementById('reviewerListSection').style.display = 'none';
            
            // Create Quick Study section if it doesn't exist
            let quickStudySection = document.getElementById('quickStudySection');
            if (!quickStudySection) {
                quickStudySection = document.createElement('div');
                quickStudySection.id = 'quickStudySection';
                quickStudySection.innerHTML = this.renderQuickStudySection();
                document.querySelector('.flashcard-main').appendChild(quickStudySection);
                
                // Attach event listeners
                this.attachQuickStudyListeners();
            } else {
                quickStudySection.style.display = 'block';
                // Reinitialize Lucide icons when showing existing section
                if (typeof lucide !== 'undefined') {
                    lucide.createIcons();
                }
            }
        }
    }

    formatDate(dateString) {
        return new Date(dateString).toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric', 
            year: 'numeric' 
        });
    }

    renderQuickStudySection() {
        return `
            <div style="padding: 32px 0; max-width: 760px; margin: 0 auto;">
                <!-- Hero Section -->
                <div style="text-align: center; margin-bottom: 28px;">
                    <div style="width: 56px; height: 56px; background: linear-gradient(135deg, #2D5F3F, #7CB342); border-radius: 14px; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px; box-shadow: 0 6px 18px rgba(45, 95, 63, 0.2);">
                        <i data-lucide="zap" style="width: 28px; height: 28px; color: white;"></i>
                    </div>
                    <h2 style="font-size: 22px; font-weight: 700; background: linear-gradient(135deg, #2D5F3F, #7CB342); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin: 0 0 8px 0; font-family: 'Inter', sans-serif;">Quick Study Mode</h2>
                    <p style="font-size: 13px; color: #6B7280; margin: 0 0 6px 0; font-family: 'Inter', sans-serif; max-width: 500px; margin-left: auto; margin-right: auto;">Upload any PDF and instantly generate flashcards powered by AI. Perfect for last-minute study sessions!</p>
                    <p style="font-size: 13px; color: #9CA3AF; margin: 0; font-family: 'Inter', sans-serif;">
                        <i data-lucide="info" style="width: 14px; height: 14px; display: inline-block; vertical-align: middle; margin-right: 4px;"></i>
                        Session-only cards won't be saved to your library
                    </p>
                </div>

                <!-- Upload Zone -->
                <div id="quickUploadZone" style="border: 2px dashed #D1D5DB; border-radius: 14px; padding: 36px 28px; text-align: center; background: linear-gradient(135deg, #FAFAFA 0%, #F9FAFB 100%); cursor: pointer; transition: all 0.3s ease; position: relative; overflow: hidden; margin-bottom: 20px;">
                    <div style="position: relative; z-index: 1;">
                        <div style="width: 44px; height: 44px; background: linear-gradient(135deg, #EF4444, #DC2626); border-radius: 12px; display: flex; align-items: center; justify-content: center; margin: 0 auto 14px; box-shadow: 0 3px 12px rgba(239, 68, 68, 0.2);">
                            <i data-lucide="file-text" style="width: 22px; height: 22px; color: white;"></i>
                        </div>
                        <h3 style="font-size: 15px; font-weight: 600; color: #1A1A2A; margin: 0 0 6px 0; font-family: 'Inter', sans-serif;">Drop your PDF here</h3>
                        <p id="quickUploadSubtext" style="font-size: 12px; color: #6B7280; margin: 0 0 12px 0; font-family: 'Inter', sans-serif;">or click to browse files</p>
                        <div style="display: inline-flex; align-items: center; gap: 6px; background: white; padding: 8px 16px; border-radius: 8px; border: 1px solid #E5E7EB; font-size: 13px; color: #6B7280; font-family: 'Inter', sans-serif;">
                            <i data-lucide="upload" style="width: 16px; height: 16px;"></i>
                            <span>Max file size: 10MB</span>
                        </div>
                    </div>
                    <input type="file" id="quickPdfInput" accept=".pdf" style="display: none;">
                </div>

                <!-- Settings Card -->
                <div style="background: white; border: 1px solid #E5E7EB; border-radius: 12px; padding: 20px; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04); margin-bottom: 20px;">
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 16px;">
                        <div style="width: 32px; height: 32px; background: linear-gradient(135deg, #F1F8F4, #E8F5E9); border-radius: 8px; display: flex; align-items: center; justify-content: center;">
                            <i data-lucide="settings" style="width: 20px; height: 20px; color: #2D5F3F;"></i>
                        </div>
                        <h3 style="font-size: 14px; font-weight: 600; color: #1A1A2A; margin: 0; font-family: 'Inter', sans-serif;">Generation Settings</h3>
                    </div>
                    
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px;">
                        <!-- Card Count -->
                        <div>
                            <label style="display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; color: #374151; margin-bottom: 8px; font-family: 'Inter', sans-serif;">
                                <i data-lucide="layers" style="width: 14px; height: 14px; color: #2D5F3F;"></i>
                                Number of Cards
                            </label>
                            <input type="number" id="quickCardCount" min="1" max="20" value="10" style="width: 100%; border: 1px solid #E5E7EB; border-radius: 8px; padding: 8px 12px; font-size: 13px; font-family: 'Inter', sans-serif; font-weight: 500; color: #1A1A2A; transition: all 0.2s; outline: none;" onfocus="this.style.borderColor='#2D5F3F'; this.style.boxShadow='0 0 0 3px rgba(45, 95, 63, 0.1)'" onblur="this.style.borderColor='#E5E7EB'; this.style.boxShadow='none'">
                            <p style="font-size: 11px; color: #9CA3AF; margin: 4px 0 0 0; font-family: 'Inter', sans-serif;">Min: 1, Max: 20 cards</p>
                        </div>
                        
                        <!-- Difficulty -->
                        <div>
                            <label style="display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; color: #374151; margin-bottom: 8px; font-family: 'Inter', sans-serif;">
                                <i data-lucide="target" style="width: 14px; height: 14px; color: #2D5F3F;"></i>
                                Difficulty Level
                            </label>
                            <select id="quickDifficulty" class="quick-study-select" data-placeholder="Select difficulty">
                                <option value="Easy">Easy</option>
                                <option value="Medium" selected>Medium</option>
                                <option value="Hard">Hard</option>
                            </select>
                            <p style="font-size: 11px; color: #9CA3AF; margin: 4px 0 0 0; font-family: 'Inter', sans-serif;">Adjust complexity level</p>
                        </div>
                    </div>
                    
                    <!-- Generate Button -->
                    <button id="quickGenerateBtn" style="width: 100%; background: linear-gradient(135deg, #2D5F3F, #7CB342); color: white; border: none; padding: 11px 24px; border-radius: 10px; font-size: 13px; font-weight: 600; cursor: pointer; font-family: 'Inter', sans-serif; display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 3px 10px rgba(45, 95, 63, 0.2); transition: all 0.2s;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 16px rgba(45, 95, 63, 0.3)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 12px rgba(45, 95, 63, 0.2)'">
                        <i data-lucide="sparkles" style="width: 20px; height: 20px;"></i>
                        Generate Flashcards with AI
                    </button>
                </div>

                <!-- Features Grid -->
                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px;">
                    <div style="background: linear-gradient(135deg, #F1F8F4, #E8F5E9); border: 1px solid rgba(45, 95, 63, 0.1); border-radius: 10px; padding: 14px; text-align: center;">
                        <div style="width: 36px; height: 36px; background: linear-gradient(135deg, #2D5F3F, #7CB342); border-radius: 9px; display: flex; align-items: center; justify-content: center; margin: 0 auto 8px; box-shadow: 0 3px 8px rgba(45, 95, 63, 0.15);">
                            <i data-lucide="zap" style="width: 18px; height: 18px; color: white;"></i>
                        </div>
                        <h4 style="font-size: 12px; font-weight: 600; color: #1A1A2A; margin: 0 0 4px 0; font-family: 'Inter', sans-serif;">Lightning Fast</h4>
                        <p style="font-size: 11px; color: #6B7280; margin: 0; font-family: 'Inter', sans-serif; line-height: 1.5;">Generate cards in seconds</p>
                    </div>
                    
                    <div style="background: linear-gradient(135deg, #FFFBEB, #FEF3C7); border: 1px solid rgba(245, 158, 11, 0.1); border-radius: 10px; padding: 14px; text-align: center;">
                        <div style="width: 36px; height: 36px; background: linear-gradient(135deg, #F59E0B, #FBBF24); border-radius: 9px; display: flex; align-items: center; justify-content: center; margin: 0 auto 8px; box-shadow: 0 3px 8px rgba(245, 158, 11, 0.15);">
                            <i data-lucide="brain" style="width: 18px; height: 18px; color: white;"></i>
                        </div>
                        <h4 style="font-size: 12px; font-weight: 600; color: #1A1A2A; margin: 0 0 4px 0; font-family: 'Inter', sans-serif;">AI-Powered</h4>
                        <p style="font-size: 11px; color: #6B7280; margin: 0; font-family: 'Inter', sans-serif; line-height: 1.5;">Smart content extraction</p>
                    </div>
                    
                    <div style="background: linear-gradient(135deg, #F5F3FF, #EDE9FE); border: 1px solid rgba(124, 58, 237, 0.1); border-radius: 10px; padding: 14px; text-align: center;">
                        <div style="width: 36px; height: 36px; background: linear-gradient(135deg, #7C3AED, #A78BFA); border-radius: 9px; display: flex; align-items: center; justify-content: center; margin: 0 auto 8px; box-shadow: 0 3px 8px rgba(124, 58, 237, 0.15);">
                            <i data-lucide="shield-check" style="width: 18px; height: 18px; color: white;"></i>
                        </div>
                        <h4 style="font-size: 12px; font-weight: 600; color: #1A1A2A; margin: 0 0 4px 0; font-family: 'Inter', sans-serif;">Privacy First</h4>
                        <p style="font-size: 11px; color: #6B7280; margin: 0; font-family: 'Inter', sans-serif; line-height: 1.5;">No data saved permanently</p>
                    </div>
                </div>
            </div>
        `;
    }

    attachQuickStudyListeners() {
        const uploadZone = document.getElementById('quickUploadZone');
        const fileInput = document.getElementById('quickPdfInput');
        const generateBtn = document.getElementById('quickGenerateBtn');
        
        // Initialize CustomSelect for difficulty dropdown
        const difficultySelect = document.getElementById('quickDifficulty');
        if (difficultySelect && typeof CustomSelectHelper !== 'undefined') {
            CustomSelectHelper.replaceSelect(difficultySelect);
        }
        
        // Reinitialize Lucide icons
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
        
        // Upload zone hover
        uploadZone.addEventListener('mouseenter', () => {
            uploadZone.style.borderColor = '#2D5F3F';
            uploadZone.style.background = 'linear-gradient(135deg, #F1F8F4 0%, #E8F5E9 100%)';
        });
        uploadZone.addEventListener('mouseleave', () => {
            if (!fileInput.files.length) {
                uploadZone.style.borderColor = '#D1D5DB';
                uploadZone.style.background = 'linear-gradient(135deg, #FAFAFA 0%, #F9FAFB 100%)';
            }
        });
        
        // Upload zone click
        uploadZone.addEventListener('click', () => {
            fileInput.click();
        });
        
        // File selection
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                uploadZone.style.border = '3px solid #2D5F3F';
                uploadZone.style.background = 'linear-gradient(135deg, #F1F8F4 0%, #E8F5E9 100%)';
                const subtext = document.getElementById('quickUploadSubtext');
                subtext.innerHTML = `<i data-lucide="check-circle" style="width: 16px; height: 16px; display: inline-block; vertical-align: middle; margin-right: 6px; color: #2D5F3F;"></i><strong style="color: #2D5F3F;">${file.name}</strong>`;
                if (typeof lucide !== 'undefined') {
                    lucide.createIcons();
                }
            }
        });
        
        // Generate button
        generateBtn.addEventListener('click', () => this.handleQuickGenerate());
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

    async handleQuickGenerate() {
        const fileInput = document.getElementById('quickPdfInput');
        const cardCount = parseInt(document.getElementById('quickCardCount').value);
        const difficulty = document.getElementById('quickDifficulty').value;
        
        // Validate
        if (!fileInput.files.length) {
            this.app.showToast('Please select a PDF file first', 'error');
            return;
        }
        
        if (isNaN(cardCount) || cardCount < 1 || cardCount > 20) {
            this.app.showToast('Card count must be between 1 and 20', 'error');
            return;
        }
        
        const file = fileInput.files[0];
        
        this.app.showLoading('Generating flashcards from PDF...');
        
        try {
            // Read file as base64
            const base64 = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => {
                    const dataUrl = reader.result;
                    const base64String = dataUrl.split(',')[1];
                    resolve(base64String);
                };
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
            
            // Call API
            const response = await this.app.apiCall('/api/flashcards/quick-generate-pdf', {
                method: 'POST',
                body: JSON.stringify({
                    pdf: base64,
                    card_count: cardCount,
                    difficulty: difficulty
                })
            });
            
            this.app.hideLoading();
            
            // Hide Quick Study section, show study area
            document.getElementById('quickStudySection').style.display = 'none';
            document.getElementById('flashcardStudyArea').style.display = 'block';
            
            // Set quick session flag
            this.isQuickSession = true;
            
            // Render study area
            document.getElementById('flashcardStudyArea').innerHTML = this.renderStudyArea('Quick PDF Session');
            
            // Map key_concepts to flashcards
            this.flashcards = response.key_concepts.map((concept, index) => ({
                id: -(index + 1),
                type: 'term',
                term: concept.term,
                definition: concept.definition
            }));
            
            this.originalOrder = [...this.flashcards];
            
            // Shuffle if enabled
            if (this.isShuffled) {
                this.shuffleArray(this.flashcards);
            }
            
            // Reset state
            this.currentIndex = 0;
            this.knownCards = [];
            this.learningCards = [];
            
            // Show flashcard UI
            document.getElementById('flashcardSection').style.display = 'block';
            document.getElementById('modeTabs').style.display = 'flex';
            
            // Update card count badge
            const badge = document.getElementById('cardCountBadge');
            badge.textContent = `${this.flashcards.length} cards`;
            badge.style.display = 'inline-block';
            
            // Show card
            this.showCard();
            
            // Reinitialize Lucide icons
            if (typeof lucide !== 'undefined') {
                lucide.createIcons();
            }
            
            this.app.showToast('Quick session loaded — cards won\'t be saved', 'success');
            
        } catch (error) {
            this.app.hideLoading();
            this.app.showToast(error.message || 'Failed to generate flashcards', 'error');
        }
    }

    renderReviewerListSection() {
        const totalFlashcards = this.totalStats?.total || 0;
        const totalStarred = this.totalStats?.starred || 0;
        const lastReviewerId = localStorage.getItem('selectedReviewerId');
        const lastReviewer = this.reviewers.find(r => r.id == lastReviewerId);
        
        // Calculate Most Studied Subject
        const subjectStudyCount = {};
        this.reviewers.forEach(r => {
            const lastStudied = localStorage.getItem(`lastStudied_${r.id}`);
            if (lastStudied) {
                subjectStudyCount[r.subject] = (subjectStudyCount[r.subject] || 0) + 1;
            }
        });
        
        let mostStudiedSubject = null;
        let maxCount = 0;
        for (const [subject, count] of Object.entries(subjectStudyCount)) {
            if (count > maxCount) {
                maxCount = count;
                mostStudiedSubject = subject;
            }
        }
        
        // Calculate Due for Review count
        const threeDaysAgo = new Date();
        threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
        
        let dueCount = 0;
        this.reviewers.forEach(r => {
            const lastStudied = localStorage.getItem(`lastStudied_${r.id}`);
            if (!lastStudied || new Date(lastStudied) < threeDaysAgo) {
                dueCount++;
            }
        });
        
        return `
            <div style="padding: 14px 0 8px 0; display: flex; justify-content: space-between; align-items: center; gap: 16px;">
                <div style="display: flex; align-items: baseline; gap: 10px;">
                    <h1 style="font-size: 18px; font-weight: 700; color: #1A1A2A; margin: 0; font-family: 'Inter', sans-serif;">Flashcards</h1>
                    <span style="color: #D1D5DB; font-size: 12px;">•</span>
                    <span style="font-size: 11px; color: #6B7280; font-family: 'Inter', sans-serif;">${this.reviewers.length} reviewer${this.reviewers.length !== 1 ? 's' : ''}</span>
                </div>
                <div style="display: flex; align-items: center; gap: 10px; flex: 1; justify-content: center;">
                    <!-- Total Cards -->
                    <span style="background: linear-gradient(135deg, #F1F8F4 0%, #FFFFFF 100%); border: 1px solid #E5E7EB; padding: 6px 14px; border-radius: 8px; font-size: 12px; font-weight: 600; color: #1A1A2A; font-family: 'Inter', sans-serif; display: flex; align-items: center; gap: 6px; transition: all 0.2s;" onmouseover="this.style.borderColor='#7CB342'; this.style.transform='translateY(-2px)'; this.style.boxShadow='0 4px 12px rgba(45, 95, 63, 0.1)'" onmouseout="this.style.borderColor='#E5E7EB'; this.style.transform='translateY(0)'; this.style.boxShadow='none'">
                        <i data-lucide="layers" style="width: 16px; height: 16px; color: #2D5F3F;"></i>
                        ${totalFlashcards} total cards
                    </span>
                    
                    <!-- Stars -->
                    <span style="background: linear-gradient(135deg, #FFFBEB 0%, #FFFFFF 100%); border: 1px solid #E5E7EB; padding: 6px 14px; border-radius: 8px; font-size: 12px; font-weight: 600; color: #1A1A2A; font-family: 'Inter', sans-serif; display: flex; align-items: center; gap: 6px; transition: all 0.2s;" onmouseover="this.style.borderColor='#F59E0B'; this.style.transform='translateY(-2px)'; this.style.boxShadow='0 4px 12px rgba(245, 158, 11, 0.1)'" onmouseout="this.style.borderColor='#E5E7EB'; this.style.transform='translateY(0)'; this.style.boxShadow='none'">
                        <i data-lucide="star" style="width: 16px; height: 16px; color: #F59E0B;"></i>
                        ${totalStarred} stars
                    </span>
                    
                    ${mostStudiedSubject ? `
                    <!-- Most Studied Subject -->
                    <span style="background: linear-gradient(135deg, #F5F3FF 0%, #FFFFFF 100%); border: 1px solid #E5E7EB; padding: 6px 14px; border-radius: 8px; font-size: 12px; font-weight: 600; color: #1A1A2A; font-family: 'Inter', sans-serif; display: flex; align-items: center; gap: 6px; transition: all 0.2s;" onmouseover="this.style.borderColor='#7C3AED'; this.style.transform='translateY(-2px)'; this.style.boxShadow='0 4px 12px rgba(124, 58, 237, 0.1)'" onmouseout="this.style.borderColor='#E5E7EB'; this.style.transform='translateY(0)'; this.style.boxShadow='none'">
                        <i data-lucide="trending-up" style="width: 16px; height: 16px; color: #7C3AED;"></i>
                        Top: ${mostStudiedSubject.length > 10 ? mostStudiedSubject.substring(0, 10) + '...' : mostStudiedSubject}
                    </span>
                    ` : ''}
                    
                    ${dueCount > 0 ? `
                    <!-- Due for Review -->
                    <span style="background: linear-gradient(135deg, #FEF3C7 0%, #FFFFFF 100%); border: 1px solid #E5E7EB; padding: 6px 14px; border-radius: 8px; font-size: 12px; font-weight: 600; color: #1A1A2A; font-family: 'Inter', sans-serif; display: flex; align-items: center; gap: 6px; transition: all 0.2s;" onmouseover="this.style.borderColor='#D97706'; this.style.transform='translateY(-2px)'; this.style.boxShadow='0 4px 12px rgba(217, 119, 6, 0.1)'" onmouseout="this.style.borderColor='#E5E7EB'; this.style.transform='translateY(0)'; this.style.boxShadow='none'">
                        <i data-lucide="clock" style="width: 16px; height: 16px; color: #D97706;"></i>
                        ${dueCount} due
                    </span>
                    ` : `
                    <!-- All Caught Up -->
                    <span style="background: linear-gradient(135deg, #F1F8F4 0%, #FFFFFF 100%); border: 1px solid #E5E7EB; padding: 6px 14px; border-radius: 8px; font-size: 12px; font-weight: 600; color: #2D5F3F; font-family: 'Inter', sans-serif; display: flex; align-items: center; gap: 6px; transition: all 0.2s;" onmouseover="this.style.borderColor='#7CB342'; this.style.transform='translateY(-2px)'; this.style.boxShadow='0 4px 12px rgba(45, 95, 63, 0.1)'" onmouseout="this.style.borderColor='#E5E7EB'; this.style.transform='translateY(0)'; this.style.boxShadow='none'">
                        <i data-lucide="check-circle" style="width: 16px; height: 16px; color: #2D5F3F;"></i>
                        All caught up!
                    </span>
                    `}
                    
                    ${lastReviewer ? `
                        <button onclick="flashcardsPage.selectReviewer(${lastReviewer.id}, '${lastReviewer.title.replace(/'/g, "\\'")}')"; style="background: linear-gradient(135deg, #2D5F3F, #7CB342); color: white; border: none; padding: 6px 16px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; font-family: 'Inter', sans-serif; display: flex; align-items: center; gap: 6px; box-shadow: 0 2px 8px rgba(45, 95, 63, 0.2); transition: all 0.2s;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 4px 12px rgba(45, 95, 63, 0.3)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 2px 8px rgba(45, 95, 63, 0.2)'">
                            <i data-lucide="play" style="width: 14px; height: 14px;"></i> Continue
                        </button>
                    ` : ''}
                </div>
                <div style="position: relative; width: 220px;">
                    <i class="fas fa-search" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #6B7280; font-size: 12px; pointer-events: none;"></i>
                    <input type="text" id="fcSearchInput" placeholder="Search reviewers..." oninput="flashcardsPage.handleSearch(this.value)" style="width: 100%; height: 30px; padding: 6px 12px 6px 30px; border: 1px solid #E5E7EB; border-radius: 8px; font-size: 12px; font-family: 'Inter', sans-serif; color: #1A1A2A; background: white; transition: all 0.2s ease; box-sizing: border-box;" onfocus="this.style.borderColor='#2D5F3F'; this.style.boxShadow='0 0 0 3px rgba(45, 95, 63, 0.1)'" onblur="this.style.borderColor='#E5E7EB'; this.style.boxShadow='none'">
                </div>
            </div>
            <div style="padding: 16px 0; border-bottom: 1px solid #E5E7EB; margin-bottom: 0;"></div>
            <div id="reviewerListContainer">
                ${this.renderReviewerList()}
            </div>
        `;
    }

    renderReviewerList() {
        const searchInput = document.getElementById('fcSearchInput');
        const hasSearch = searchInput && searchInput.value.trim();
        
        if (this.filteredReviewers.length === 0) {
            if (hasSearch) {
                return `
                    <div style="text-align: center; padding: 80px 20px;">
                        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" style="margin: 0 auto 16px; opacity: 0.3;">
                            <circle cx="11" cy="11" r="8" stroke="#6B7280" stroke-width="2"/>
                            <path d="M21 21l-4.35-4.35" stroke="#6B7280" stroke-width="2" stroke-linecap="round"/>
                        </svg>
                        <h3 style="font-size: 18px; font-weight: 600; color: #1A1A2A; margin: 0 0 8px 0;">No reviewers match your search</h3>
                        <p style="font-size: 14px; color: #6B7280; margin: 0;">Try adjusting your search terms</p>
                    </div>
                `;
            }
            
            return `
                <div style="text-align: center; padding: 80px 20px;">
                    <svg width="80" height="80" viewBox="0 0 24 24" fill="none" style="margin: 0 auto 20px;">
                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" stroke="#7CB342" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" stroke="#2D5F3F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                    <h3 style="font-size: 18px; font-weight: 600; color: #1A1A2A; margin: 0 0 8px 0;">No reviewers yet</h3>
                    <p style="font-size: 14px; color: #6B7280; margin: 0 0 24px 0;">Go to Library to create your first reviewer</p>
                    <button onclick="app.loadPage('library')" style="background: linear-gradient(135deg, #2D5F3F, #7CB342); color: white; border: none; padding: 10px 20px; border-radius: 50px; font-size: 14px; font-weight: 600; cursor: pointer; font-family: 'Inter', sans-serif;">
                        <i class="fas fa-book"></i> Go to Library
                    </button>
                </div>
            `;
        }
        
        // Pagination
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const paginatedReviewers = this.filteredReviewers.slice(startIndex, endIndex);
        
        const reviewerCards = paginatedReviewers.map(r => {
            const cardCount = r.flashcard_count || 0;
            const progress = this.reviewerProgress[r.id] || { known: 0, learning: 0, total: cardCount };
            const lastStudied = localStorage.getItem(`lastStudied_${r.id}`);
            
            let progressHTML = '';
            if (cardCount > 0 && progress.total > 0) {
                const knownPercent = (progress.known / progress.total) * 100;
                const learningPercent = (progress.learning / progress.total) * 100;
                const notStartedPercent = 100 - knownPercent - learningPercent;
                
                progressHTML = `
                    <div style="width: 100%; height: 4px; background: #E5E7EB; border-radius: 2px; overflow: hidden; display: flex; margin-top: 8px;">
                        <div style="width: ${knownPercent}%; background: #7CB342; height: 100%;"></div>
                        <div style="width: ${learningPercent}%; background: #F59E0B; height: 100%;"></div>
                        <div style="width: ${notStartedPercent}%; background: #E5E7EB; height: 100%;"></div>
                    </div>
                `;
            }
            
            return `
                <div class="fc-reviewer-list-item ${this.selectedReviewerId == r.id ? 'active' : ''}" onclick="flashcardsPage.selectReviewer(${r.id}, '${r.title.replace(/'/g, "\\'")}')"> 
                    <div style="flex: 1; min-width: 0;">
                        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
                            <div style="font-size: 13px; font-weight: 600; color: #1A1A2A; font-family: 'Inter', sans-serif; cursor: pointer;">
                                ${r.title}
                            </div>
                            <span style="background: #F1F8F4; color: #2D5F3F; font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 50px; border: 1px solid #E5E7EB;">
                                ${cardCount > 0 ? `${cardCount} card${cardCount !== 1 ? 's' : ''}` : 'No cards yet'}
                            </span>
                        </div>
                        <div style="font-size: 12px; color: #6B7280; display: flex; gap: 12px; align-items: center;">
                            <span style="display: inline-flex; align-items: center; gap: 6px;">
                                <span style="width: 6px; height: 6px; border-radius: 50%; background: ${this.getSubjectColor(r.subject)};"></span>
                                ${r.subject}
                            </span>
                            <span>•</span>
                            <span>${r.grade_level}</span>
                            ${lastStudied ? `
                                <span>•</span>
                                <span style="color: #9CA3AF;">Last studied ${this.formatTimeAgo(lastStudied)}</span>
                            ` : ''}
                        </div>
                        ${progressHTML}
                    </div>
                    <span class="fc-reviewer-badge fc-badge-${r.difficulty.toLowerCase()}">
                        ${r.difficulty}
                    </span>
                    <span style="font-size: 11px; color: #6B7280; margin-right: 10px; min-width: 70px; text-align: right;">${this.formatDate(r.created_at)}</span>
                    <button onclick="event.stopPropagation(); flashcardsPage.selectReviewer(${r.id}, '${r.title.replace(/'/g, "\\'")}')"; style="background: linear-gradient(135deg, #2D5F3F, #7CB342); color: white; border: none; padding: 5px 12px; border-radius: 50px; font-size: 11px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 6px; font-family: 'Inter', sans-serif;">
                        Study <i class="fas fa-arrow-right"></i>
                    </button>
                </div>
            `;
        }).join('');
        
        return reviewerCards + this.renderPagination();
    }

    handleSearch(query) {
        this.filteredReviewers = this.reviewers.filter(r => 
            r.title.toLowerCase().includes(query.toLowerCase()) ||
            r.subject.toLowerCase().includes(query.toLowerCase())
        );
        this.currentPage = 1;
        document.getElementById('reviewerListContainer').innerHTML = this.renderReviewerList();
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
            <style>
                .fc-pagination-container {
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    gap: 8px;
                    padding: 24px 0;
                    margin-top: 16px;
                    border-top: 1px solid #E5E7EB;
                }
                .fc-pagination-btn {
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
                .fc-pagination-btn:hover:not(:disabled) {
                    background: #F1F8F4;
                    border-color: #2D5F3F;
                    color: #2D5F3F;
                }
                .fc-pagination-btn:disabled {
                    opacity: 0.4;
                    cursor: not-allowed;
                }
                .fc-pagination-btn.active {
                    background: linear-gradient(135deg, #2D5F3F 0%, #7CB342 100%);
                    color: white;
                    border-color: transparent;
                }
                .fc-pagination-info {
                    font-size: 13px;
                    color: #6B7280;
                    font-family: 'Inter', sans-serif;
                    padding: 0 12px;
                }
            </style>
            <div class="fc-pagination-container">
                <button class="fc-pagination-btn" onclick="flashcardsPage.goToPage(${this.currentPage - 1})" ${this.currentPage === 1 ? 'disabled' : ''}>
                    <i class="fas fa-chevron-left"></i> Previous
                </button>
                
                ${pages.map(page => {
                    if (page === '...') {
                        return `<span class="fc-pagination-info">...</span>`;
                    }
                    return `
                        <button class="fc-pagination-btn ${page === this.currentPage ? 'active' : ''}" 
                            onclick="flashcardsPage.goToPage(${page})">
                            ${page}
                        </button>
                    `;
                }).join('')}
                
                <button class="fc-pagination-btn" onclick="flashcardsPage.goToPage(${this.currentPage + 1})" ${this.currentPage === totalPages ? 'disabled' : ''}>
                    Next <i class="fas fa-chevron-right"></i>
                </button>
                
                <span class="fc-pagination-info" style="margin-left: 8px; border-left: 1px solid #E5E7EB; padding-left: 16px;">
                    ${startItem}-${endItem} of ${this.filteredReviewers.length}
                </span>
            </div>
        `;
    }
    
    goToPage(page) {
        const totalPages = Math.ceil(this.filteredReviewers.length / this.itemsPerPage);
        if (page < 1 || page > totalPages) return;
        
        this.currentPage = page;
        document.getElementById('reviewerListContainer').innerHTML = this.renderReviewerList();
        
        // Scroll to top of reviewer list
        const reviewerListSection = document.getElementById('reviewerListSection');
        if (reviewerListSection) {
            reviewerListSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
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
            'flashcards_generated': '🎴',
            'flashcards_studied': '📚'
        };

        return `
            <div style="display: flex; flex-direction: column;">
                ${displayedActivities.map(a => `
                    <div class="activity-item" style="padding: 12px 0; border-bottom: 1px solid #F3F4F6; position: relative; padding-left: 20px;">
                        <div style="font-size: 13px; font-weight: 600; color: #1A1A2A; margin-bottom: 3px; cursor: ${a.reviewer_id ? 'pointer' : 'default'}; font-family: 'Inter', sans-serif;" ${a.reviewer_id ? `onclick="flashcardsPage.selectReviewer(${a.reviewer_id}, '${a.title.replace(/'/g, "\\'")}')"`  : ''}>
                            ${actionIcons[a.action_type] || '📌'} ${a.title}
                        </div>
                        <div style="font-size: 12px; color: #6B7280; font-style: italic; margin: 0 0 4px 0; line-height: 1.4;">${a.description}</div>
                        <div style="font-size: 11px; color: #9CA3AF;">${this.formatTimeAgo(a.created_at)}</div>
                    </div>
                `).join('')}
            </div>
            ${this.renderActivityStats()}
        `;
    }

    renderActivityStats() {
        const uniqueSubjects = [...new Set(this.reviewers.map(r => r.subject))].length;
        const latestReviewer = this.reviewers[0];
        const latestTitle = latestReviewer ? (latestReviewer.title.length > 20 ? latestReviewer.title.substring(0, 20) + '...' : latestReviewer.title) : 'None';

        return `
            <div class="activity-stats">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <span style="font-size: 10px; color: #6B7280; font-family: 'Inter', sans-serif;">Total Reviewers</span>
                    <span style="font-size: 13px; font-weight: 700; color: #1A1A2A; font-family: 'Inter', sans-serif;">${this.reviewers.length}</span>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <span style="font-size: 10px; color: #6B7280; font-family: 'Inter', sans-serif;">Subjects Covered</span>
                    <span style="font-size: 13px; font-weight: 700; color: #1A1A2A; font-family: 'Inter', sans-serif;">${uniqueSubjects}</span>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 10px; color: #6B7280; font-family: 'Inter', sans-serif;">Latest</span>
                    <span style="font-size: 11px; font-weight: 600; color: #1A1A2A; font-family: 'Inter', sans-serif;">${latestTitle}</span>
                </div>
            </div>
        `;
    }

    async selectReviewer(id, title) {
        this.selectedReviewerId = id;
        localStorage.setItem('selectedReviewerId', id);
        localStorage.setItem(`lastStudied_${id}`, new Date().toISOString());
        
        // Log activity
        await this.app.apiCall('/api/reviewers/activity', {
            method: 'POST',
            body: JSON.stringify({
                reviewer_id: id,
                action_type: 'flashcards_studied',
                title: title,
                description: `Started studying flashcards for ${title}`
            })
        }).catch(err => console.error('Failed to log activity:', err));
        
        // Refresh activities
        const activities = await this.app.apiCall('/api/reviewers/activity').catch(() => []);
        this.activities = activities;
        
        // Update activity panel
        const activityPanel = document.querySelector('.flashcard-right-panel');
        if (activityPanel) {
            activityPanel.innerHTML = `
                <div class="activity-header" style="padding-bottom: 12px; margin-bottom: 16px; border-bottom: 1px solid #E5E7EB;">
                    <span style="font-size: 14px; font-weight: 600; color: #1A1A2A; font-family: 'Inter', sans-serif;">Recent Activity</span>
                </div>
                ${this.renderActivityPanel()}
            `;
        }
        
        // Update active state in list
        document.querySelectorAll('.fc-reviewer-list-item').forEach(item => {
            item.classList.remove('active');
        });
        const activeItem = Array.from(document.querySelectorAll('.fc-reviewer-list-item')).find(item => 
            item.onclick && item.onclick.toString().includes(`selectReviewer(${id}`)  
        );
        if (activeItem) activeItem.classList.add('active');
        
        // Hide reviewer list, show study area
        document.getElementById('reviewerListSection').style.display = 'none';
        document.getElementById('flashcardStudyArea').style.display = 'block';
        
        // Render study area content
        document.getElementById('flashcardStudyArea').innerHTML = this.renderStudyArea(title);
        
        // Load flashcards
        await this.loadFlashcards(id);
        
        // Reinitialize Lucide icons
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    }

    backToReviewers() {
        if (this.isQuickSession) {
            this.isQuickSession = false;
            document.getElementById('flashcardStudyArea').style.display = 'none';
            const quickStudySection = document.getElementById('quickStudySection');
            if (quickStudySection) quickStudySection.style.display = 'block';
            this.switchMainTab('quickStudy');
        } else {
            this.selectedReviewerId = null;
            localStorage.removeItem('selectedReviewerId');

            document.getElementById('flashcardStudyArea').style.display = 'none';

            const listSection = document.getElementById('reviewerListSection');
            listSection.style.display = 'block';
            listSection.innerHTML = this.renderReviewerListSection();

            const rightPanel = document.querySelector('.flashcard-right-panel');
            rightPanel.innerHTML = `
                <div class="activity-header" style="padding-bottom: 12px; margin-bottom: 16px; border-bottom: 1px solid #E5E7EB;">
                    <span style="font-size: 14px; font-weight: 600; color: #1A1A2A; font-family: 'Inter', sans-serif;">Recent Activity</span>
                </div>
                ${this.renderActivityPanel()}
            `;

            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
    }

    renderStudyArea(title) {
        return `
            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 20px; padding: 20px 0 10px 0;">
                <button onclick="flashcardsPage.backToReviewers()" style="background: none; border: 1px solid #E5E7EB; color: #6B7280; padding: 6px 14px; border-radius: 8px; font-size: 13px; cursor: pointer; display: flex; align-items: center; gap: 6px; font-family: 'Inter', sans-serif; transition: all 0.2s;" onmouseover="this.style.borderColor='#2D5F3F'; this.style.color='#2D5F3F'" onmouseout="this.style.borderColor='#E5E7EB'; this.style.color='#6B7280'">
                    <i class="fas fa-arrow-left"></i> Back to Reviewers
                </button>
                <h2 id="selectedReviewerTitle" style="font-size: 18px; font-weight: 700; color: #1A1A2A; margin: 0; font-family: 'Inter', sans-serif;">${title}</h2>
                <span id="cardCountBadge" style="background: #F1F8F4; color: #2D5F3F; font-size: 12px; font-weight: 600; padding: 3px 10px; border-radius: 50px; border: 1px solid #E5E7EB; margin-left: auto; display: none;">0 cards</span>
                <button id="generateBtn" onclick="flashcardsPage.generateFlashcards()" style="display: none; background: linear-gradient(135deg, #2D5F3F, #7CB342); color: white; border: none; padding: 8px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; font-family: 'Inter', sans-serif;">
                    <i class="fas fa-layer-group"></i> Generate Flashcards
                </button>
                <button id="deleteFlashcardsBtn" onclick="flashcardsPage.deleteFlashcards()" style="display: none; background: white; color: #DC2626; border: 1px solid #FCA5A5; padding: 8px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; font-family: 'Inter', sans-serif; transition: all 0.2s;" onmouseover="this.style.background='#FEF2F2'" onmouseout="this.style.background='white'">
                    <i class="fas fa-trash"></i> Delete Flashcards
                </button>
            </div>
            
            <div class="mode-tabs" id="modeTabs" style="display: none; gap: 8px; margin-bottom: 16px;">
                <style>
                    .mode-tab.active {
                        background: linear-gradient(135deg, #2D5F3F, #7CB342) !important;
                        color: white !important;
                        border-color: transparent !important;
                    }
                </style>
                <button class="mode-tab active" data-mode="flashcards" onclick="flashcardsPage.handleFlashcardsTab()" style="display: flex; align-items: center; line-height: 1; padding: 8px 20px; border-radius: 50px; font-size: 13px; font-weight: 600; font-family: 'Inter'; cursor: pointer; transition: all 0.2s; background: white; border: 1px solid #E5E7EB; color: #6B7280;"><i class="fas fa-layer-group" style="margin-right: 6px; font-size: 13px;"></i> Flashcards</button>
                <button class="mode-tab" data-mode="learn" onclick="flashcardsPage.handleLearnTab()" style="display: flex; align-items: center; line-height: 1; padding: 8px 20px; border-radius: 50px; font-size: 13px; font-weight: 600; font-family: 'Inter'; cursor: pointer; transition: all 0.2s; background: white; border: 1px solid #E5E7EB; color: #6B7280;"><i class="fas fa-brain" style="margin-right: 6px; font-size: 13px;"></i> Learn</button>
                <button class="mode-tab" data-mode="test" onclick="flashcardsPage.handleTestTab()" style="display: flex; align-items: center; line-height: 1; padding: 8px 20px; border-radius: 50px; font-size: 13px; font-weight: 600; font-family: 'Inter'; cursor: pointer; transition: all 0.2s; background: white; border: 1px solid #E5E7EB; color: #6B7280;"><i class="fas fa-file-alt" style="margin-right: 6px; font-size: 13px;"></i> Test</button>
                <button class="mode-tab" data-mode="spaced" onclick="flashcardsPage.handleSpacedRepetitionTab()" style="display: flex; align-items: center; line-height: 1; padding: 8px 20px; border-radius: 50px; font-size: 13px; font-weight: 600; font-family: 'Inter'; cursor: pointer; transition: all 0.2s; background: white; border: 1px solid #E5E7EB; color: #6B7280;"><i class="fas fa-redo" style="margin-right: 6px; font-size: 13px;"></i> Spaced Repetition</button>
            </div>

            <div id="flashcardSection" style="display: none;">
                <div class="flashcard" id="flashcard">
                    <div class="card-face card-front">
                        <div class="card-top-row">
                            <span class="card-type-label" id="frontLabel">TERM</span>
                            <div class="card-top-actions">
                                <button id="starBtn" class="icon-btn" onclick="flashcardsPage.toggleStar()"><i data-lucide="star" style="width: 18px; height: 18px;"></i></button>
                                <button class="icon-btn" style="cursor: default;"><i data-lucide="volume-2" style="width: 16px; height: 16px;"></i></button>
                            </div>
                        </div>
                        <div class="card-center" id="cardFrontContent"></div>
                        <div id="flipHint" style="text-align: center; font-size: 11px; color: #9CA3AF; padding-bottom: 8px;">Click to flip</div>
                        <div class="card-progress-bar">
                            <div class="card-progress-fill" id="progressFill"></div>
                        </div>
                    </div>
                    <div class="card-face card-back">
                        <div class="card-top-row">
                            <span class="card-type-label card-type-definition" id="backLabel">DEFINITION</span>
                            <div class="card-top-actions">
                                <button id="starBtnBack" class="icon-btn" onclick="flashcardsPage.toggleStar()"><i data-lucide="star" style="width: 18px; height: 18px;"></i></button>
                                <button class="icon-btn" style="cursor: default;"><i data-lucide="volume-2" style="width: 16px; height: 16px;"></i></button>
                            </div>
                        </div>
                        <div class="card-center" id="cardBackContent"></div>
                        <div class="card-progress-bar">
                            <div class="card-progress-fill" id="progressFillBack"></div>
                        </div>
                    </div>
                </div>

                <div class="mark-buttons-row" style="display: flex; gap: 12px; justify-content: center; margin: 16px 0;">
                    <button class="btn-mark-learning" onclick="flashcardsPage.markLearning()" style="background: #FEF3C7; color: #D97706; border: 2px solid #F59E0B; padding: 8px 20px; border-radius: 50px; font-size: 13px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 6px;">
                        <i class="fas fa-clock"></i> Still Learning
                    </button>
                    <button class="btn-mark-known" onclick="flashcardsPage.markKnown()" style="background: #F1F8F4; color: #2D5F3F; border: 2px solid #7CB342; padding: 8px 20px; border-radius: 50px; font-size: 13px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 6px;">
                        <i class="fas fa-check"></i> Mark as Known
                    </button>
                </div>

                <!-- Session Progress Strip -->
                <div id="sessionProgressStrip" style="display: flex; justify-content: center; gap: 4px; margin: 16px 0; flex-wrap: wrap; max-width: 860px; margin-left: auto; margin-right: auto;"></div>

                <!-- Keyboard Shortcuts Panel -->
                <div style="background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 8px; padding: 12px 20px; max-width: 860px; margin: 16px auto 0; display: flex; justify-content: center; gap: 24px; flex-wrap: wrap;">
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <kbd style="background: white; border: 1px solid #D1D5DB; border-radius: 4px; padding: 2px 8px; font-size: 11px; font-family: monospace; font-weight: 600; color: #374151;">Space</kbd>
                        <span style="font-size: 12px; color: #6B7280;">Flip</span>
                    </div>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <kbd style="background: white; border: 1px solid #D1D5DB; border-radius: 4px; padding: 2px 8px; font-size: 11px; font-family: monospace; font-weight: 600; color: #374151;">→</kbd>
                        <span style="font-size: 12px; color: #6B7280;">Next</span>
                    </div>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <kbd style="background: white; border: 1px solid #D1D5DB; border-radius: 4px; padding: 2px 8px; font-size: 11px; font-family: monospace; font-weight: 600; color: #374151;">←</kbd>
                        <span style="font-size: 12px; color: #6B7280;">Previous</span>
                    </div>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <kbd style="background: white; border: 1px solid #D1D5DB; border-radius: 4px; padding: 2px 8px; font-size: 11px; font-family: monospace; font-weight: 600; color: #374151;">S</kbd>
                        <span style="font-size: 12px; color: #6B7280;">Star</span>
                    </div>
                </div>

                <div class="flashcard-bottom-controls" style="position: relative; margin-top: 16px;">
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <button class="control-btn" id="prevBtn" onclick="flashcardsPage.prevCard()">
                            <i data-lucide="chevron-left" style="width: 16px; height: 16px;"></i> Previous
                        </button>
                        <button class="control-btn toggle-btn" id="starredToggleBtn" onclick="flashcardsPage.toggleStarredOnly()">
                            <i data-lucide="star" style="width: 14px; height: 14px;"></i> Study starred only
                        </button>
                    </div>
                    <div class="card-counter" id="cardCounter" style="position: absolute; left: 50%; transform: translateX(-50%);">1 / 0</div>
                    <div style="display: flex; align-items: center; gap: 8px; margin-left: auto;">
                        <button class="control-btn" id="nextBtn" onclick="flashcardsPage.nextCard()">
                            Next <i data-lucide="chevron-right" style="width: 16px; height: 16px;"></i>
                        </button>
                        <div class="icon-controls">
                            <button class="icon-control-btn" id="shuffleBtn" onclick="flashcardsPage.toggleShuffle()" title="Shuffle">
                                <i data-lucide="shuffle" style="width: 16px; height: 16px;"></i>
                            </button>
                            <button class="icon-control-btn" id="fullscreenBtn" onclick="flashcardsPage.toggleFullscreen()" title="Fullscreen">
                                <i data-lucide="maximize" style="width: 16px; height: 16px;"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div id="learnMode" style="display: none;">
                <div style="max-width: 860px; margin: 0 auto 16px; display: flex; justify-content: space-between; align-items: center; background: white; border: 1px solid #E5E7EB; border-radius: 12px; padding: 12px 20px;">
                    <span style="font-size: 14px; font-weight: 600; color: #374151;">Cards to study:</span>
                    <div style="display: flex; gap: 12px; align-items: center;">
                        <input type="number" id="learnLimitInput" min="1" value="5" style="width: 80px; padding: 8px 12px; border: 2px solid #E5E7EB; border-radius: 8px; font-size: 14px; font-weight: 600; font-family: 'Inter'; text-align: center;" />
                        <button onclick="flashcardsPage.applyLearnLimit()" style="padding: 8px 20px; background: linear-gradient(135deg, #2D5F3F, #7CB342); color: white; border: none; border-radius: 50px; font-size: 13px; font-weight: 600; cursor: pointer; font-family: 'Inter';">Apply</button>
                    </div>
                </div>
                <div class="learn-card" style="background: white; border: 1px solid #E5E7EB; border-radius: 16px; padding: 32px; max-width: 860px; margin: 0 auto 24px; box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);">
                    <div style="text-align: center; margin-bottom: 24px;">
                        <span class="card-type-label" style="background: #EDE9FE; color: #7C3AED;">LEARN MODE</span>
                    </div>
                    <div id="learnQuestion" style="font-size: 24px; font-weight: 600; color: #1A1A2A; text-align: center; margin-bottom: 32px; line-height: 1.4;"></div>
                    <div style="max-width: 500px; margin: 0 auto;">
                        <input type="text" id="learnInput" placeholder="Type the term..." style="width: 100%; padding: 14px 20px; border: 2px solid #E5E7EB; border-radius: 12px; font-size: 16px; font-family: 'Inter'; margin-bottom: 16px;" />
                        <button id="learnCheckBtn" onclick="flashcardsPage.checkLearnAnswer()" style="width: 100%; padding: 14px; background: linear-gradient(135deg, #2D5F3F, #7CB342); color: white; border: none; border-radius: 50px; font-size: 16px; font-weight: 600; cursor: pointer; font-family: 'Inter';">
                            Check Answer
                        </button>
                    </div>
                    <div id="learnFeedback" style="margin-top: 24px; text-align: center; font-size: 16px; font-weight: 600; display: none;"></div>
                    <div style="text-align: center; margin-top: 16px;">
                        <span id="learnCounter" style="font-size: 14px; color: #6B7280; font-weight: 600;"></span>
                    </div>
                </div>
            </div>

            <div id="sessionComplete" style="display: none;">
                <div class="completion-card-new">
                    <div class="trophy-icon"><i data-lucide="trophy" style="width: 64px; height: 64px;"></i></div>
                    <h2 style="font-size: 22px; font-weight: 700; color: #1A1A2A; margin-bottom: 20px;">Session Complete!</h2>
                    <div class="session-stats-grid">
                        <div class="stat-box">
                            <div class="stat-value" id="knownCount" style="font-size: 24px; font-weight: 700; color: #2D5F3F;">0</div>
                            <div class="stat-label" style="font-size: 12px; color: #6B7280; text-transform: uppercase;">Known</div>
                        </div>
                        <div class="stat-box">
                            <div class="stat-value" id="learningCount" style="font-size: 24px; font-weight: 700; color: #2D5F3F;">0</div>
                            <div class="stat-label" style="font-size: 12px; color: #6B7280; text-transform: uppercase;">Still Learning</div>
                        </div>
                        <div class="stat-box">
                            <div class="stat-value" id="totalCount" style="font-size: 24px; font-weight: 700; color: #2D5F3F;">0</div>
                            <div class="stat-label" style="font-size: 12px; color: #6B7280; text-transform: uppercase;">Total Cards</div>
                        </div>
                    </div>
                    <div class="completion-actions-new">
                        <button class="btn-completion-primary" onclick="flashcardsPage.restart()">
                            <i data-lucide="rotate-cw" style="width: 18px; height: 18px;"></i> Study Again
                        </button>
                        <button class="btn-completion-secondary" onclick="flashcardsPage.backToReviewers()">
                            <i data-lucide="book" style="width: 18px; height: 18px;"></i> Back to Flashcards List
                        </button>
                        <button class="btn-completion-starred" id="studyStarredBtn" onclick="flashcardsPage.restartStarredOnly()" style="display: none;">
                            <i data-lucide="star" style="width: 18px; height: 18px;"></i> Study Starred Only
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    async render() {
        const [reviewers, activities, subjects, stats] = await Promise.all([
            this.app.apiCall('/api/reviewers'),
            this.app.apiCall('/api/reviewers/activity').catch(() => []),
            this.app.apiCall('/api/subjects').catch(() => []),
            this.app.apiCall('/api/flashcards/stats/all').catch(() => ({ total: 0, starred: 0 }))
        ]);
        this.reviewers = reviewers;
        this.filteredReviewers = [...reviewers];
        this.activities = activities;
        this.subjects = subjects;
        this.totalStats = stats;

        return `
            <style>
                .flashcard-layout {
                    display: grid;
                    grid-template-columns: 1fr 220px;
                    gap: 16px;
                    height: calc(100vh - 72px);
                    overflow: hidden;
                }
                .flashcard-main {
                    overflow-y: auto;
                    scrollbar-width: none;
                    -ms-overflow-style: none;
                }
                .flashcard-main::-webkit-scrollbar {
                    display: none;
                }
                .flashcard-right-panel {
                    border-left: 1px solid #E5E7EB;
                    padding-left: 16px;
                    overflow-y: hidden;
                }
                .fc-reviewer-list-item {
                    display: flex;
                    align-items: center;
                    padding: 10px 0;
                    border-bottom: 1px solid #E5E7EB;
                    transition: all 0.2s ease;
                }
                .fc-reviewer-list-item:hover {
                    background-color: #F1F8F4;
                    padding-left: 8px;
                    padding-right: 8px;
                    margin-left: -8px;
                    margin-right: -8px;
                    border-radius: 8px;
                }
                .fc-reviewer-list-item.active {
                    background: #F1F8F4;
                    color: #2D5F3F;
                    font-weight: 600;
                }
                .fc-reviewer-badge {
                    display: inline-flex;
                    align-items: center;
                    padding: 3px 8px;
                    border-radius: 50px;
                    font-size: 10px;
                    font-weight: 600;
                    margin: 0 10px;
                }
                .fc-badge-easy {
                    background: #2D5F3F;
                    color: white;
                }
                .fc-badge-medium {
                    background: #F59E0B;
                    color: white;
                }
                .fc-badge-hard {
                    background: #DC2626;
                    color: white;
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
                .activity-stats {
                    background: #F1F8F4;
                    border-radius: 6px;
                    padding: 10px;
                    margin-top: 10px;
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
            </style>

            <div class="flashcard-layout">
                <!-- Main Column -->
                <div class="flashcard-main">
                    <div id="reviewerListSection">
                        <!-- Reviewer list will go here -->
                    </div>
                    <div id="flashcardStudyArea" style="display: none;">
                        <!-- Flashcard study area will go here -->
                    </div>
                </div>

                <!-- Right Panel -->
                <div class="flashcard-right-panel">
                    <div class="activity-header" style="padding-bottom: 12px; margin-bottom: 16px; border-bottom: 1px solid #E5E7EB;">
                        <span style="font-size: 14px; font-weight: 600; color: #1A1A2A; font-family: 'Inter', sans-serif;">Recent Activity</span>
                    </div>
                    <!-- Activity panel will go here -->
                </div>
            </div>
        `;
    }

    async afterRender() {
        // Render tab control
        const mainColumn = document.querySelector('.flashcard-main');
        const tabControl = document.createElement('div');
        tabControl.style.cssText = 'display: flex; gap: 8px; padding: 16px 0 0 0; margin-bottom: 0;';
        tabControl.innerHTML = `
            <button id="reviewersTabBtn" style="background: linear-gradient(135deg, #2D5F3F, #7CB342); color: white; border-radius: 50px; padding: 6px 20px; font-weight: 600; font-size: 13px; border: none; cursor: pointer; font-family: 'Inter', sans-serif;">
                My Reviewers
            </button>
            <button id="quickStudyTabBtn" style="background: white; color: #6B7280; border: 1px solid #E5E7EB; border-radius: 50px; padding: 6px 20px; font-weight: 600; font-size: 13px; cursor: pointer; font-family: 'Inter', sans-serif;">
                Quick Study
            </button>
        `;
        mainColumn.insertBefore(tabControl, mainColumn.firstChild);
        
        // Add tab click handlers
        document.getElementById('reviewersTabBtn').addEventListener('click', () => this.switchMainTab('reviewers'));
        document.getElementById('quickStudyTabBtn').addEventListener('click', () => this.switchMainTab('quickStudy'));
        
        // Check for pre-selected reviewer BEFORE rendering anything
        const selectedId = localStorage.getItem('selectedReviewerId');
        const reviewer = selectedId ? this.reviewers.find(r => r.id == selectedId) : null;
        
        if (reviewer) {
            // Resume path: hide reviewer list, show study area with skeleton
            document.getElementById('reviewerListSection').style.display = 'none';
            document.getElementById('flashcardStudyArea').style.display = 'block';
            
            // Render skeleton loading placeholder
            document.getElementById('flashcardStudyArea').innerHTML = `
                <div style="padding: 20px 0 10px 0;">
                    <h2 style="font-size: 18px; font-weight: 700; color: #1A1A2A; margin: 0; font-family: 'Inter', sans-serif;">${reviewer.title}</h2>
                </div>
                <div style="max-width: 860px; margin: 60px auto; padding: 40px; background: white; border: 1px solid #E5E7EB; border-radius: 16px;">
                    <div class="skeleton-line" style="width: 30%; margin: 0 auto 24px;"></div>
                    <div class="skeleton-line" style="width: 80%; margin: 0 auto 16px; height: 200px;"></div>
                    <div class="skeleton-line" style="width: 60%; margin: 0 auto 12px;"></div>
                    <div class="skeleton-line" style="width: 40%; margin: 0 auto;"></div>
                </div>
            `;
            
            // Load progress for this specific reviewer only
            try {
                const progress = await this.app.apiCall(`/api/flashcards/progress/${selectedId}`);
                this.reviewerProgress[selectedId] = progress;
            } catch (err) {
                console.error(`Failed to load progress for reviewer ${selectedId}:`, err);
            }
            
            // Now load the actual flashcards and render study area
            await this.selectReviewer(selectedId, reviewer.title);
        } else {
            // Normal path: render reviewer list
            document.getElementById('reviewerListSection').innerHTML = this.renderReviewerListSection();
            document.querySelector('.flashcard-right-panel').innerHTML += this.renderActivityPanel();
            
            // Load progress for all reviewers in background (non-blocking)
            this.loadAllReviewerProgress();
        }
        
        // Initialize Lucide icons
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
        
        // Add keyboard listeners
        this.keyboardHandler = (e) => {
            // Don't trigger keyboard shortcuts if no flashcards are loaded
            if (this.flashcards.length === 0) return;
            
            // Don't trigger if flashcard section is hidden
            const flashcardSection = document.getElementById('flashcardSection');
            if (!flashcardSection || flashcardSection.style.display === 'none') return;
            
            if (e.key === ' ' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
                e.preventDefault();
                this.flipCard();
            } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                e.preventDefault();
                this.nextCard();
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                e.preventDefault();
                this.prevCard();
            } else if (e.key === 's' || e.key === 'S') {
                if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
                    e.preventDefault();
                    this.toggleStar();
                }
            } else if (e.key === 'Escape' && this.isFullscreen) {
                this.toggleFullscreen();
            } else if (e.key === 'Enter' && e.target.id === 'learnInput') {
                e.preventDefault();
                this.checkLearnAnswer();
            }
        };
        document.addEventListener('keydown', this.keyboardHandler);
    }

    async loadAllReviewerProgress() {
        // Load progress for all reviewers
        for (const reviewer of this.reviewers) {
            try {
                const progress = await this.app.apiCall(`/api/flashcards/progress/${reviewer.id}`);
                this.reviewerProgress[reviewer.id] = progress;
            } catch (err) {
                console.error(`Failed to load progress for reviewer ${reviewer.id}:`, err);
            }
        }
        
        // Re-render the reviewer list with progress data
        document.getElementById('reviewerListContainer').innerHTML = this.renderReviewerList();
    }

    async loadFlashcards(reviewerId) {
        if (!reviewerId) {
            document.getElementById('flashcardSection').style.display = 'none';
            document.getElementById('generateBtn').style.display = 'none';
            document.getElementById('cardCountBadge').style.display = 'none';
            document.getElementById('modeTabs').style.display = 'none';
            return;
        }

        localStorage.setItem('selectedReviewerId', reviewerId);
        this.app.showLoading();
        try {
            const response = await this.app.apiCall(`/api/flashcards/${reviewerId}`);
            const rawFlashcards = response.flashcards || [];
            
            // Clear existing arrays
            this.knownCards = [];
            this.learningCards = [];
            this.starredCards = new Set();
            
            // Map flashcards to include type and restore saved status
            this.flashcards = rawFlashcards.map(fc => {
                // Restore starred status
                if (fc.is_starred) {
                    this.starredCards.add(fc.id);
                }
                
                // Restore known/learning status
                if (fc.status === 'known') {
                    this.knownCards.push(fc.id);
                } else if (fc.status === 'learning') {
                    this.learningCards.push(fc.id);
                }
                
                if (fc.card_type === 'question') {
                    return {
                        id: fc.id,
                        type: 'question',
                        question: fc.term,
                        answer: fc.definition,
                        questionData: fc.question_data
                    };
                } else {
                    return {
                        id: fc.id,
                        type: 'term',
                        term: fc.term,
                        definition: fc.definition
                    };
                }
            });
            
            this.originalOrder = [...this.flashcards];
            
            // Shuffle if enabled
            if (this.isShuffled) {
                this.shuffleArray(this.flashcards);
            }
            
            this.app.hideLoading();

            // Update card count badge
            const badge = document.getElementById('cardCountBadge');
            badge.textContent = `${this.flashcards.length} card${this.flashcards.length !== 1 ? 's' : ''}`;
            badge.style.display = 'inline-block';

            if (this.flashcards.length === 0) {
                document.getElementById('generateBtn').style.display = 'inline-block';
                document.getElementById('flashcardSection').style.display = 'none';
                document.getElementById('modeTabs').style.display = 'none';
                document.getElementById('deleteFlashcardsBtn').style.display = 'none';
                this.app.showToast('No flashcards found. Generate them first!', 'info');
            } else {
                document.getElementById('generateBtn').style.display = 'none';
                document.getElementById('flashcardSection').style.display = 'block';
                document.getElementById('modeTabs').style.display = 'flex';
                document.getElementById('deleteFlashcardsBtn').style.display = 'inline-block';
                document.getElementById('sessionComplete').style.display = 'none';
                this.currentIndex = 0;
                this.showCard();
            }
        } catch (error) {
            this.app.hideLoading();
            this.app.showToast('Failed to load flashcards', 'error');
        }
    }

    async generateFlashcards() {
        if (!this.selectedReviewerId) return;

        this.app.showLoading();
        try {
            await this.app.apiCall(`/api/flashcards/generate/${this.selectedReviewerId}`, { method: 'POST' });
            this.app.hideLoading();
            this.app.showToast('Flashcards generated!', 'success');
            await this.loadFlashcards(this.selectedReviewerId);
        } catch (error) {
            this.app.hideLoading();
            this.app.showToast('Failed to generate flashcards', 'error');
        }
    }

    async deleteFlashcards() {
        if (!this.selectedReviewerId) return;

        ConfirmModal.show({
            title: 'Delete Flashcards',
            message: 'Are you sure you want to delete all flashcards for this reviewer? This cannot be undone.',
            confirmText: 'Delete',
            cancelText: 'Cancel',
            type: 'danger',
            onConfirm: async () => {
                const reviewerId = this.selectedReviewerId;
                this.app.showLoading();
                try {
                    await this.app.apiCall(`/api/flashcards/${reviewerId}`, { method: 'DELETE' });
                    this.app.hideLoading();
                    this.app.showToast('Flashcards deleted', 'success');
                    // Clear in-memory cards immediately
                    this.flashcards = [];
                    this.originalOrder = [];
                    // Update in-memory reviewer counts so the list reflects 0 cards
                    [this.reviewers, this.filteredReviewers].forEach(arr => {
                        const r = arr.find(r => r.id == reviewerId);
                        if (r) r.flashcard_count = 0;
                    });
                    this.backToReviewers();
                } catch (error) {
                    this.app.hideLoading();
                    this.app.showToast('Failed to delete flashcards', 'error');
                }
            }
        });
    }

    shuffleArray(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
    }

    updateSessionStrip() {
        const strip = document.getElementById('sessionProgressStrip');
        if (!strip || this.flashcards.length === 0) return;
        
        const maxDisplay = 20;
        const cardsToShow = this.flashcards.length > maxDisplay ? maxDisplay : this.flashcards.length;
        
        let html = '';
        for (let i = 0; i < cardsToShow; i++) {
            const card = this.flashcards[i];
            let bgColor = '#E5E7EB';
            let textColor = '#9CA3AF';
            let content = '';
            
            if (i === this.currentIndex) {
                bgColor = '#1A1A2A';
                textColor = 'white';
                content = i + 1;
            } else if (this.knownCards.includes(card.id)) {
                bgColor = '#7CB342';
                textColor = 'white';
            } else if (this.learningCards.includes(card.id)) {
                bgColor = '#F59E0B';
                textColor = 'white';
            }
            
            html += `<div style="width: 10px; height: 10px; background: ${bgColor}; color: ${textColor}; border-radius: 2px; display: flex; align-items: center; justify-content: center; font-size: 7px; font-weight: 700;">${content}</div>`;
        }
        
        if (this.flashcards.length > maxDisplay) {
            html += `<span style="font-size: 10px; color: #9CA3AF; margin-left: 4px;">+${this.flashcards.length - maxDisplay}</span>`;
        }
        
        strip.innerHTML = html;
    }

    showCard() {
        if (this.flashcards.length === 0) return;

        const card = this.flashcards[this.currentIndex];
        const flashcardEl = document.getElementById('flashcard');
        const frontContent = document.getElementById('cardFrontContent');
        const backContent = document.getElementById('cardBackContent');
        const frontLabel = document.getElementById('frontLabel');
        const backLabel = document.getElementById('backLabel');
        
        // Reset flip state
        this.isFlipped = false;
        flashcardEl.classList.remove('flipped');
        this.answeredQuestion = false;
        
        if (card.type === 'term') {
            // Term card
            flashcardEl.style.cursor = 'pointer';
            flashcardEl.onclick = () => this.flipCard();
            
            frontLabel.textContent = 'TERM';
            frontLabel.className = 'card-type-label';
            backLabel.textContent = 'DEFINITION';
            backLabel.className = 'card-type-label card-type-definition';
            
            frontContent.innerHTML = `<div class="card-text">${card.term}</div>`;
            backContent.innerHTML = `<div class="card-text">${card.definition}</div>`;
            
            // Show/hide flip hint
            const flipHint = document.getElementById('flipHint');
            if (flipHint) {
                if (localStorage.getItem('hasFlippedBefore')) {
                    flipHint.style.display = 'none';
                } else {
                    flipHint.style.display = 'block';
                }
            }
        } else if (card.type === 'question') {
            // Question card
            flashcardEl.style.cursor = 'default';
            flashcardEl.onclick = null;
            
            // Hide flip hint for question cards
            const flipHint = document.getElementById('flipHint');
            if (flipHint) {
                flipHint.style.display = 'none';
            }
            
            frontLabel.textContent = 'QUESTION';
            frontLabel.className = 'card-type-label card-type-question';
            backLabel.textContent = 'QUESTION';
            backLabel.className = 'card-type-label card-type-question';
            
            const qData = card.questionData;
            let choicesHTML = '';
            
            if (qData.type === 'multiple_choice') {
                choicesHTML = `
                    <div class="question-choices">
                        ${qData.choices.map((choice, idx) => `
                            <button class="choice-btn" data-choice="${choice.charAt(0)}">${choice}</button>
                        `).join('')}
                    </div>
                `;
            } else if (qData.type === 'true_or_false') {
                choicesHTML = `
                    <div class="question-choices tf-choices">
                        <button class="choice-btn tf-btn" data-choice="True">TRUE</button>
                        <button class="choice-btn tf-btn" data-choice="False">FALSE</button>
                    </div>
                `;
            }
            
            const questionHTML = `
                <div class="question-content">
                    <div class="question-text">${card.question}</div>
                    ${choicesHTML}
                </div>
            `;
            
            frontContent.innerHTML = questionHTML;
            backContent.innerHTML = questionHTML;
            
            // Add click handlers to choices
            setTimeout(() => {
                document.querySelectorAll('.choice-btn').forEach(btn => {
                    btn.addEventListener('click', (e) => this.handleChoiceClick(e, card.answer));
                });
            }, 0);
        }
        
        // Update progress bar
        const progress = ((this.currentIndex + 1) / this.flashcards.length) * 100;
        document.getElementById('progressFill').style.width = `${progress}%`;
        document.getElementById('progressFillBack').style.width = `${progress}%`;
        
        // Update counter
        document.getElementById('cardCounter').textContent = 
            `${this.currentIndex + 1} / ${this.flashcards.length}`;
        
        // Update button states
        document.getElementById('prevBtn').disabled = this.currentIndex === 0;
        document.getElementById('nextBtn').disabled = this.currentIndex === this.flashcards.length - 1;
        
        // Update star button
        const isStarred = this.starredCards.has(card.id);
        const starBtnFront = document.getElementById('starBtn');
        const starBtnBack = document.getElementById('starBtnBack');
        
        if (isStarred) {
            starBtnFront.innerHTML = '<i data-lucide="star" style="width: 18px; height: 18px; fill: #F59E0B; stroke: #F59E0B;"></i>';
            starBtnBack.innerHTML = '<i data-lucide="star" style="width: 18px; height: 18px; fill: #F59E0B; stroke: #F59E0B;"></i>';
        } else {
            starBtnFront.innerHTML = '<i data-lucide="star" style="width: 18px; height: 18px;"></i>';
            starBtnBack.innerHTML = '<i data-lucide="star" style="width: 18px; height: 18px;"></i>';
        }
        
        // Reinitialize Lucide icons
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
        
        // Update session progress strip
        this.updateSessionStrip();
        
        // Update fullscreen overlay if active
        if (this.isFullscreen) {
            const overlay = document.getElementById('fcFullscreenOverlay');
            if (overlay) {
                const clonedCard = overlay.querySelector('#flashcard');
                const originalCard = document.getElementById('flashcard');
                if (clonedCard && originalCard) {
                    clonedCard.innerHTML = originalCard.innerHTML;
                }
                if (typeof lucide !== 'undefined') {
                    lucide.createIcons();
                }
                this.attachFullscreenEventListeners(overlay);
            }
        }
    }
    
    handleChoiceClick(e, correctAnswer) {
        if (this.answeredQuestion) return;
        
        const clickedBtn = e.target;
        const userChoice = clickedBtn.dataset.choice;
        const allBtns = document.querySelectorAll('.choice-btn');
        
        this.answeredQuestion = true;
        
        // Disable all buttons
        allBtns.forEach(btn => btn.style.pointerEvents = 'none');
        
        if (userChoice === correctAnswer || userChoice === correctAnswer.charAt(0)) {
            // Correct
            clickedBtn.style.borderColor = '#2D5F3F';
            clickedBtn.style.background = '#F1F8F4';
            clickedBtn.style.color = '#2D5F3F';
        } else {
            // Wrong
            clickedBtn.style.borderColor = '#DC2626';
            clickedBtn.style.background = '#FEE2E2';
            clickedBtn.style.color = '#DC2626';
            
            // Highlight correct answer
            allBtns.forEach(btn => {
                if (btn.dataset.choice === correctAnswer || btn.dataset.choice === correctAnswer.charAt(0)) {
                    btn.style.borderColor = '#2D5F3F';
                    btn.style.background = '#F1F8F4';
                    btn.style.color = '#2D5F3F';
                }
            });
        }
    }

    flipCard() {
        const card = this.flashcards[this.currentIndex];
        if (card.type !== 'term') return; // Only flip term cards
        
        this.isFlipped = !this.isFlipped;
        document.getElementById('flashcard').classList.toggle('flipped');
        
        // Hide flip hint after first flip
        const flipHint = document.getElementById('flipHint');
        if (flipHint && !localStorage.getItem('hasFlippedBefore')) {
            flipHint.style.display = 'none';
            localStorage.setItem('hasFlippedBefore', 'true');
        }
    }
    
    toggleStar() {
        if (this.flashcards.length === 0) return;
        
        const card = this.flashcards[this.currentIndex];
        if (!card) return;
        
        const isCurrentlyStarred = this.starredCards.has(card.id);
        const newStarredState = !isCurrentlyStarred;
        
        if (newStarredState) {
            this.starredCards.add(card.id);
        } else {
            this.starredCards.delete(card.id);
        }
        
        // Save to database
        this.app.apiCall(`/api/flashcards/${card.id}/star`, {
            method: 'PATCH',
            body: JSON.stringify({ is_starred: newStarredState })
        }).catch(err => {
            console.error('Failed to save starred status:', err);
        });
        
        // Update star button appearance
        const isStarred = this.starredCards.has(card.id);
        const starBtnFront = document.getElementById('starBtn');
        const starBtnBack = document.getElementById('starBtnBack');
        
        if (!starBtnFront || !starBtnBack) return;
        
        if (isStarred) {
            starBtnFront.innerHTML = '<i data-lucide="star" style="width: 18px; height: 18px; fill: #F59E0B; stroke: #F59E0B;"></i>';
            starBtnBack.innerHTML = '<i data-lucide="star" style="width: 18px; height: 18px; fill: #F59E0B; stroke: #F59E0B;"></i>';
        } else {
            starBtnFront.innerHTML = '<i data-lucide="star" style="width: 18px; height: 18px;"></i>';
            starBtnBack.innerHTML = '<i data-lucide="star" style="width: 18px; height: 18px;"></i>';
        }
        
        // Reinitialize Lucide icons
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    }
    
    toggleShuffle() {
        const shuffleBtn = document.getElementById('shuffleBtn');
        
        if (this.isShuffled) {
            // Restore original order
            this.flashcards = [...this.originalOrder];
            this.isShuffled = false;
            shuffleBtn.style.background = 'none';
            shuffleBtn.style.borderColor = '#E5E7EB';
            shuffleBtn.style.color = '#6B7280';
        } else {
            // Shuffle
            this.flashcards = [...this.originalOrder];
            this.shuffleArray(this.flashcards);
            this.isShuffled = true;
            shuffleBtn.style.background = '#F1F8F4';
            shuffleBtn.style.borderColor = '#2D5F3F';
            shuffleBtn.style.color = '#2D5F3F';
        }
        
        this.currentIndex = 0;
        this.showCard();
    }
    
    toggleStarredOnly() {
        if (this.starredCards.size === 0) {
            this.app.showToast('No starred cards yet!', 'info');
            return;
        }
        
        const toggleBtn = document.getElementById('starredToggleBtn');
        
        if (this.studyStarredOnly) {
            // Turn off - restore all cards
            this.flashcards = [...this.originalOrder];
            if (this.isShuffled) {
                this.shuffleArray(this.flashcards);
            }
            this.studyStarredOnly = false;
            toggleBtn.style.borderColor = '#E5E7EB';
            toggleBtn.style.color = '#6B7280';
            toggleBtn.style.background = 'none';
        } else {
            // Turn on - filter to starred only
            this.flashcards = this.originalOrder.filter(c => this.starredCards.has(c.id));
            this.studyStarredOnly = true;
            toggleBtn.style.borderColor = '#F59E0B';
            toggleBtn.style.color = '#F59E0B';
            toggleBtn.style.background = '#FFFBEB';
        }
        
        this.currentIndex = 0;
        this.showCard();
    }
    
    toggleFullscreen() {
        if (!this.isFullscreen) {
            // Enter fullscreen - create custom overlay
            const overlay = document.createElement('div');
            overlay.id = 'fcFullscreenOverlay';
            overlay.style.cssText = 'position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: white; z-index: 9999; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px;';
            
            // Clone the card
            const cardClone = document.getElementById('flashcard').cloneNode(true);
            cardClone.style.cssText = 'width: 80vw; max-width: 900px; min-height: 500px;';
            
            // Clone the controls
            const controlsClone = document.querySelector('.flashcard-bottom-controls').cloneNode(true);
            controlsClone.style.cssText = 'width: 80vw; max-width: 900px; margin-top: 20px;';
            
            // Create close button
            const closeBtn = document.createElement('button');
            closeBtn.innerHTML = '<i data-lucide="x" style="width: 24px; height: 24px;"></i>';
            closeBtn.style.cssText = 'position: absolute; top: 16px; right: 16px; background: white; border: 2px solid #E5E7EB; border-radius: 50%; width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s;';
            closeBtn.onmouseover = () => closeBtn.style.borderColor = '#EF4444';
            closeBtn.onmouseout = () => closeBtn.style.borderColor = '#E5E7EB';
            closeBtn.onclick = () => this.toggleFullscreen();
            
            // Append everything
            overlay.appendChild(closeBtn);
            overlay.appendChild(cardClone);
            overlay.appendChild(controlsClone);
            document.body.appendChild(overlay);
            
            // Reinitialize Lucide icons in overlay
            if (typeof lucide !== 'undefined') {
                lucide.createIcons();
            }
            
            // Reattach event listeners to cloned controls
            this.attachFullscreenEventListeners(overlay);
            
            this.isFullscreen = true;
        } else {
            // Exit fullscreen - remove overlay
            const overlay = document.getElementById('fcFullscreenOverlay');
            if (overlay) {
                overlay.remove();
            }
            this.isFullscreen = false;
        }
    }
    
    attachFullscreenEventListeners(overlay) {
        // Reattach click handlers to cloned buttons
        const prevBtn = overlay.querySelector('#prevBtn');
        const nextBtn = overlay.querySelector('#nextBtn');
        const starredToggle = overlay.querySelector('#starredToggleBtn');
        const shuffleBtn = overlay.querySelector('#shuffleBtn');
        const fullscreenBtn = overlay.querySelector('#fullscreenBtn');
        const card = overlay.querySelector('#flashcard');
        
        if (prevBtn) prevBtn.onclick = () => this.prevCard();
        if (nextBtn) nextBtn.onclick = () => this.nextCard();
        if (starredToggle) starredToggle.onclick = () => this.toggleStarredOnly();
        if (shuffleBtn) shuffleBtn.onclick = () => this.toggleShuffle();
        if (fullscreenBtn) fullscreenBtn.onclick = () => this.toggleFullscreen();
        if (card) card.onclick = () => this.flipCard();
        
        // Reattach star button handlers
        const starBtns = overlay.querySelectorAll('#starBtn, #starBtnBack');
        starBtns.forEach(btn => {
            btn.onclick = (e) => {
                e.stopPropagation();
                this.toggleStar();
            };
        });
    }
    
    handleFlashcardsTab() {
        // Hide learn mode, show flashcard section
        document.getElementById('learnMode').style.display = 'none';
        document.getElementById('flashcardSection').style.display = 'block';
        document.getElementById('sessionComplete').style.display = 'none';
        
        // Update active tab
        document.querySelectorAll('.mode-tab').forEach(tab => tab.classList.remove('active'));
        document.querySelector('[data-mode="flashcards"]').classList.add('active');
        
        // Reset to original flashcards if coming from spaced repetition
        if (this.studyStarredOnly) {
            // If studying starred only, keep that filter
            this.flashcards = this.originalOrder.filter(c => this.starredCards.has(c.id));
        } else {
            // Reset to original order
            this.flashcards = [...this.originalOrder];
            
            // Reapply shuffle if it was enabled
            if (this.isShuffled) {
                this.shuffleArray(this.flashcards);
            }
        }
        
        // Reset to first card
        this.currentIndex = 0;
        
        this.showCard();
    }
    
    handleTestTab() {
        if (!this.selectedReviewerId) {
            this.app.showToast('Please select a reviewer first!', 'info');
            return;
        }
        localStorage.setItem('selectedReviewerId', this.selectedReviewerId);
        this.app.loadPage('exam');
    }
    
    handleLearnTab() {
        if (!this.selectedReviewerId) {
            this.app.showToast('Please select a reviewer first!', 'info');
            return;
        }
        
        if (this.flashcards.length === 0) {
            this.app.showToast('No flashcards available!', 'info');
            return;
        }
        
        // Hide flashcard section, show learn mode
        document.getElementById('flashcardSection').style.display = 'none';
        document.getElementById('learnMode').style.display = 'block';
        document.getElementById('sessionComplete').style.display = 'none';
        
        // Update active tab
        document.querySelectorAll('.mode-tab').forEach(tab => tab.classList.remove('active'));
        document.querySelector('[data-mode="learn"]').classList.add('active');
        
        // Reset learn mode state and apply limit
        this.learnIndex = 0;
        
        // Set input value to current limit
        const input = document.getElementById('learnLimitInput');
        if (input) {
            input.value = this.learnLimit;
        }
        
        this.learnCards = this.flashcards.slice(0, Math.min(this.learnLimit, this.flashcards.length));
        
        this.showLearnCard();
    }
    
    handleSpacedRepetitionTab() {
        if (!this.selectedReviewerId) {
            this.app.showToast('Please select a reviewer first!', 'info');
            return;
        }
        
        if (this.flashcards.length === 0) {
            this.app.showToast('No flashcards available!', 'info');
            return;
        }
        
        if (this.learningCards.length === 0 && this.knownCards.length === 0) {
            this.app.showToast('Mark some cards as "Still Learning" or "Known" first!', 'info');
            return;
        }
        
        // Hide learn mode, show flashcard section
        document.getElementById('learnMode').style.display = 'none';
        document.getElementById('flashcardSection').style.display = 'block';
        document.getElementById('sessionComplete').style.display = 'none';
        
        // Update active tab
        document.querySelectorAll('.mode-tab').forEach(tab => tab.classList.remove('active'));
        document.querySelector('[data-mode="spaced"]').classList.add('active');
        
        // Build spaced repetition deck
        const spacedDeck = [];
        
        this.originalOrder.forEach(card => {
            if (this.learningCards.includes(card.id)) {
                // Learning cards appear 3 times
                spacedDeck.push(card, card, card);
            } else {
                // All other cards appear once
                spacedDeck.push(card);
            }
        });
        
        // Shuffle the deck
        this.shuffleArray(spacedDeck);
        
        // Update flashcards and reset
        this.flashcards = spacedDeck;
        this.currentIndex = 0;
        this.isShuffled = true;
        
        // Update shuffle button appearance
        const shuffleBtn = document.getElementById('shuffleBtn');
        if (shuffleBtn) {
            shuffleBtn.style.background = '#F1F8F4';
            shuffleBtn.style.borderColor = '#2D5F3F';
            shuffleBtn.style.color = '#2D5F3F';
        }
        
        this.app.showToast(`Spaced repetition: ${this.learningCards.length} struggling cards appear 3x!`, 'success');
        this.showCard();
    }
    
    showLearnCard() {
        if (this.learnIndex >= this.learnCards.length) {
            // Learn mode complete
            document.getElementById('learnMode').style.display = 'none';
            this.showCompletion();
            return;
        }
        
        const card = this.learnCards[this.learnIndex];
        
        // Show definition/question, user types the term
        let questionText = '';
        if (card.type === 'term') {
            questionText = card.definition;
        } else if (card.type === 'question') {
            questionText = card.question;
        }
        
        document.getElementById('learnQuestion').textContent = questionText;
        document.getElementById('learnInput').value = '';
        document.getElementById('learnInput').disabled = false;
        document.getElementById('learnCheckBtn').style.display = 'block';
        document.getElementById('learnFeedback').style.display = 'none';
        document.getElementById('learnCounter').textContent = `Card ${this.learnIndex + 1} of ${this.learnCards.length}`;
        
        // Focus input
        setTimeout(() => document.getElementById('learnInput').focus(), 100);
    }
    
    checkLearnAnswer() {
        const card = this.learnCards[this.learnIndex];
        const userAnswer = document.getElementById('learnInput').value.trim();
        
        if (!userAnswer) {
            this.app.showToast('Please type an answer!', 'info');
            return;
        }
        
        let correctAnswer = '';
        if (card.type === 'term') {
            correctAnswer = card.term;
        } else if (card.type === 'question') {
            correctAnswer = card.answer;
        }
        
        // Fuzzy match: exact match or contains
        const userLower = userAnswer.toLowerCase();
        const correctLower = correctAnswer.toLowerCase();
        
        const isCorrect = userLower === correctLower || 
                         correctLower.includes(userLower) || 
                         userLower.includes(correctLower);
        
        const feedbackEl = document.getElementById('learnFeedback');
        feedbackEl.style.display = 'block';
        
        if (isCorrect) {
            // Correct answer
            feedbackEl.innerHTML = '<span style="color: #2D5F3F; font-size: 18px;">✓ Correct!</span>';
            feedbackEl.style.background = '#F1F8F4';
            feedbackEl.style.padding = '16px';
            feedbackEl.style.borderRadius = '12px';
            feedbackEl.style.border = '2px solid #7CB342';
            
            // Mark as known
            if (!this.knownCards.includes(card.id)) {
                this.knownCards.push(card.id);
            }
            
            // Disable input and button
            document.getElementById('learnInput').disabled = true;
            document.getElementById('learnCheckBtn').style.display = 'none';
            
            // Auto-advance after 1.5 seconds
            setTimeout(() => {
                this.learnIndex++;
                this.showLearnCard();
            }, 1500);
        } else {
            // Wrong answer
            feedbackEl.innerHTML = `
                <div style="color: #DC2626; font-size: 18px; margin-bottom: 12px;">✗ The answer was: <strong>${correctAnswer}</strong></div>
                <button onclick="flashcardsPage.advanceLearnCard()" style="background: #2D5F3F; color: white; border: none; padding: 10px 24px; border-radius: 50px; font-size: 14px; font-weight: 600; cursor: pointer; font-family: 'Inter';">Got it</button>
            `;
            feedbackEl.style.background = '#FEE2E2';
            feedbackEl.style.padding = '16px';
            feedbackEl.style.borderRadius = '12px';
            feedbackEl.style.border = '2px solid #EF4444';
            
            // Mark as learning
            if (!this.learningCards.includes(card.id)) {
                this.learningCards.push(card.id);
            }
            
            // Disable input and button
            document.getElementById('learnInput').disabled = true;
            document.getElementById('learnCheckBtn').style.display = 'none';
        }
    }
    
    advanceLearnCard() {
        this.learnIndex++;
        this.showLearnCard();
    }
    
    applyLearnLimit() {
        const input = document.getElementById('learnLimitInput');
        let limit = parseInt(input.value);
        
        // Validate input - only minimum of 1
        if (isNaN(limit) || limit < 1) {
            limit = 1;
            input.value = 1;
        }
        
        this.learnLimit = limit;
        
        // Reapply limit to cards
        this.learnCards = this.flashcards.slice(0, Math.min(this.learnLimit, this.flashcards.length));
        
        // Reset to first card if current index is out of bounds
        if (this.learnIndex >= this.learnCards.length) {
            this.learnIndex = 0;
        }
        
        this.showLearnCard();
        this.app.showToast(`Studying ${this.learnCards.length} cards`, 'success');
    }
    
    setLearnLimit(limit) {
        this.learnLimit = limit;
        
        // Update button styles
        this.updateLearnLimitButtons();
        
        // Reapply limit to cards
        this.learnCards = this.flashcards.slice(0, Math.min(this.learnLimit, this.flashcards.length));
        
        // Reset to first card if current index is out of bounds
        if (this.learnIndex >= this.learnCards.length) {
            this.learnIndex = 0;
        }
        
        this.showLearnCard();
        this.app.showToast(`Studying ${this.learnCards.length} cards`, 'success');
    }
    
    updateLearnLimitButtons() {
        // Method body removed - no longer needed
    }

    prevCard() {
        if (this.currentIndex > 0) {
            this.currentIndex--;
            this.showCard();
        }
    }

    nextCard() {
        if (this.currentIndex < this.flashcards.length - 1) {
            this.currentIndex++;
            this.showCard();
        } else {
            this.showCompletion();
        }
    }

    markKnown() {
        const cardId = this.flashcards[this.currentIndex].id;
        if (!this.knownCards.includes(cardId)) {
            this.knownCards.push(cardId);
            
            // Save to database
            this.app.apiCall(`/api/flashcards/${cardId}/status`, {
                method: 'PATCH',
                body: JSON.stringify({ status: 'known' })
            }).catch(err => {
                console.error('Failed to save known status:', err);
            });
        }
        
        // Update reviewer progress
        if (this.selectedReviewerId) {
            if (!this.reviewerProgress[this.selectedReviewerId]) {
                this.reviewerProgress[this.selectedReviewerId] = { known: 0, learning: 0, total: this.originalOrder.length };
            }
            this.reviewerProgress[this.selectedReviewerId].known = this.knownCards.length;
            this.reviewerProgress[this.selectedReviewerId].learning = this.learningCards.length;
        }
        
        if (this.currentIndex === this.flashcards.length - 1) {
            setTimeout(() => this.showCompletion(), 300);
        } else {
            this.nextCard();
        }
    }

    markLearning() {
        const cardId = this.flashcards[this.currentIndex].id;
        if (!this.learningCards.includes(cardId)) {
            this.learningCards.push(cardId);
            
            // Save to database
            this.app.apiCall(`/api/flashcards/${cardId}/status`, {
                method: 'PATCH',
                body: JSON.stringify({ status: 'learning' })
            }).catch(err => {
                console.error('Failed to save learning status:', err);
            });
        }
        
        // Update reviewer progress
        if (this.selectedReviewerId) {
            if (!this.reviewerProgress[this.selectedReviewerId]) {
                this.reviewerProgress[this.selectedReviewerId] = { known: 0, learning: 0, total: this.originalOrder.length };
            }
            this.reviewerProgress[this.selectedReviewerId].known = this.knownCards.length;
            this.reviewerProgress[this.selectedReviewerId].learning = this.learningCards.length;
        }
        
        if (this.currentIndex === this.flashcards.length - 1) {
            setTimeout(() => this.showCompletion(), 300);
        } else {
            this.nextCard();
        }
    }

    showCompletion() {
        document.getElementById('flashcardSection').style.display = 'none';
        document.getElementById('modeTabs').style.display = 'none';
        document.getElementById('sessionComplete').style.display = 'flex';
        
        document.getElementById('knownCount').textContent = this.knownCards.length;
        document.getElementById('learningCount').textContent = this.learningCards.length;
        document.getElementById('totalCount').textContent = this.flashcards.length;
        
        // Show starred button if there are starred cards
        if (this.starredCards.size > 0) {
            document.getElementById('studyStarredBtn').style.display = 'inline-block';
        }
    }

    restart() {
        this.currentIndex = 0;
        this.knownCards = [];
        this.learningCards = [];
        document.getElementById('flashcardSection').style.display = 'block';
        document.getElementById('modeTabs').style.display = 'flex';
        document.getElementById('sessionComplete').style.display = 'none';
        this.showCard();
    }
    
    restartStarredOnly() {
        this.studyStarredOnly = true;
        this.flashcards = this.originalOrder.filter(c => this.starredCards.has(c.id));
        this.currentIndex = 0;
        this.knownCards = [];
        this.learningCards = [];
        document.getElementById('flashcardSection').style.display = 'block';
        document.getElementById('modeTabs').style.display = 'flex';
        document.getElementById('sessionComplete').style.display = 'none';
        
        // Update toggle button appearance
        const toggleBtn = document.getElementById('starredToggleBtn');
        toggleBtn.style.borderColor = '#F59E0B';
        toggleBtn.style.color = '#F59E0B';
        toggleBtn.style.background = '#FFFBEB';
        
        this.showCard();
    }
}
