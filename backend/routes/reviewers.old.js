const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const PDFParser = require('pdf2json');
const Groq = require('groq-sdk');
const db = require('../database');
const { authenticateToken } = require('./auth');

const router = express.Router();

// Initialize Groq client
let groqClient = null;
const getGroqClient = () => {
    if (!groqClient) {
        groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
    }
    return groqClient;
};

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error('Only PDF files are allowed'));
        }
    },
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Helper: Parse PDF file
const parsePDF = (filePath) => {
    return new Promise((resolve, reject) => {
        const pdfParser = new PDFParser();
        
        pdfParser.on('pdfParser_dataReady', (pdfData) => {
            const text = pdfData.Pages.map(page =>
                page.Texts.map(t =>
                    decodeURIComponent(t.R.map(r => r.T).join(''))
                ).join(' ')
            ).join('\n');
            resolve(text);
        });
        
        pdfParser.on('pdfParser_dataError', (error) => {
            reject(error);
        });
        
        pdfParser.loadPDF(filePath);
    });
};

// Helper: Generate reviewer with Groq AI
const generateReviewerWithAI = async (topic, subject, grade_level, difficulty, content, card_count = 15) => {
    const prompt = `Create a comprehensive, detailed, and information-rich study reviewer for the following:

Topic: ${topic}
Subject: ${subject}
Grade Level: ${grade_level} student level — tailor vocabulary, complexity, and examples accordingly
Difficulty: ${difficulty}
Source Content: ${content || 'Generate from topic knowledge'}

📚 CONTENT REQUIREMENTS — KEEP IT CONCISE:

1. OVERVIEW: Write 3-5 sentences. Include:
   - What the topic is about
   - Why it's important
   - Real-world relevance

2. KEY CONCEPTS: Generate EXACTLY ${card_count} term-definition pairs. Each definition should be:
   - MAXIMUM 2 sentences, ideally 1 sentence
   - Under 35 words total
   - Simple, direct, and student-friendly
   - NO lengthy explanations — flashcards need short, memorable definitions

3. MAIN CONTENT: Create 2-3 subtopics. For each subtopic:
   - Write a brief explanation (2-3 sentences)
   - Add 3-5 bullet points with key insights
   - Keep it focused and concise

4. IMPORTANT REMINDERS: Provide 3-5 key takeaways:
   - Study tips specific to this topic
   - Common mistakes to avoid
   - Memory tricks or exam strategies

Return ONLY this JSON structure:
{
  "title": "...",
  "overview": "3-5 concise sentences about the topic, its importance, and real-world relevance",
  "key_concepts": [{ "term": "...", "definition": "One clear sentence definition" }],
  "main_content": [{ 
    "subtopic": "...", 
    "explanation": "2-3 sentences explaining this subtopic", 
    "bullet_points": ["3-5 key insights"] 
  }],
  "important_reminders": ["3-5 study tips, common mistakes, or exam strategies"]
}

Generate EXACTLY ${card_count} key_concepts.

⚠️ CRITICAL: Keep content CONCISE and FOCUSED. Students need clear, digestible information, not lengthy essays.

⚠️ JSON FORMATTING RULES:
- Use \\n for line breaks within strings (not actual newlines)
- Escape all double quotes inside strings as \\"
- Keep all content within proper JSON string format
- Do not include any text outside the JSON object
- NO practice questions needed - exam system generates those separately`;

    const completion = await getGroqClient().chat.completions.create({
        messages: [
            {
                role: 'system',
                content: `You are an expert Filipino teacher and comprehensive reviewer maker with 25+ years of experience.

🎯 YOUR MISSION: Create CONCISE, FOCUSED study reviewers that students can quickly review and understand.

📊 TAILOR CONTENT TO STUDENT LEVEL:
- Elementary (Grades 1–6): Very simple words, short sentences, basic concepts
- Junior High School (Grades 7–10): Straightforward language, relatable examples
- Senior High School (Grades 11–12): Academic language, deeper analysis
- College: Technical terminology, advanced concepts

✅ QUALITY STANDARDS:
- Keep explanations SHORT and CLEAR
- Use simple, direct language
- Focus on key information only
- Avoid unnecessary details

⚠️ CRITICAL RULES:
- Generate study reviewers in valid JSON only
- No markdown formatting
- No text outside the JSON object
- Follow the exact structure provided
- Keep content SHORT and CONCISE (this is the most important rule)
- IMPORTANT: Properly escape all special characters in JSON strings (newlines as \\n, quotes as \\", tabs as \\t)
- Keep all text on single lines within JSON strings - do not use actual line breaks`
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
    
    // Try to parse JSON with better error handling
    try {
        return JSON.parse(jsonString);
    } catch (parseError) {
        console.error('JSON Parse Error:', parseError.message);
        console.error('Failed JSON preview:', jsonString.substring(0, 500));
        
        // Try to fix common JSON issues
        try {
            // Remove control characters that break JSON
            let cleanedJson = jsonString
                .replace(/[\x00-\x1F\x7F-\x9F]/g, '') // Remove control characters
                .replace(/\n/g, '\\n') // Escape newlines
                .replace(/\r/g, '\\r') // Escape carriage returns
                .replace(/\t/g, '\\t'); // Escape tabs
            
            return JSON.parse(cleanedJson);
        } catch (secondError) {
            console.error('Second parse attempt failed:', secondError.message);
            throw new Error('AI generated invalid JSON. Please try again with a shorter topic or fewer flashcards.');
        }
    }
};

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

// GET /api/reviewers - Get all reviewers for logged-in user
router.get('/', authenticateToken, async (req, res) => {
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
        console.error('Get reviewers error:', error);
        res.status(500).json({ error: 'Failed to fetch reviewers' });
    }
});

// Activity cache
const activityCache = new Map();
const CACHE_DURATION = 60000; // 60 seconds

// GET /api/reviewers/activity - Get recent activity
router.get('/activity', authenticateToken, async (req, res) => {
    try {
        const [activities] = await db.query(
            'SELECT * FROM activities WHERE user_id = ? ORDER BY created_at DESC LIMIT 10',
            [req.userId]
        );
        
        res.json(activities);
    } catch (error) {
        console.error('Get activity error:', error);
        res.status(500).json({ error: 'Failed to fetch activity' });
    }
});

// POST /api/reviewers/activity - Log activity
router.post('/activity', authenticateToken, async (req, res) => {
    try {
        const { reviewer_id, action_type, title, description } = req.body;
        
        await logActivity(req.userId, reviewer_id, action_type, title, description);
        
        res.json({ success: true });
    } catch (error) {
        console.error('Log activity error:', error);
        res.status(500).json({ error: 'Failed to log activity' });
    }
});

// GET /api/reviewers/:id - Get single reviewer with full content
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const [reviewers] = await db.query(
            'SELECT * FROM reviewers WHERE id = ? AND user_id = ?',
            [req.params.id, req.userId]
        );
        
        if (reviewers.length === 0) {
            return res.status(404).json({ error: 'Reviewer not found' });
        }
        
        const reviewer = reviewers[0];
        
        console.log('Reviewer ID:', reviewer.id);
        console.log('Content type:', typeof reviewer.content);
        console.log('Is Buffer:', Buffer.isBuffer(reviewer.content));
        
        // Handle different content types
        let content;
        
        if (typeof reviewer.content === 'object' && !Buffer.isBuffer(reviewer.content)) {
            // Already parsed as object by MySQL
            console.log('Content is already an object');
            content = reviewer.content;
        } else {
            // Convert Buffer to string if needed
            let contentString = reviewer.content;
            if (Buffer.isBuffer(contentString)) {
                contentString = contentString.toString('utf8');
                console.log('Converted Buffer to string');
            }
            
            console.log('Content preview:', contentString ? contentString.substring(0, 100) : 'NULL');
            
            // Check if content is corrupted
            if (typeof contentString === 'string' && contentString.includes('[object Object]')) {
                console.error('CORRUPTED: Content contains [object Object]');
                return res.status(500).json({ 
                    error: 'This reviewer has corrupted data. Please delete it and create a new one.',
                    corrupted: true
                });
            }
            
            try {
                content = JSON.parse(contentString);
                console.log('Successfully parsed JSON content');
            } catch (parseError) {
                console.error('JSON Parse Error:', parseError.message);
                console.error('Content that failed to parse:', contentString);
                return res.status(500).json({ 
                    error: 'This reviewer has invalid data. Please delete it and create a new one.',
                    corrupted: true
                });
            }
        }
        
        reviewer.content = content;
        res.json(reviewer);
    } catch (error) {
        console.error('Get reviewer error:', error);
        res.status(500).json({ error: 'Failed to fetch reviewer' });
    }
});

