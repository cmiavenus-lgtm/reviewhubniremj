class NotesPage {
    constructor(app) {
        this.app = app;
        this.notes = [];
        this.subjects = [];
        this.currentNote = null;
        this.autoSaveTimer = null;
        this.saveStatus = 'saved';
        this.currentTags = [];
    }

    async render() {
        this.notes = await this.fetchNotes();
        this.subjects = await this.fetchSubjects();

        return `
            <style>
                .notes-page-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 16px;
                    animation: fadeIn 0.3s ease;
                }
                .notes-page-title {
                    font-size: 36px;
                    font-weight: 700;
                    color: #1A1A2A;
                    margin: 0;
                    font-family: 'Inter', sans-serif;
                }
                .notes-btn-new {
                    background: linear-gradient(135deg, #2D5F3F 0%, #7CB342 100%);
                    color: white;
                    border: none;
                    padding: 12px 28px;
                    border-radius: 50px;
                    font-size: 14px;
                    font-weight: 600;
                    font-family: 'Inter', sans-serif;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    box-shadow: 0 4px 15px rgba(45, 95, 63, 0.3);
                    transition: all 0.3s ease;
                }
                .notes-btn-new:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 6px 20px rgba(45, 95, 63, 0.4);
                }
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                .notes-container {
                    display: flex;
                    gap: 24px;
                    height: calc(100vh - 160px);
                    min-height: 0;
                    animation: fadeIn 0.3s ease;
                }
                .notes-sidebar {
                    width: 260px;
                    flex-shrink: 0;
                    background: #F1F8F4;
                    border-radius: 16px;
                    padding: 16px;
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    overflow: hidden;
                    min-height: 0;
                }
                .notes-search {
                    position: relative;
                    display: flex;
                    align-items: center;
                    width: 100%;
                }
                .notes-search i {
                    position: absolute;
                    left: 16px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: #6B7280;
                    font-size: 14px;
                    z-index: 1;
                    pointer-events: none;
                }
                .notes-search input {
                    width: 100%;
                    padding: 12px 16px 12px 42px;
                    border: 1px solid #E5E7EB;
                    border-radius: 50px;
                    background: white;
                    font-size: 14px;
                    font-family: 'Inter', sans-serif;
                    color: #1A1A2A;
                    transition: all 0.3s ease;
                    box-sizing: border-box;
                }
                .notes-search input:focus {
                    outline: none;
                    border-color: #2D5F3F;
                    box-shadow: 0 0 0 3px rgba(45, 95, 63, 0.1);
                }
                .notes-search input::placeholder {
                    color: #9CA3AF;
                }
                .notes-list {
                    flex: 1;
                    overflow-y: auto;
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }
                .notes-list::-webkit-scrollbar {
                    width: 6px;
                }
                .notes-list::-webkit-scrollbar-thumb {
                    background: #7CB342;
                    border-radius: 3px;
                }
                .notes-list::-webkit-scrollbar-thumb:hover {
                    background: #2D5F3F;
                }
                .note-item {
                    padding: 12px;
                    border-radius: 12px;
                    cursor: pointer;
                    transition: all 0.3s ease;
                    background: transparent;
                    animation: fadeInUp 0.3s ease;
                }
                .note-item:hover {
                    background: white;
                    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
                    transform: translateY(-2px);
                }
                .note-item.active {
                    background: white;
                    border-left: 3px solid #2D5F3F;
                    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
                    transform: translateX(2px);
                }
                .note-item-title {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1A1A2A;
                    margin-bottom: 6px;
                    font-family: 'Inter', sans-serif;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .note-item-preview {
                    font-size: 12px;
                    color: #6B7280;
                    margin-bottom: 6px;
                    line-height: 1.4;
                    display: -webkit-box;
                    -webkit-line-clamp: 2;
                    -webkit-box-orient: vertical;
                    overflow: hidden;
                }
                .note-item-date {
                    font-size: 11px;
                    color: #9CA3AF;
                }
                .note-item-tags {
                    display: flex;
                    gap: 4px;
                    margin-top: 6px;
                    align-items: center;
                }
                .note-tag-dot {
                    width: 8px;
                    height: 8px;
                    border-radius: 50%;
                    background: #7CB342;
                }
                .note-tag-more {
                    font-size: 10px;
                    color: #9CA3AF;
                    font-weight: 600;
                }
                .empty-notes {
                    text-align: center;
                    padding: 32px 16px;
                    color: #9CA3AF;
                    font-size: 14px;
                }
                @keyframes fadeInUp {
                    from {
                        opacity: 0;
                        transform: translateY(10px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
                .notes-editor {
                    flex: 1;
                    min-width: 0;
                    min-height: 0;
                    background: white;
                    border-radius: 16px;
                    border: 1px solid #E5E7EB;
                    display: flex;
                    flex-direction: column;
                    overflow: hidden;
                }
                .editor-empty {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 16px;
                    animation: fadeIn 0.3s ease;
                }
                .editor-empty i {
                    font-size: 56px;
                    color: #7CB342;
                }
                .editor-empty p {
                    font-size: 15px;
                    color: #6B7280;
                    margin: 0;
                }
                .editor-empty p:last-child {
                    font-size: 13px;
                    color: #9CA3AF;
                }
                #editorArea {
                    flex: 1;
                    min-height: 0;
                    display: flex;
                    flex-direction: column;
                    position: relative;
                    transition: opacity 0.15s ease;
                    overflow: hidden;
                }
                .editor-header {
                    flex-shrink: 0;
                    padding: 14px 20px 0 20px;
                    border-bottom: 1px solid #E5E7EB;
                    display: flex;
                    flex-direction: column;
                    background: white;
                }
                .editor-header-row1 {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding-bottom: 10px;
                }
                .editor-header-row2 {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding-bottom: 10px;
                    flex-wrap: wrap;
                }
                .note-title-input {
                    flex: 1;
                    min-width: 0;
                    font-size: 20px;
                    font-weight: 700;
                    color: #1A1A2A;
                    border: none;
                    outline: none;
                    font-family: 'Inter', sans-serif;
                    padding: 0;
                    background: transparent;
                }
                .note-title-input::placeholder {
                    color: #D1D5DB;
                }

                .notes-btn-save {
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
                    gap: 5px;
                    white-space: nowrap;
                    flex-shrink: 0;
                    transition: opacity 0.2s;
                }
                .notes-btn-save:hover { opacity: 0.88; }
                .notes-btn-action {
                    background: #F9FAFB;
                    border: 1px solid #E5E7EB;
                    padding: 6px 12px;
                    border-radius: 50px;
                    font-size: 12px;
                    font-weight: 500;
                    font-family: 'Inter', sans-serif;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    gap: 5px;
                    white-space: nowrap;
                    flex-shrink: 0;
                    transition: all 0.15s ease;
                    color: #374151;
                }
                .notes-btn-action:hover {
                    background: #F1F8F4;
                    border-color: #7CB342;
                    color: #2D5F3F;
                }
                .notes-btn-action.blue:hover  { border-color: #0EA5E9; color: #0EA5E9; background: #F0F9FF; }
                .notes-btn-action.purple:hover { border-color: #8B5CF6; color: #8B5CF6; background: #F5F3FF; }
                .notes-btn-action.danger { color: #DC2626; }
                .notes-btn-action.danger:hover { border-color: #FCA5A5; color: #DC2626; background: #FEF2F2; }
                .notes-btn-delete {
                    background: transparent;
                    color: #9CA3AF;
                    border: none;
                    padding: 0;
                    font-size: 14px;
                    cursor: pointer;
                    width: 30px;
                    height: 30px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 6px;
                    transition: all 0.15s ease;
                    flex-shrink: 0;
                }
                .notes-btn-delete:hover {
                    background: #FEE2E2;
                    color: #DC2626;
                }
                .note-content-textarea {
                    flex: 1;
                    min-height: 0;
                    padding: 16px 20px;
                    border: none;
                    outline: none;
                    font-size: 14px;
                    line-height: 1.75;
                    color: #374151;
                    font-family: 'Inter', sans-serif;
                    resize: none;
                    overflow-y: auto;
                }
                .note-content-textarea::placeholder {
                    color: #9CA3AF;
                }
                .editor-footer {
                    flex-shrink: 0;
                    padding: 8px 20px;
                    border-top: 1px solid #E5E7EB;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    font-size: 11px;
                    color: #9CA3AF;
                    background: #F9FAFB;
                }
                #noteDate {
                    color: #9CA3AF;
                }
                #wordCount {
                    color: #9CA3AF;
                    font-weight: 500;
                }
                #saveStatus {
                    color: #6B7280;
                    font-size: 12px;
                    margin-left: 16px;
                    opacity: 0;
                    transition: opacity 0.3s ease;
                }
                #saveStatus.visible {
                    opacity: 1;
                }
                .summary-panel {
                    position: absolute;
                    right: 0;
                    top: 0;
                    bottom: 0;
                    width: 280px;
                    background: #F1F8F4;
                    border-left: 1px solid #E5E7EB;
                    padding: 24px;
                    display: none;
                    flex-direction: column;
                    gap: 16px;
                    animation: fadeInRight 0.3s ease;
                    z-index: 10;
                }
                .summary-panel.visible {
                    display: flex;
                }
                .summary-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                .summary-title {
                    font-size: 16px;
                    font-weight: 600;
                    color: #1A1A2A;
                    margin: 0;
                }
                .summary-close {
                    background: transparent;
                    border: none;
                    color: #6B7280;
                    font-size: 18px;
                    cursor: pointer;
                    width: 28px;
                    height: 28px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 50%;
                    transition: all 0.3s ease;
                }
                .summary-close:hover {
                    background: #E5E7EB;
                    color: #1A1A2A;
                }
                .summary-content {
                    flex: 1;
                    overflow-y: auto;
                }
                .summary-content ul {
                    margin: 0;
                    padding-left: 20px;
                }
                .summary-content li {
                    font-size: 14px;
                    color: #374151;
                    line-height: 1.6;
                    margin-bottom: 12px;
                }
                .summary-skeleton {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }
                .skeleton-line {
                    height: 16px;
                    background: #E5E7EB;
                    border-radius: 6px;
                    animation: shimmer 1.5s infinite;
                }
                .skeleton-line:nth-child(1) { width: 100%; }
                .skeleton-line:nth-child(2) { width: 90%; }
                .skeleton-line:nth-child(3) { width: 95%; }
                @keyframes shimmer {
                    0% { opacity: 0.6; }
                    50% { opacity: 1; }
                    100% { opacity: 0.6; }
                }
                .editor-tags {
                    flex-shrink: 0;
                    padding: 8px 20px;
                    border-bottom: 1px solid #E5E7EB;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    flex-wrap: wrap;
                    background: white;
                }
                #tagChips {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    flex-wrap: wrap;
                }
                .tag-chip {
                    background: linear-gradient(135deg, rgba(45,95,63,0.1) 0%, rgba(124,179,66,0.1) 100%);
                    color: #2D5F3F;
                    border-radius: 50px;
                    padding: 4px 12px;
                    font-size: 12px;
                    font-weight: 600;
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    animation: fadeIn 0.3s ease;
                }
                .tag-chip i {
                    cursor: pointer;
                    font-size: 10px;
                    opacity: 0.7;
                    transition: opacity 0.3s ease;
                }
                .tag-chip i:hover {
                    opacity: 1;
                }
                .tag-input {
                    border: 1px dashed #9CA3AF;
                    border-radius: 50px;
                    padding: 4px 12px;
                    font-size: 12px;
                    font-family: 'Inter', sans-serif;
                    outline: none;
                    background: transparent;
                    color: #1A1A2A;
                    min-width: 150px;
                }
                .tag-input::placeholder {
                    color: #9CA3AF;
                }
                .tag-input:focus {
                    border-color: #2D5F3F;
                    border-style: solid;
                }
                .convert-modal {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0, 0, 0, 0.5);
                    display: none;
                    align-items: center;
                    justify-content: center;
                    z-index: 1000;
                    animation: fadeIn 0.3s ease;
                }
                .convert-modal.visible {
                    display: flex;
                }
                .convert-modal-content {
                    background: white;
                    border-radius: 20px;
                    padding: 32px;
                    width: 90%;
                    max-width: 500px;
                    box-shadow: 0 20px 60px rgba(45, 95, 63, 0.3);
                    animation: fadeInUp 0.3s ease;
                }
                .convert-modal-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 24px;
                }
                .convert-modal-title {
                    font-size: 24px;
                    font-weight: 700;
                    color: #1A1A2A;
                    margin: 0;
                }
                .convert-modal-close {
                    background: transparent;
                    border: none;
                    color: #6B7280;
                    font-size: 24px;
                    cursor: pointer;
                    width: 32px;
                    height: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 50%;
                    transition: all 0.3s ease;
                }
                .convert-modal-close:hover {
                    background: #F1F8F4;
                    color: #1A1A2A;
                }
                .convert-form-group {
                    margin-bottom: 20px;
                }
                .convert-form-label {
                    display: block;
                    font-size: 14px;
                    font-weight: 600;
                    color: #1A1A2A;
                    margin-bottom: 8px;
                }
                .convert-form-input,
                .convert-form-select {
                    width: 100%;
                    padding: 12px 16px;
                    border: 1px solid #E5E7EB;
                    border-radius: 12px;
                    font-size: 14px;
                    font-family: 'Inter', sans-serif;
                    color: #1A1A2A;
                    transition: all 0.3s ease;
                    box-sizing: border-box;
                }
                .convert-form-input:focus,
                .convert-form-select:focus {
                    outline: none;
                    border-color: #2D5F3F;
                    box-shadow: 0 0 0 3px rgba(45, 95, 63, 0.1);
                }
                .convert-modal-actions {
                    display: flex;
                    gap: 12px;
                    justify-content: flex-end;
                    margin-top: 24px;
                }
                .convert-btn-cancel {
                    background: white;
                    color: #6B7280;
                    border: 1px solid #E5E7EB;
                    padding: 12px 24px;
                    border-radius: 50px;
                    font-size: 14px;
                    font-weight: 600;
                    font-family: 'Inter', sans-serif;
                    cursor: pointer;
                    transition: all 0.3s ease;
                }
                .convert-btn-cancel:hover {
                    background: #F8F9FA;
                }
                .convert-btn-submit {
                    background: linear-gradient(135deg, #2D5F3F 0%, #7CB342 100%);
                    color: white;
                    border: none;
                    padding: 12px 24px;
                    border-radius: 50px;
                    font-size: 14px;
                    font-weight: 600;
                    font-family: 'Inter', sans-serif;
                    cursor: pointer;
                    box-shadow: 0 4px 15px rgba(45, 95, 63, 0.3);
                    transition: all 0.3s ease;
                }
                .convert-btn-submit:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 6px 20px rgba(45, 95, 63, 0.4);
                }
            </style>
            <div class="notes-page-header">
                <h1 class="notes-page-title">My Notes</h1>
                <div style="display:flex;gap:10px;align-items:center;">
                    <button class="notes-btn-new" onclick="notesPage.openFileToNote()" style="background:white;color:#2D5F3F;border:2px solid #2D5F3F;box-shadow:none;">
                        <i class="fas fa-file-import"></i> File to Notes
                    </button>
                    <button class="notes-btn-new" onclick="notesPage.createNewNote()">
                        <i class="fas fa-plus"></i> New Note
                    </button>
                </div>
            </div>

            <div class="notes-container">
                <div class="notes-sidebar">
                    <div class="notes-search">
                        <i class="fas fa-search"></i>
                        <input type="text" id="notesSearch" placeholder="Search notes..." 
                            oninput="notesPage.searchNotes(this.value)">
                    </div>
                    <div class="notes-list" id="notesList">
                        ${this.renderNotesList()}
                    </div>
                </div>

                <div class="notes-editor">
                    <div id="editorEmpty" class="editor-empty">
                        <i class="fas fa-sticky-note"></i>
                        <p>Select a note or create a new one</p>
                        <p>Your notes will appear in the sidebar</p>
                    </div>

                    <div id="editorArea" style="display: none;">
                        <div class="editor-header">
                            <div class="editor-header-row1">
                                <input type="text" id="noteTitle" placeholder="Note title..." 
                                    class="note-title-input">
                            </div>
                            <div class="editor-header-row2">
                                <button class="notes-btn-save" onclick="notesPage.saveNote()">
                                    <i class="fas fa-save"></i> Save
                                </button>
                                <button class="notes-btn-action green" onclick="notesPage.toggleSummary()">
                                    <i class="fas fa-brain"></i> Summarize
                                </button>
                                <button class="notes-btn-action green" onclick="notesPage.openQuickAction('flashcards')">
                                    <i class="fas fa-layer-group"></i> To Flashcards
                                </button>
                                <button class="notes-btn-action blue" onclick="notesPage.openQuickAction('exam')">
                                    <i class="fas fa-file-alt"></i> To Exam
                                </button>
                                <button class="notes-btn-action purple" onclick="notesPage.convertToReviewer()">
                                    <i class="fas fa-magic"></i> To Reviewer
                                </button>
                                <button class="notes-btn-action danger" onclick="notesPage.deleteNote()" style="margin-left: auto;" title="Delete note">
                                    <i class="fas fa-trash"></i> Delete
                                </button>
                            </div>
                        </div>
                        <div class="editor-tags" id="editorTags">
                            <div id="tagChips"></div>
                            <input type="text" id="tagInput" class="tag-input" 
                                placeholder="Add tag and press Enter..." 
                                onkeypress="notesPage.handleTagInput(event)">
                        </div>
                        <textarea id="noteContent" class="note-content-textarea" 
                            placeholder="Start typing your notes..."></textarea>
                        <div class="editor-footer">
                            <span id="noteDate"></span>
                            <div>
                                <span id="wordCount">0 words</span>
                                <span id="saveStatus"></span>
                            </div>
                        </div>
                        <div id="summaryPanel" class="summary-panel">
                            <div class="summary-header">
                                <h3 class="summary-title">AI Summary</h3>
                                <button class="summary-close" onclick="notesPage.toggleSummary()">
                                    <i class="fas fa-times"></i>
                                </button>
                            </div>
                            <div id="summaryContent" class="summary-content"></div>
                        </div>
                    </div>
                </div>
            </div>

            <div id="convertModal" class="convert-modal">
                <div class="convert-modal-content">
                    <div class="convert-modal-header">
                        <h2 class="convert-modal-title">Convert to Reviewer</h2>
                        <button class="convert-modal-close" onclick="notesPage.closeConvertModal()">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <form id="convertForm" onsubmit="notesPage.submitConvertForm(event)">
                        <div class="convert-form-group">
                            <label class="convert-form-label">Subject</label>
                            <select id="convertSubject" class="convert-form-select" required>
                                <option value="">Select Subject</option>
                                ${this.subjects.map(s => `<option value="${s.name}">${s.name}</option>`).join('')}
                            </select>
                            ${this.subjects.length === 0 ? '<p style="font-size: 12px; color: #DC2626; margin: 8px 0 0 0;">No subjects available. Add subjects in Library first.</p>' : ''}
                        </div>
                        <div class="convert-form-group">
                            <label class="convert-form-label">Grade Level</label>
                            <select id="convertGradeLevel" class="convert-form-select" required>
                                <option value="">Select Grade Level</option>
                                <option value="Elementary (Grades 1–6)">Elementary (Grades 1–6)</option>
                                <option value="Junior High School (Grades 7–10)">Junior High School (Grades 7–10)</option>
                                <option value="Senior High School (Grades 11–12)">Senior High School (Grades 11–12)</option>
                                <option value="College">College</option>
                            </select>
                        </div>
                        <div class="convert-form-group">
                            <label class="convert-form-label">Difficulty</label>
                            <select id="convertDifficulty" class="convert-form-select" required>
                                <option value="">Select Difficulty</option>
                                <option value="Easy">Easy</option>
                                <option value="Medium">Medium</option>
                                <option value="Hard">Hard</option>
                            </select>
                        </div>
                        <div class="convert-modal-actions">
                            <button type="button" class="convert-btn-cancel" onclick="notesPage.closeConvertModal()">
                                Cancel
                            </button>
                            <button type="submit" class="convert-btn-submit">
                                <i class="fas fa-magic"></i> Convert
                            </button>
                        </div>
                    </form>
                </div>
            </div>
            <div id="quickActionModal" style="position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);display:none;align-items:center;justify-content:center;z-index:1000;animation:fadeIn 0.3s ease;">
                <div style="background:white;border-radius:20px;padding:32px;width:90%;max-width:420px;box-shadow:0 20px 60px rgba(45,95,63,0.3);animation:fadeInUp 0.3s ease;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;">
                        <h2 id="quickActionTitle" style="font-size:22px;font-weight:700;color:#1A1A2A;margin:0;font-family:'Inter',sans-serif;"></h2>
                        <button onclick="notesPage.closeQuickAction()" style="background:transparent;border:none;color:#6B7280;font-size:22px;cursor:pointer;width:32px;height:32px;display:flex;align-items:center;justify-content:center;border-radius:50%;transition:all 0.3s;" onmouseover="this.style.background='#F1F8F4'" onmouseout="this.style.background='transparent'">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <div class="convert-form-group">
                        <label class="convert-form-label">Difficulty</label>
                        <select id="quickActionDifficulty" class="convert-form-select">
                            <option value="Easy">Easy</option>
                            <option value="Medium" selected>Medium</option>
                            <option value="Hard">Hard</option>
                        </select>
                    </div>
                    <div id="quickActionCardCountGroup" class="convert-form-group" style="display:none;">
                        <label class="convert-form-label">Number of Flashcards (1–20)</label>
                        <input type="number" id="quickActionCardCount" class="convert-form-input" min="1" max="20" value="10">
                    </div>
                    <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:24px;">
                        <button onclick="notesPage.closeQuickAction()" class="convert-btn-cancel">Cancel</button>
                        <button id="quickActionSubmitBtn" onclick="notesPage.submitQuickAction()" class="convert-btn-submit"></button>
                    </div>
                </div>
            </div>
            <div id="fileToNoteModal" style="position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);display:none;align-items:center;justify-content:center;z-index:1000;">
                <div style="background:white;border-radius:20px;padding:32px;width:90%;max-width:460px;box-shadow:0 20px 60px rgba(45,95,63,0.3);">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                        <div>
                            <h2 style="font-size:20px;font-weight:700;color:#1A1A2A;margin:0 0 4px 0;font-family:'Inter',sans-serif;">File to Notes</h2>
                            <p style="font-size:12px;color:#6B7280;margin:0;font-family:'Inter',sans-serif;">Upload a PDF and AI will turn it into clean, readable notes</p>
                        </div>
                        <button onclick="notesPage.closeFileToNote()" style="background:transparent;border:none;color:#6B7280;font-size:20px;cursor:pointer;width:32px;height:32px;display:flex;align-items:center;justify-content:center;border-radius:50%;flex-shrink:0;" onmouseover="this.style.background='#F1F8F4'" onmouseout="this.style.background='transparent'">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>

                    <div id="fileToNoteDropzone" style="border:2px dashed #D1D5DB;border-radius:12px;padding:28px 20px;text-align:center;cursor:pointer;transition:all 0.2s;background:#F9FAFB;margin:20px 0;" onclick="document.getElementById('fileToNoteInput').click()" ondragover="event.preventDefault();this.style.borderColor='#2D5F3F';this.style.background='#F1F8F4';" ondragleave="this.style.borderColor='#D1D5DB';this.style.background='#F9FAFB';" ondrop="notesPage.handleFileToNoteDrop(event)">
                        <i id="fileToNoteIcon" class="fas fa-file-pdf" style="font-size:32px;color:#DC2626;margin-bottom:10px;display:block;"></i>
                        <p id="fileToNoteLabel" style="font-size:14px;font-weight:600;color:#374151;margin:0 0 4px 0;font-family:'Inter',sans-serif;">Click to upload or drag &amp; drop</p>
                        <p style="font-size:12px;color:#9CA3AF;margin:0;font-family:'Inter',sans-serif;">PDF only &middot; Max 10MB</p>
                        <input type="file" id="fileToNoteInput" accept=".pdf" style="display:none;" onchange="notesPage.handleFileToNoteSelect(event)">
                    </div>

                    <div style="display:flex;gap:10px;justify-content:flex-end;">
                        <button onclick="notesPage.closeFileToNote()" class="convert-btn-cancel">Cancel</button>
                        <button id="fileToNoteSubmitBtn" onclick="notesPage.submitFileToNote()" class="convert-btn-submit" disabled style="opacity:0.5;cursor:not-allowed;">
                            <i class="fas fa-file-import"></i> Convert to Notes
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    renderNotesList() {
        if (this.notes.length === 0) {
            return '<div class="empty-notes">No notes yet</div>';
        }

        return this.notes.map(note => {
            const tags = note.tags ? note.tags.split(',').filter(t => t.trim()) : [];
            const tagDotsHtml = tags.length > 0 ? `
                <div class="note-item-tags">
                    ${tags.slice(0, 3).map(() => '<div class="note-tag-dot"></div>').join('')}
                    ${tags.length > 3 ? `<span class="note-tag-more">+${tags.length - 3}</span>` : ''}
                </div>
            ` : '';
            
            return `
                <div class="note-item ${this.currentNote?.id === note.id ? 'active' : ''}" 
                    onclick="notesPage.loadNote(${note.id})">
                    <div class="note-item-title">${note.title || 'Untitled'}</div>
                    <div class="note-item-preview">${this.getPreview(note.content)}</div>
                    <div class="note-item-date">${this.formatDate(note.updated_at)}</div>
                    ${tagDotsHtml}
                </div>
            `;
        }).join('');
    }

    async fetchNotes() {
        try {
            return await this.app.apiCall('/api/notes');
        } catch (error) {
            this.app.showToast('Failed to load notes', 'error');
            return [];
        }
    }

    async fetchSubjects() {
        try {
            return await this.app.apiCall('/api/subjects');
        } catch (error) {
            console.error('Failed to load subjects:', error);
            return [];
        }
    }

    createNewNote() {
        this.currentNote = { id: null, title: '', content: '', tags: '' };
        this.currentTags = [];
        this.showEditor();
    }

    async loadNote(id) {
        try {
            this.currentNote = await this.app.apiCall(`/api/notes/${id}`);
            this.showEditor();
        } catch (error) {
            this.app.showToast('Failed to load note', 'error');
        }
    }

    showEditor() {
        const editorArea = document.getElementById('editorArea');
        
        // Fade out first if already visible
        if (editorArea.style.display === 'flex') {
            editorArea.style.opacity = '0';
            setTimeout(() => {
                this.populateEditor();
                editorArea.style.opacity = '1';
            }, 150);
        } else {
            document.getElementById('editorEmpty').style.display = 'none';
            editorArea.style.display = 'flex';
            editorArea.style.opacity = '0';
            setTimeout(() => {
                this.populateEditor();
                editorArea.style.opacity = '1';
            }, 10);
        }
    }

    populateEditor() {
        const titleInput = document.getElementById('noteTitle');
        const textarea = document.getElementById('noteContent');
        
        titleInput.value = this.currentNote.title || '';
        textarea.value = this.currentNote.content || '';
        
        this.currentTags = this.currentNote.tags ? this.currentNote.tags.split(',').filter(t => t.trim()) : [];
        this.renderTags();
        
        if (this.currentNote.updated_at) {
            document.getElementById('noteDate').textContent = 
                `Last updated: ${this.formatDate(this.currentNote.updated_at)}`;
        } else {
            document.getElementById('noteDate').textContent = 'New note';
        }

        this.updateWordCount();
        this.updateNotesList();
        this.setSaveStatus('saved');

        textarea.oninput = () => {
            this.updateWordCount();
            this.triggerAutoSave();
        };
        
        titleInput.oninput = () => {
            this.triggerAutoSave();
        };
    }

    updateWordCount() {
        const content = document.getElementById('noteContent').value;
        const words = content.trim().split(/\s+/).filter(w => w.length > 0).length;
        document.getElementById('wordCount').textContent = `${words} word${words !== 1 ? 's' : ''}`;
    }

    triggerAutoSave() {
        this.setSaveStatus('unsaved');
        clearTimeout(this.autoSaveTimer);
        this.autoSaveTimer = setTimeout(() => this.autoSaveNote(), 2000);
    }

    setSaveStatus(status) {
        const statusEl = document.getElementById('saveStatus');
        if (!statusEl) return;
        
        this.saveStatus = status;
        const messages = {
            unsaved: 'Unsaved changes...',
            saving: 'Saving...',
            saved: 'Saved ✓'
        };
        
        statusEl.textContent = messages[status] || '';
        statusEl.className = status === 'saved' ? '' : 'visible';
        
        if (status === 'saved') {
            setTimeout(() => statusEl.classList.remove('visible'), 2000);
        }
    }

    async autoSaveNote() {
        const title = document.getElementById('noteTitle').value.trim();
        const content = document.getElementById('noteContent').value.trim();
        const tags = this.currentTags.join(',');

        if (!title) return;

        this.setSaveStatus('saving');
        try {
            if (this.currentNote.id) {
                await this.app.apiCall(`/api/notes/${this.currentNote.id}`, {
                    method: 'PUT',
                    body: JSON.stringify({ title, content, tags })
                });
            } else {
                const newNote = await this.app.apiCall('/api/notes', {
                    method: 'POST',
                    body: JSON.stringify({ title, content, tags })
                });
                this.currentNote.id = newNote.id;
            }

            this.notes = await this.fetchNotes();
            this.updateNotesList();
            this.setSaveStatus('saved');
        } catch (error) {
            this.setSaveStatus('unsaved');
        }
    }

    async saveNote() {
        const title = document.getElementById('noteTitle').value.trim();
        const content = document.getElementById('noteContent').value.trim();
        const tags = this.currentTags.join(',');

        if (!title) {
            this.app.showToast('Please enter a title', 'error');
            return;
        }

        this.app.showLoading();
        try {
            if (this.currentNote.id) {
                await this.app.apiCall(`/api/notes/${this.currentNote.id}`, {
                    method: 'PUT',
                    body: JSON.stringify({ title, content, tags })
                });
                this.app.showToast('Note updated', 'success');
            } else {
                const newNote = await this.app.apiCall('/api/notes', {
                    method: 'POST',
                    body: JSON.stringify({ title, content, tags })
                });
                this.currentNote.id = newNote.id;
                this.app.showToast('Note created', 'success');
            }

            this.notes = await this.fetchNotes();
            this.updateNotesList();
            this.app.hideLoading();
        } catch (error) {
            this.app.hideLoading();
            this.app.showToast('Failed to save note', 'error');
        }
    }

    async deleteNote() {
        if (!this.currentNote.id) return;

        const confirmed = await ConfirmModal.show({
            title: 'Delete Note',
            message: 'Are you sure you want to delete this note? This action cannot be undone.',
            confirmText: 'Delete',
            cancelText: 'Cancel',
            type: 'danger',
            icon: 'trash'
        });

        if (!confirmed) return;

        this.app.showLoading();
        try {
            await this.app.apiCall(`/api/notes/${this.currentNote.id}`, { method: 'DELETE' });
            this.app.hideLoading();
            this.app.showToast('Note deleted', 'success');
            
            this.notes = await this.fetchNotes();
            this.currentNote = null;
            
            document.getElementById('editorArea').style.display = 'none';
            document.getElementById('editorEmpty').style.display = 'flex';
            this.updateNotesList();
        } catch (error) {
            this.app.hideLoading();
            this.app.showToast('Failed to delete note', 'error');
        }
    }

    async convertToReviewer() {
        if (!this.currentNote.id) {
            this.app.showToast('Please save the note first', 'error');
            return;
        }

        if (this.subjects.length === 0) {
            this.app.showToast('Please add subjects in Library first', 'error');
            return;
        }

        document.getElementById('convertModal').classList.add('visible');
    }

    closeConvertModal() {
        document.getElementById('convertModal').classList.remove('visible');
        document.getElementById('convertForm').reset();
    }

    async submitConvertForm(event) {
        event.preventDefault();
        
        const subject = document.getElementById('convertSubject').value.trim();
        const grade_level = document.getElementById('convertGradeLevel').value;
        const difficulty = document.getElementById('convertDifficulty').value;

        if (!subject || !grade_level || !difficulty) {
            this.app.showToast('Please fill in all fields', 'error');
            return;
        }

        this.closeConvertModal();
        this.app.showLoading('AI is converting your note to a reviewer...');
        
        try {
            await this.app.apiCall(`/api/notes/${this.currentNote.id}/convert`, {
                method: 'POST',
                body: JSON.stringify({ subject, grade_level, difficulty })
            });
            this.app.hideLoading();
            this.app.showToast('Note converted to reviewer!', 'success');
            setTimeout(() => this.app.loadPage('library'), 1500);
        } catch (error) {
            this.app.hideLoading();
            this.app.showToast('Failed to convert note', 'error');
        }
    }

    async toggleSummary() {
        const panel = document.getElementById('summaryPanel');
        const isVisible = panel.classList.contains('visible');
        
        if (isVisible) {
            panel.classList.remove('visible');
            return;
        }
        
        const content = document.getElementById('noteContent').value.trim();
        if (!content) {
            this.app.showToast('Write something first before summarizing', 'error');
            return;
        }
        
        panel.classList.add('visible');
        await this.generateSummary(content);
    }

    async generateSummary(content) {
        const summaryContent = document.getElementById('summaryContent');
        summaryContent.innerHTML = `
            <div class="summary-skeleton">
                <div class="skeleton-line"></div>
                <div class="skeleton-line"></div>
                <div class="skeleton-line"></div>
            </div>
        `;
        
        try {
            const response = await this.app.apiCall('/api/notes/summarize', {
                method: 'POST',
                body: JSON.stringify({ content })
            });
            
            const summary = response.summary;
            const lines = summary.split('\n').filter(line => line.trim());
            
            summaryContent.innerHTML = '<ul>' + lines.map(line => {
                const cleaned = line.replace(/^[•\-*\d+\.)]\s*/, '').trim();
                return cleaned ? `<li>${cleaned}</li>` : '';
            }).filter(l => l).join('') + '</ul>';
        } catch (error) {
            summaryContent.innerHTML = '<p style="color: #DC2626; font-size: 14px;">Failed to generate summary. Please try again.</p>';
        }
    }

    handleTagInput(event) {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        
        const input = document.getElementById('tagInput');
        const tag = input.value.trim();
        
        if (!tag) return;
        
        if (this.currentTags.length >= 5) {
            this.app.showToast('Maximum 5 tags allowed', 'error');
            return;
        }
        
        if (this.currentTags.includes(tag)) {
            this.app.showToast('Tag already exists', 'error');
            return;
        }
        
        this.currentTags.push(tag);
        input.value = '';
        this.renderTags();
        this.triggerAutoSave();
    }

    removeTag(tag) {
        this.currentTags = this.currentTags.filter(t => t !== tag);
        this.renderTags();
        this.triggerAutoSave();
    }

    renderTags() {
        const container = document.getElementById('tagChips');
        if (!container) return;
        
        container.innerHTML = this.currentTags.map(tag => `
            <div class="tag-chip">
                ${tag}
                <i class="fas fa-times" onclick="notesPage.removeTag('${tag}')"></i>
            </div>
        `).join('');
    }

    searchNotes(query) {
        const filtered = this.notes.filter(note => {
            const tags = note.tags || '';
            return note.title.toLowerCase().includes(query.toLowerCase()) ||
                   note.content.toLowerCase().includes(query.toLowerCase()) ||
                   tags.toLowerCase().includes(query.toLowerCase());
        });

        const listHtml = filtered.length > 0 
            ? filtered.map(note => {
                const tags = note.tags ? note.tags.split(',').filter(t => t.trim()) : [];
                const tagDotsHtml = tags.length > 0 ? `
                    <div class="note-item-tags">
                        ${tags.slice(0, 3).map(() => '<div class="note-tag-dot"></div>').join('')}
                        ${tags.length > 3 ? `<span class="note-tag-more">+${tags.length - 3}</span>` : ''}
                    </div>
                ` : '';
                
                return `
                    <div class="note-item ${this.currentNote?.id === note.id ? 'active' : ''}" 
                        onclick="notesPage.loadNote(${note.id})">
                        <div class="note-item-title">${note.title || 'Untitled'}</div>
                        <div class="note-item-preview">${this.getPreview(note.content)}</div>
                        <div class="note-item-date">${this.formatDate(note.updated_at)}</div>
                        ${tagDotsHtml}
                    </div>
                `;
            }).join('')
            : '<div class="empty-notes">No notes found</div>';

        document.getElementById('notesList').innerHTML = listHtml;
    }

    updateNotesList() {
        document.getElementById('notesList').innerHTML = this.renderNotesList();
    }

    getPreview(content) {
        if (!content) return 'No content';
        return content.substring(0, 80) + (content.length > 80 ? '...' : '');
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffTime = Math.abs(now - date);
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 0) {
            const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
            if (diffHours === 0) {
                const diffMinutes = Math.floor(diffTime / (1000 * 60));
                return diffMinutes <= 1 ? 'Just now' : `${diffMinutes} minutes ago`;
            }
            return diffHours === 1 ? '1 hour ago' : `${diffHours} hours ago`;
        }
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays} days ago`;
        
        return date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric', 
            year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined 
        });
    }

    openQuickAction(type) {
        if (!this.currentNote?.id) {
            this.app.showToast('Please save the note first', 'error');
            return;
        }
        this._quickActionType = type;
        const isFlashcards = type === 'flashcards';
        document.getElementById('quickActionTitle').textContent = isFlashcards ? 'Generate Flashcards' : 'Generate Exam';
        document.getElementById('quickActionCardCountGroup').style.display = isFlashcards ? 'block' : 'none';
        document.getElementById('quickActionSubmitBtn').innerHTML = isFlashcards
            ? '<i class="fas fa-layer-group"></i> Generate Flashcards'
            : '<i class="fas fa-file-alt"></i> Generate Exam';
        document.getElementById('quickActionModal').style.display = 'flex';
    }

    closeQuickAction() {
        document.getElementById('quickActionModal').style.display = 'none';
    }

    async submitQuickAction() {
        const difficulty = document.getElementById('quickActionDifficulty').value;
        const type = this._quickActionType;
        this.closeQuickAction();

        if (type === 'flashcards') {
            const card_count = parseInt(document.getElementById('quickActionCardCount').value) || 10;
            this.app.showLoading('AI is generating flashcards from your note...');
            try {
                const res = await this.app.apiCall(`/api/notes/${this.currentNote.id}/to-flashcards`, {
                    method: 'POST',
                    body: JSON.stringify({ difficulty, card_count })
                });
                this.app.hideLoading();
                this.app.showToast(`${res.count} flashcards generated!`, 'success');
                localStorage.setItem('selectedReviewerId', res.reviewerId);
                this.app.loadPage('flashcards');
            } catch (error) {
                this.app.hideLoading();
                this.app.showToast(error.message || 'Failed to generate flashcards', 'error');
            }
        } else {
            this.app.showLoading('AI is generating exam from your note...');
            try {
                const res = await this.app.apiCall(`/api/notes/${this.currentNote.id}/to-exam`, {
                    method: 'POST',
                    body: JSON.stringify({ difficulty })
                });
                this.app.hideLoading();
                this.app.showToast('Exam ready!', 'success');
                // Pass exam session data to exam page via localStorage
                localStorage.setItem('noteExamSession', JSON.stringify(res));
                this.app.loadPage('exam');
            } catch (error) {
                this.app.hideLoading();
                this.app.showToast(error.message || 'Failed to generate exam', 'error');
            }
        }
    }

    openFileToNote() {
        this._fileToNoteFile = null;
        document.getElementById('fileToNoteModal').style.display = 'flex';
    }

    closeFileToNote() {
        document.getElementById('fileToNoteModal').style.display = 'none';
        document.getElementById('fileToNoteInput').value = '';
        document.getElementById('fileToNoteLabel').textContent = 'Click to upload or drag & drop';
        document.getElementById('fileToNoteIcon').className = 'fas fa-file-pdf';
        document.getElementById('fileToNoteIcon').style.color = '#DC2626';
        const btn = document.getElementById('fileToNoteSubmitBtn');
        btn.disabled = true;
        btn.style.opacity = '0.5';
        btn.style.cursor = 'not-allowed';
        const dz = document.getElementById('fileToNoteDropzone');
        dz.style.borderColor = '#D1D5DB';
        dz.style.background = '#F9FAFB';
        this._fileToNoteFile = null;
    }

    handleFileToNoteSelect(event) {
        const file = event.target.files[0];
        if (file) this._setFileToNoteFile(file);
    }

    handleFileToNoteDrop(event) {
        event.preventDefault();
        const file = event.dataTransfer.files[0];
        if (file && file.type === 'application/pdf') {
            this._setFileToNoteFile(file);
        } else {
            this.app.showToast('Only PDF files are allowed', 'error');
        }
        const dz = document.getElementById('fileToNoteDropzone');
        dz.style.borderColor = '#D1D5DB';
        dz.style.background = '#F9FAFB';
    }

    _setFileToNoteFile(file) {
        this._fileToNoteFile = file;
        document.getElementById('fileToNoteLabel').textContent = file.name;
        document.getElementById('fileToNoteIcon').className = 'fas fa-check-circle';
        document.getElementById('fileToNoteIcon').style.color = '#2D5F3F';
        const dz = document.getElementById('fileToNoteDropzone');
        dz.style.borderColor = '#2D5F3F';
        dz.style.background = '#F1F8F4';
        const btn = document.getElementById('fileToNoteSubmitBtn');
        btn.disabled = false;
        btn.style.opacity = '1';
        btn.style.cursor = 'pointer';
    }

    async submitFileToNote() {
        if (!this._fileToNoteFile) return;
        const file = this._fileToNoteFile;
        this.closeFileToNote();
        this.app.showLoading('AI is converting your PDF into notes...');
        try {
            const formData = new FormData();
            formData.append('pdf', file);

            const response = await fetch('http://localhost:3000/api/notes/file-to-note', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${this.app.token}` },
                body: formData
            });
            if (!response.ok) {
                const text = await response.text();
                let msg = 'Failed to convert file to notes';
                try { msg = JSON.parse(text).error || msg; } catch {}
                throw new Error(msg);
            }
            const res = await response.json();

            this.app.hideLoading();
            this.app.showToast('PDF converted to notes!', 'success');
            this.notes = await this.fetchNotes();
            this.updateNotesList();
            this.currentNote = { id: res.id, title: res.title, content: res.content, tags: 'from-pdf' };
            this.showEditor();
        } catch (error) {
            this.app.hideLoading();
            this.app.showToast(error.message || 'Failed to convert file to notes', 'error');
        }
    }

    async afterRender() {
        // Initialize all custom selects after page renders
        setTimeout(() => {
            CustomSelectHelper.replaceAllSelects(document.getElementById('page-content'));
        }, 100);
    }
}
