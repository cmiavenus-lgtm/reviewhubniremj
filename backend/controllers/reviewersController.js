const db = require('../config/database');
const groqService = require('../services/groqService');
const pdfService = require('../services/pdfService');
const { validateRequired } = require('../utils/validators');

// Helper: Log activity
const logActivity = async (userId, reviewerId, actionType, title, description) => {
    try {
        await db.query(
            'INSERT INTO activities (user_id, reviewer_id, action_type, title, description) VALUES (?, ?, ?, ?, ?)',
            [userId, reviewerId, actionType, title, description]
        );
    } catch (error) {
        console.error('Log activity error:', error);
    }
};

// GET all reviewers
exports.getAllReviewers = async (req, res, next) => {
    try {
        const [reviewers] = await db.query(
            `SELECT r.id, r.title, r.subject, r.grade_level, r.difficulty, r.created_at,
                    (SELECT COUNT(*) FROM flashcards WHERE reviewer_id = r.id AND user_id = r.user_id) as flashcard_count
             FROM reviewers r
             WHERE r.user_id = ?
             ORDER BY r.created_at DESC`,
            [req.userId]
        );
        
        res.json(reviewers);
    } catch (error) {
        next(error);
    }
};

// GET single reviewer
exports.getReviewer = async (req, res, next) => {
    try {
        const [reviewers] = await db.query(
            'SELECT * FROM reviewers WHERE id = ? AND user_id = ?',
            [req.params.id, req.userId]
        );
        
        if (reviewers.length === 0) {
            return res.status(404).json({ error: 'Reviewer not found' });
        }
        
        const reviewer = reviewers[0];
        
        // Handle different content types
        let content;
        
        if (typeof reviewer.content === 'object' && !Buffer.isBuffer(reviewer.content)) {
            content = reviewer.content;
        } else {
            let contentString = reviewer.content;
            if (Buffer.isBuffer(contentString)) {
                contentString = contentString.toString('utf8');
            }
            
            if (typeof contentString === 'string' && contentString.includes('[object Object]')) {
                return res.status(500).json({ 
                    error: 'This reviewer has corrupted data. Please delete it and create a new one.',
                    corrupted: true
                });
            }
            
            try {
                content = JSON.parse(contentString);
            } catch (parseError) {
                return res.status(500).json({ 
                    error: 'This reviewer has invalid data. Please delete it and create a new one.',
                    corrupted: true
                });
            }
        }
        
        reviewer.content = content;
        res.json(reviewer);
    } catch (error) {
        next(error);
    }
};

// POST generate reviewer with AI
exports.generateReviewer = async (req, res, next) => {
    try {
        const { topic, subject, grade_level, difficulty, notes_text, card_count } = req.body;
        
        if (!topic || !subject || !grade_level || !difficulty) {
            return res.status(400).json({ error: 'Topic, subject, grade level, and difficulty are required' });
        }
        
        let numCards = parseInt(card_count) || 10;
        if (numCards < 1) numCards = 1;
        if (numCards > 20) numCards = 20;
        
        const reviewerContent = await groqService.generateReviewerContent(
            topic,
            subject,
            grade_level,
            difficulty,
            notes_text || '',
            numCards
        );
        
        reviewerContent.questions = [];
        
        const [result] = await db.query(
            'INSERT INTO reviewers (user_id, title, subject, grade_level, difficulty, content) VALUES (?, ?, ?, ?, ?, ?)',
            [req.userId, reviewerContent.title, subject, grade_level, difficulty, JSON.stringify(reviewerContent)]
        );
        
        await logActivity(req.userId, result.insertId, 'created', reviewerContent.title, `Created ${subject} reviewer for ${grade_level}`);
        
        res.status(201).json({
            message: 'Reviewer generated successfully',
            reviewerId: result.insertId,
            reviewer: {
                id: result.insertId,
                title: reviewerContent.title,
                subject,
                grade_level,
                difficulty,
                content: reviewerContent
            }
        });
    } catch (error) {
        if (error.status === 429) {
            return res.status(429).json({ 
                error: 'AI rate limit reached. Please try again in about 1 hour or upgrade your Groq API plan.',
                retryAfter: error.headers?.['retry-after']
            });
        }
        next(error);
    }
};