// POST /api/reviewers/generate - Generate reviewer with AI
router.post('/generate', authenticateToken, async (req, res) => {
    try {
        const { topic, subject, grade_level, difficulty, notes_text, card_count } = req.body;
        
        if (!topic || !subject || !grade_level || !difficulty) {
            return res.status(400).json({ error: 'Topic, subject, grade level, and difficulty are required' });
        }
        
        // Validate card_count (default 10, max 20)
        let numCards = parseInt(card_count) || 10;
        if (numCards < 1) numCards = 1;
        if (numCards > 20) numCards = 20;
        
        // Generate reviewer with AI
        const reviewerContent = await generateReviewerWithAI(
            topic,
            subject,
            grade_level,
            difficulty,
            notes_text || '',
            numCards
        );
        
        // Add empty questions array for compatibility
        reviewerContent.questions = [];
        
        // Save to database
        const [result] = await db.query(
            'INSERT INTO reviewers (user_id, title, subject, grade_level, difficulty, content) VALUES (?, ?, ?, ?, ?, ?)',
            [req.userId, reviewerContent.title, subject, grade_level, difficulty, JSON.stringify(reviewerContent)]
        );
        
        // Log activity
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
        console.error('Generate reviewer error:', error);
        res.status(500).json({ error: 'Failed to generate reviewer. Please try again.' });
    }
});

