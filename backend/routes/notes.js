const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const Groq = require('groq-sdk');
const db = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { parsePDF } = require('../services/pdfService');

const router = express.Router();

// Multer for PDF uploads
const uploadsDir = path.join(__dirname, '../../uploads');
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') cb(null, true);
        else cb(new Error('Only PDF files are allowed'));
    },
    limits: { fileSize: 10 * 1024 * 1024 }
});

// Initialize Groq client
let groqClient = null;
const getGroqClient = () => {
    if (!groqClient) {
        groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
    }
    return groqClient;
};

// Helper: Generate reviewer with Groq AI
const generateReviewerWithAI = async (topic, subject, grade_level, difficulty, content, numConcepts = 10) => {
    const prompt = `Create a comprehensive study reviewer for the following:
Topic: ${topic}
Subject: ${subject}
Grade Level: ${grade_level}
Difficulty: ${difficulty}
Source Content: ${content || 'Generate from topic knowledge'}

Return ONLY this JSON structure:
{
  "title": "...",
  "overview": "3-5 paragraph explanation of the topic",
  "key_concepts": [{ "term": "...", "definition": "..." }],
  "main_content": [{ "subtopic": "...", "explanation": "...", "bullet_points": ["..."] }],
  "important_reminders": ["..."],
  "questions": [
    { "type": "multiple_choice", "question": "...", "choices": ["A. ...", "B. ...", "C. ...", "D. ..."], "answer": "A" },
    { "type": "true_or_false", "question": "...", "answer": "True" },
    { "type": "identification", "question": "...", "answer": "..." },
    { "type": "short_answer", "question": "...", "answer": "..." }
  ]
}

Generate at least ${numConcepts} key_concepts. Also generate at least: 5 multiple choice, 5 true/false, 5 identification, 3 short answer questions.`;

    const completion = await getGroqClient().chat.completions.create({
        messages: [
            {
                role: 'system',
                content: 'You are an expert Filipino teacher and reviewer maker. Generate study reviewers in valid JSON only. No markdown. No text outside the JSON object. Follow the exact structure provided.'
            },
            { role: 'user', content: prompt }
        ],
        model: 'llama-3.3-70b-versatile',
        temperature: 0.7,
        max_tokens: 8192
    });

    const aiResponse = completion.choices[0].message.content.trim();
    
    // Remove markdown code blocks if present
    let jsonString = aiResponse;
    if (jsonString.startsWith('```')) {
        jsonString = jsonString.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    }
    
    return JSON.parse(jsonString);
};

// POST /api/notes/file-to-note - Extract PDF and save as a note
router.post('/file-to-note', authenticateToken, upload.single('pdf'), async (req, res) => {
    let filePath = null;
    try {
        if (!req.file) return res.status(400).json({ error: 'PDF file is required' });
        filePath = req.file.path;

        const rawText = await parsePDF(filePath);
        await fs.unlink(filePath).catch(() => {});
        filePath = null;

        if (!rawText || rawText.trim().length === 0)
            return res.status(400).json({ error: 'Could not extract text from PDF. Make sure it is a text-based PDF.' });

        const completion = await getGroqClient().chat.completions.create({
            messages: [
                {
                    role: 'system',
                    content: 'You are a helpful study assistant. Your job is to take raw extracted PDF text and rewrite it as clean, well-structured study notes. Preserve all the original information. Use clear paragraphs and plain text — no markdown symbols like **, ##, or bullet dashes. Just clean readable text with natural line breaks between sections.'
                },
                {
                    role: 'user',
                    content: `Clean up and reformat this extracted PDF text into well-structured study notes. Keep all the content but make it readable and organized:\n\n${rawText.substring(0, 12000)}`
                }
            ],
            model: 'llama-3.3-70b-versatile',
            temperature: 0.3,
            max_tokens: 4096
        });

        const noteContent = completion.choices[0].message.content.trim();
        const noteTitle = req.file.originalname.replace(/\.pdf$/i, '').replace(/[-_]/g, ' ');

        const [result] = await db.query(
            'INSERT INTO notes (user_id, title, content, tags) VALUES (?, ?, ?, ?)',
            [req.userId, noteTitle, noteContent, 'from-pdf']
        );

        res.status(201).json({ id: result.insertId, title: noteTitle, content: noteContent });
    } catch (error) {
        if (filePath) await fs.unlink(filePath).catch(() => {});
        console.error('File to note error:', error);
        res.status(500).json({ error: 'Failed to convert file to note' });
    }
});