// POST upload PDF and generate reviewer
exports.uploadReviewer = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'PDF file is required' });
        }
        
        const subject = Array.isArray(req.body.subject) ? req.body.subject[0] : req.body.subject;
        const grade_level = Array.isArray(req.body.grade_level) ? req.body.grade_level[0] : req.body.grade_level;
        const difficulty = Array.isArray(req.body.difficulty) ? req.body.difficulty[0] : req.body.difficulty;
        const card_count = Array.isArray(req.body.card_count) ? req.body.card_count[0] : req.body.card_count;
        
        if (!subject || !grade_level || !difficulty) {
            return res.status(400).json({ error: 'Subject, grade level, and difficulty are required' });
        }
        
        const pdfText = await pdfService.parsePDF(req.file.path);
        
        if (!pdfText || pdfText.trim().length === 0) {
            return res.status(400).json({ error: 'Could not extract text from PDF' });
        }
        
        let numCards = parseInt(card_count) || 10;
        if (numCards < 1) numCards = 1;
        if (numCards > 20) numCards = 20;
        
        const reviewerContent = await groqService.generateReviewerContent(
            'PDF Content',
            subject,
            grade_level,
            difficulty,
            pdfText,
            numCards
        );
        
        reviewerContent.questions = [];
        
        const [result] = await db.query(
            'INSERT INTO reviewers (user_id, title, subject, grade_level, difficulty, content) VALUES (?, ?, ?, ?, ?, ?)',
            [req.userId, reviewerContent.title, subject, grade_level, difficulty, JSON.stringify(reviewerContent)]
        );
        
        await logActivity(req.userId, result.insertId, 'created', reviewerContent.title, `Uploaded PDF and created ${subject} reviewer`);
        
        res.status(201).json({
            message: 'Reviewer generated from PDF successfully',
            reviewerId: result.insertId,
            reviewer: {
                id: result.insertId,
                title: reviewerContent.title,
                subject,
                grade_level,
                difficulty,
                content: reviewerContent
            }
        });
    } catch (error) {
        if (error.status === 429) {
            return res.status(429).json({ 
                error: 'AI rate limit reached. Please try again in about 1 hour or upgrade your Groq API plan.',
                retryAfter: error.headers?.['retry-after']
            });
        }
        next(error);
    }
};

// POST create manual reviewer
exports.createManualReviewer = async (req, res, next) => {
    try {
        const { title, subject, grade_level, difficulty, content } = req.body;
        
        if (!title || !subject || !grade_level || !difficulty || !content) {
            return res.status(400).json({ error: 'All fields are required' });
        }
        
        if (!content.overview || !content.key_concepts || !content.main_content || !content.important_reminders) {
            return res.status(400).json({ error: 'Invalid content structure' });
        }

        content.questions = [];
        
        const [result] = await db.query(
            'INSERT INTO reviewers (user_id, title, subject, grade_level, difficulty, content) VALUES (?, ?, ?, ?, ?, ?)',
            [req.userId, title, subject, grade_level, difficulty, JSON.stringify(content)]
        );
        
        await logActivity(req.userId, result.insertId, 'created', title, `Manually created ${subject} reviewer`);
        
        res.status(201).json({
            message: 'Reviewer created successfully',
            reviewerId: result.insertId
        });
    } catch (error) {
        next(error);
    }
};

// PUT update reviewer
exports.updateReviewer = async (req, res, next) => {
    try {
        const { title, subject, grade_level, difficulty, content } = req.body;

        const [reviewers] = await db.query(
            'SELECT id FROM reviewers WHERE id = ? AND user_id = ?',
            [req.params.id, req.userId]
        );
        if (reviewers.length === 0) return res.status(404).json({ error: 'Reviewer not found' });

        const updates = {};
        if (title) updates.title = title;
        if (subject) updates.subject = subject;
        if (grade_level) updates.grade_level = grade_level;
        if (difficulty) updates.difficulty = difficulty;
        if (content) updates.content = JSON.stringify(content);

        if (Object.keys(updates).length === 0) return res.status(400).json({ error: 'No fields to update' });

        const setClauses = Object.keys(updates).map(k => `${k} = ?`).join(', ');
        await db.query(
            `UPDATE reviewers SET ${setClauses} WHERE id = ? AND user_id = ?`,
            [...Object.values(updates), req.params.id, req.userId]
        );

        await logActivity(req.userId, req.params.id, 'edited', updates.title || title, `Updated reviewer`);
        res.json({ message: 'Reviewer updated successfully' });
    } catch (error) {
        next(error);
    }
};

// DELETE reviewer
exports.deleteReviewer = async (req, res, next) => {
    try {
        const [reviewers] = await db.query(
            'SELECT title, subject FROM reviewers WHERE id = ? AND user_id = ?',
            [req.params.id, req.userId]
        );
        
        if (reviewers.length === 0) {
            return res.status(404).json({ error: 'Reviewer not found' });
        }
        
        const { title, subject } = reviewers[0];
        
        await db.query('DELETE FROM flashcards WHERE reviewer_id = ? AND user_id = ?', [req.params.id, req.userId]);
        await db.query('DELETE FROM reviewers WHERE id = ? AND user_id = ?', [req.params.id, req.userId]);
        
        await logActivity(req.userId, null, 'deleted', title, `Deleted ${subject} reviewer`);
        
        res.json({ message: 'Reviewer deleted successfully' });
    } catch (error) {
        next(error);
    }
};

// GET recent activity
exports.getActivity = async (req, res, next) => {
    try {
        const [activities] = await db.query(
            'SELECT * FROM activities WHERE user_id = ? ORDER BY created_at DESC LIMIT 10',
            [req.userId]
        );
        
        res.json(activities);
    } catch (error) {
        next(error);
    }
};

// POST log activity
exports.logActivityManual = async (req, res, next) => {
    try {
        const { reviewer_id, action_type, title, description } = req.body;
        
        await logActivity(req.userId, reviewer_id, action_type, title, description);
        
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
};