// POST /api/reviewers/upload - Upload PDF/Word and generate reviewer
router.post('/upload', authenticateToken, upload.single('pdf'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'PDF file is required' });
        }
        
        // FIX: Force single string values in case form submits duplicate fields
        const subject = Array.isArray(req.body.subject) ? req.body.subject[0] : req.body.subject;
        const grade_level = Array.isArray(req.body.grade_level) ? req.body.grade_level[0] : req.body.grade_level;
        const difficulty = Array.isArray(req.body.difficulty) ? req.body.difficulty[0] : req.body.difficulty;
        const card_count = Array.isArray(req.body.card_count) ? req.body.card_count[0] : req.body.card_count;
        
        if (!subject || !grade_level || !difficulty) {
            return res.status(400).json({ error: 'Subject, grade level, and difficulty are required' });
        }
        
        // Parse PDF
        const pdfText = await parsePDF(req.file.path);
        
        // Delete uploaded file
        await fs.unlink(req.file.path);
        
        if (!pdfText || pdfText.trim().length === 0) {
            return res.status(400).json({ error: 'Could not extract text from PDF' });
        }
        
        // Validate card_count (default 10, max 20)
        let numCards = parseInt(card_count) || 10;
        if (numCards < 1) numCards = 1;
        if (numCards > 20) numCards = 20;
        
        // Generate reviewer with AI using PDF content
        const reviewerContent = await generateReviewerWithAI(
            'PDF Content',
            subject,
            grade_level,
            difficulty,
            pdfText,
            numCards
        );
        
        // Add empty questions array for compatibility
        reviewerContent.questions = [];
        
        // Save to database
        const [result] = await db.query(
            'INSERT INTO reviewers (user_id, title, subject, grade_level, difficulty, content) VALUES (?, ?, ?, ?, ?, ?)',
            [req.userId, reviewerContent.title, subject, grade_level, difficulty, JSON.stringify(reviewerContent)]
        );
        
        // Log activity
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
        console.error('Upload PDF error:', error);
        
        // Clean up file if it exists
        if (req.file) {
            await fs.unlink(req.file.path).catch(() => {});
        }
        
        res.status(500).json({ error: 'Failed to process PDF. Please try again.' });
    }
});

// POST /api/reviewers/manual - Create manual reviewer
router.post('/manual', authenticateToken, async (req, res) => {
    try {
        const { title, subject, grade_level, difficulty, content } = req.body;
        
        if (!title || !subject || !grade_level || !difficulty || !content) {
            return res.status(400).json({ error: 'All fields are required' });
        }
        
        // Validate content structure
        if (!content.overview || !content.key_concepts || !content.main_content || !content.important_reminders) {
            return res.status(400).json({ error: 'Invalid content structure' });
        }

        // Add empty questions array - exam system generates questions separately
        content.questions = [];
        
        // Save to database
        const [result] = await db.query(
            'INSERT INTO reviewers (user_id, title, subject, grade_level, difficulty, content) VALUES (?, ?, ?, ?, ?, ?)',
            [req.userId, title, subject, grade_level, difficulty, JSON.stringify(content)]
        );
        
        // Log activity
        await logActivity(req.userId, result.insertId, 'created', title, `Manually created ${subject} reviewer`);
        
        res.status(201).json({
            message: 'Reviewer created successfully',
            reviewerId: result.insertId
        });
    } catch (error) {
        console.error('Create manual reviewer error:', error);
        res.status(500).json({ error: 'Failed to create reviewer' });
    }
});

// DELETE /api/reviewers/:id - Delete reviewer and its flashcards
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        // Get reviewer title before deleting
        const [reviewers] = await db.query(
            'SELECT title, subject FROM reviewers WHERE id = ? AND user_id = ?',
            [req.params.id, req.userId]
        );
        
        if (reviewers.length === 0) {
            return res.status(404).json({ error: 'Reviewer not found' });
        }
        
        const { title, subject } = reviewers[0];
        
        // Delete flashcards first (CASCADE should handle this, but being explicit)
        await db.query('DELETE FROM flashcards WHERE reviewer_id = ? AND user_id = ?', [req.params.id, req.userId]);
        
        // Delete reviewer
        await db.query(
            'DELETE FROM reviewers WHERE id = ? AND user_id = ?',
            [req.params.id, req.userId]
        );
        
        // Log activity
        await logActivity(req.userId, null, 'deleted', title, `Deleted ${subject} reviewer`);
        
        res.json({ message: 'Reviewer deleted successfully' });
    } catch (error) {
        console.error('Delete reviewer error:', error);
        res.status(500).json({ error: 'Failed to delete reviewer' });
    }
});

module.exports = router;