// POST /api/notes/summarize - Summarize note content with AI
router.post('/summarize', authenticateToken, async (req, res) => {
    try {
        const { content } = req.body;
        if (!content) return res.status(400).json({ error: 'Content is required' });
        const completion = await getGroqClient().chat.completions.create({
            messages: [
                { role: 'system', content: 'You are a helpful study assistant. Summarize notes concisely in bullet points.' },
                { role: 'user', content: `Summarize these study notes concisely in 3-5 bullet points. Be specific and focus on key concepts.\n\n${content}` }
            ],
            model: 'llama-3.3-70b-versatile',
            temperature: 0.5,
            max_tokens: 500
        });
        res.json({ summary: completion.choices[0].message.content.trim() });
    } catch (error) {
        console.error('Summarize note error:', error);
        res.status(500).json({ error: 'Failed to generate summary' });
    }
});

// GET /api/notes - Get all notes for user
router.get('/', authenticateToken, async (req, res) => {
    try {
        const [notes] = await db.query(
            'SELECT id, title, content, tags, created_at, updated_at FROM notes WHERE user_id = ? ORDER BY updated_at DESC',
            [req.userId]
        );
        
        res.json(notes);
    } catch (error) {
        console.error('Get notes error:', error);
        res.status(500).json({ error: 'Failed to fetch notes' });
    }
});

// GET /api/notes/:id - Get single note
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const [notes] = await db.query(
            'SELECT * FROM notes WHERE id = ? AND user_id = ?',
            [req.params.id, req.userId]
        );
        
        if (notes.length === 0) {
            return res.status(404).json({ error: 'Note not found' });
        }
        
        res.json(notes[0]);
    } catch (error) {
        console.error('Get note error:', error);
        res.status(500).json({ error: 'Failed to fetch note' });
    }
});

// POST /api/notes - Create note
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { title, content, tags = '' } = req.body;
        
        if (!title || !content) {
            return res.status(400).json({ error: 'Title and content are required' });
        }
        
        const [result] = await db.query(
            'INSERT INTO notes (user_id, title, content, tags) VALUES (?, ?, ?, ?)',
            [req.userId, title, content, tags]
        );
        
        res.status(201).json({
            message: 'Note created successfully',
            id: result.insertId,
            noteId: result.insertId,
            note: {
                id: result.insertId,
                title,
                content,
                tags,
                created_at: new Date(),
                updated_at: new Date()
            }
        });
    } catch (error) {
        console.error('Create note error:', error);
        res.status(500).json({ error: 'Failed to create note' });
    }
});

// PUT /api/notes/:id - Update note
router.put('/:id', authenticateToken, async (req, res) => {
    try {
        const { title, content, tags = '' } = req.body;
        
        if (!title || !content) {
            return res.status(400).json({ error: 'Title and content are required' });
        }
        
        const [result] = await db.query(
            'UPDATE notes SET title = ?, content = ?, tags = ?, updated_at = NOW() WHERE id = ? AND user_id = ?',
            [title, content, tags, req.params.id, req.userId]
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Note not found' });
        }
        
        res.json({ message: 'Note updated successfully' });
    } catch (error) {
        console.error('Update note error:', error);
        res.status(500).json({ error: 'Failed to update note' });
    }
});

// DELETE /api/notes/:id - Delete note
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const [result] = await db.query(
            'DELETE FROM notes WHERE id = ? AND user_id = ?',
            [req.params.id, req.userId]
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Note not found' });
        }
        
        res.json({ message: 'Note deleted successfully' });
    } catch (error) {
        console.error('Delete note error:', error);
        res.status(500).json({ error: 'Failed to delete note' });
    }
});

// POST /api/notes/:id/to-flashcards - Generate flashcards directly from note (no reviewer)
router.post('/:id/to-flashcards', authenticateToken, async (req, res) => {
    try {
        const { difficulty = 'Medium', card_count = 10 } = req.body;
        const [notes] = await db.query('SELECT * FROM notes WHERE id = ? AND user_id = ?', [req.params.id, req.userId]);
        if (notes.length === 0) return res.status(404).json({ error: 'Note not found' });
        const note = notes[0];

        let numCards = parseInt(card_count) || 10;
        if (numCards < 1) numCards = 1;
        if (numCards > 20) numCards = 20;

        const reviewerContent = await generateReviewerWithAI(note.title, 'Notes', 'College', difficulty, note.content, numCards);
        const keyConcepts = (reviewerContent.key_concepts || []).slice(0, numCards);

        // Save as a temporary note-based reviewer (no subject required)
        const [result] = await db.query(
            'INSERT INTO reviewers (user_id, title, subject, grade_level, difficulty, content) VALUES (?, ?, ?, ?, ?, ?)',
            [req.userId, note.title, 'Notes', 'College', difficulty, JSON.stringify({ ...reviewerContent, questions: [] })]
        );
        const reviewerId = result.insertId;

        // Delete any existing flashcards for this reviewer
        await db.query('DELETE FROM flashcards WHERE reviewer_id = ? AND user_id = ?', [reviewerId, req.userId]);

        // Insert flashcards
        for (const concept of keyConcepts) {
            await db.query(
                'INSERT INTO flashcards (reviewer_id, user_id, term, definition, card_type) VALUES (?, ?, ?, ?, ?)',
                [reviewerId, req.userId, concept.term, concept.definition, 'term']
            );
        }

        res.status(201).json({ reviewerId, count: keyConcepts.length });
    } catch (error) {
        console.error('Note to flashcards error:', error);
        res.status(500).json({ error: 'Failed to generate flashcards from note' });
    }
});

// POST /api/notes/:id/to-exam - Generate exam directly from note (no reviewer)
router.post('/:id/to-exam', authenticateToken, async (req, res) => {
    try {
        const { difficulty = 'Medium' } = req.body;
        const [notes] = await db.query('SELECT * FROM notes WHERE id = ? AND user_id = ?', [req.params.id, req.userId]);
        if (notes.length === 0) return res.status(404).json({ error: 'Note not found' });
        const note = notes[0];

        const reviewerContent = await generateReviewerWithAI(note.title, 'Notes', 'College', difficulty, note.content);

        // Save a temporary reviewer so exam submission can reference it
        const [result] = await db.query(
            'INSERT INTO reviewers (user_id, title, subject, grade_level, difficulty, content) VALUES (?, ?, ?, ?, ?, ?)',
            [req.userId, note.title, 'Notes', 'College', difficulty, JSON.stringify({ ...reviewerContent, questions: [] })]
        );
        const reviewerId = result.insertId;

        // Generate exam questions
        const groqService = require('../services/groqService');
        let examQuestions = await groqService.generateExamQuestions(reviewerContent);

        const typeOrder = { multiple_choice: 1, true_or_false: 2, identification: 3, short_answer: 4, essay: 5 };
        examQuestions.sort((a, b) => (typeOrder[a.type] || 9) - (typeOrder[b.type] || 9));

        const shuffled = [...examQuestions].sort(() => Math.random() - 0.5);
        const sessionId = `${req.userId}_${reviewerId}_${Date.now()}`;
        global.examSessions = global.examSessions || {};
        global.examSessions[sessionId] = shuffled;

        const questionsForClient = shuffled.map((q, i) => ({
            id: i, type: q.type, question: q.question, choices: q.choices || null, points: q.points || 1
        }));

        res.status(201).json({
            sessionId,
            reviewerId,
            reviewerTitle: note.title,
            totalQuestions: questionsForClient.length,
            questions: questionsForClient
        });
    } catch (error) {
        console.error('Note to exam error:', error);
        res.status(500).json({ error: 'Failed to generate exam from note' });
    }
});

// POST /api/notes/:id/convert - Convert note to reviewer
router.post('/:id/convert', authenticateToken, async (req, res) => {
    try {
        const { subject, grade_level, difficulty } = req.body;
        
        console.log('Convert request received:', { subject, grade_level, difficulty });
        
        if (!subject || !grade_level || !difficulty) {
            return res.status(400).json({ error: 'Subject, grade level, and difficulty are required' });
        }
        
        // Get note
        const [notes] = await db.query(
            'SELECT * FROM notes WHERE id = ? AND user_id = ?',
            [req.params.id, req.userId]
        );
        
        if (notes.length === 0) {
            return res.status(404).json({ error: 'Note not found' });
        }
        
        const note = notes[0];
        
        // Generate reviewer with AI using note content
        const reviewerContent = await generateReviewerWithAI(
            note.title,
            subject,
            grade_level,
            difficulty,
            note.content
        );
        
        console.log('Saving reviewer with:', { subject, grade_level, difficulty });
        
        // Save to reviewers table
        const [result] = await db.query(
            'INSERT INTO reviewers (user_id, title, subject, grade_level, difficulty, content) VALUES (?, ?, ?, ?, ?, ?)',
            [req.userId, reviewerContent.title, subject, grade_level, difficulty, JSON.stringify(reviewerContent)]
        );
        
        console.log('Reviewer saved with ID:', result.insertId);
        
        // Log activity
        await db.query(
            'INSERT INTO activities (user_id, reviewer_id, action_type, title, description) VALUES (?, ?, ?, ?, ?)',
            [req.userId, result.insertId, 'created', reviewerContent.title, `Converted from note: ${note.title}`]
        );
        
        res.status(201).json({
            message: 'Note converted to reviewer successfully',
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
        console.error('Convert note error:', error);
        res.status(500).json({ error: 'Failed to convert note to reviewer' });
    }
});

module.exports = router;
