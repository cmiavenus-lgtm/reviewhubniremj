const express = require('express');
const db = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const fs = require('fs').promises;
const path = require('path');
const PDFParser = require('pdf2json');
const Groq = require('groq-sdk');

const router = express.Router();

// Initialize Groq client
let groqClient = null;
const getGroqClient = () => {
    if (!groqClient) {
        groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
    }
    return groqClient;
};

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

// Helper: Generate reviewer with AI
const generateReviewerWithAI = async (topic, subject, grade_level, difficulty, content, card_count = 15) => {
    const prompt = `Create a comprehensive, detailed, and information-rich study reviewer for the following:

Topic: ${topic}
Subject: ${subject}
Grade Level: ${grade_level} student level — tailor vocabulary, complexity, and examples accordingly
Difficulty: ${difficulty}
Source Content: ${content || 'Generate from topic knowledge'}

📚 CONTENT REQUIREMENTS — KEEP IT CONCISE:

1. OVERVIEW: Write 2-3 sentences. Include:
   - What the topic is about
   - Why it's important
   - Real-world relevance

2. KEY CONCEPTS: Generate EXACTLY ${card_count} term-definition pairs. Each definition should be:
   - MAXIMUM 2 sentences, ideally 1 sentence
   - Under 25 words total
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
  "overview": "2-3 concise sentences about the topic, its importance, and real-world relevance",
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

// POST /api/flashcards/generate/:reviewer_id - Generate flashcards from reviewer
router.post('/generate/:reviewer_id', authenticateToken, async (req, res) => {
    try {
        const reviewerId = req.params.reviewer_id;
        const numCards = Math.min(Math.max(parseInt(req.body.card_count) || 10, 1), 20);
        
        // Get reviewer
        const [reviewers] = await db.query(
            'SELECT * FROM reviewers WHERE id = ? AND user_id = ?',
            [reviewerId, req.userId]
        );
        
        if (reviewers.length === 0) {
            return res.status(404).json({ error: 'Reviewer not found' });
        }
        
        const reviewer = reviewers[0];
        
        // Handle different content types
        let content;
        
        if (typeof reviewer.content === 'object' && !Buffer.isBuffer(reviewer.content)) {
            // Already parsed as object by MySQL
            content = reviewer.content;
        } else {
            // Convert Buffer to string if needed
            let contentString = reviewer.content;
            if (Buffer.isBuffer(contentString)) {
                contentString = contentString.toString('utf8');
            }
            
            // Check if content is corrupted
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
        
        if (!content.key_concepts || content.key_concepts.length === 0) {
            return res.status(400).json({ error: 'No key concepts found in this reviewer' });
        }
        
        // If more cards requested than available, regenerate with AI
        let concepts;
        if (numCards > content.key_concepts.length) {
            const regenerated = await generateReviewerWithAI(
                reviewer.title,
                reviewer.subject,
                reviewer.grade_level,
                reviewer.difficulty,
                null,
                numCards
            );
            concepts = regenerated.key_concepts.slice(0, numCards);
        } else {
            concepts = content.key_concepts.slice(0, numCards);
        }
        
        // Delete existing flashcards for this reviewer
        await db.query(
            'DELETE FROM flashcards WHERE reviewer_id = ? AND user_id = ?',
            [reviewerId, req.userId]
        );
        
        // Create flashcards from key_concepts (term cards)
        const flashcards = [];
        for (const concept of concepts) {
            const [result] = await db.query(
                'INSERT INTO flashcards (reviewer_id, user_id, term, definition, card_type) VALUES (?, ?, ?, ?, ?)',
                [reviewerId, req.userId, concept.term, concept.definition, 'term']
            );
            
            flashcards.push({
                id: result.insertId,
                term: concept.term,
                definition: concept.definition,
                card_type: 'term'
            });
        }
        
        // Create flashcards from questions (question cards - only multiple_choice and true_or_false)
        if (content.questions && Array.isArray(content.questions)) {
            for (const q of content.questions) {
                if (q.type === 'multiple_choice' || q.type === 'true_or_false') {
                    const [result] = await db.query(
                        'INSERT INTO flashcards (reviewer_id, user_id, term, definition, card_type, question_data) VALUES (?, ?, ?, ?, ?, ?)',
                        [reviewerId, req.userId, q.question, q.answer, 'question', JSON.stringify(q)]
                    );
                    
                    flashcards.push({
                        id: result.insertId,
                        term: q.question,
                        definition: q.answer,
                        card_type: 'question',
                        question_data: q
                    });
                }
            }
        }
        
        res.status(201).json({
            message: 'Flashcards generated successfully',
            count: flashcards.length,
            flashcards
        });
    } catch (error) {
        console.error('Generate flashcards error:', error);
        res.status(500).json({ error: 'Failed to generate flashcards' });
    }
});

// GET /api/flashcards/:reviewer_id - Get all flashcards for a reviewer
router.get('/:reviewer_id', authenticateToken, async (req, res) => {
    try {
        const reviewerId = req.params.reviewer_id;
        
        // Verify reviewer belongs to user
        const [reviewers] = await db.query(
            'SELECT id FROM reviewers WHERE id = ? AND user_id = ?',
            [reviewerId, req.userId]
        );
        
        if (reviewers.length === 0) {
            return res.status(404).json({ error: 'Reviewer not found' });
        }
        
        // Get flashcards
        const [flashcards] = await db.query(
            'SELECT id, term, definition, card_type, question_data, is_starred, status, last_reviewed, created_at FROM flashcards WHERE reviewer_id = ? AND user_id = ? ORDER BY created_at ASC',
            [reviewerId, req.userId]
        );
        
        // Parse question_data if present
        flashcards.forEach(fc => {
            if (fc.question_data) {
                if (Buffer.isBuffer(fc.question_data)) {
                    fc.question_data = JSON.parse(fc.question_data.toString('utf8'));
                } else if (typeof fc.question_data === 'string') {
                    fc.question_data = JSON.parse(fc.question_data);
                }
            }
        });
        
        res.json({
            count: flashcards.length,
            flashcards
        });
    } catch (error) {
        console.error('Get flashcards error:', error);
        res.status(500).json({ error: 'Failed to fetch flashcards' });
    }
});

// DELETE /api/flashcards/:reviewer_id - Delete all flashcards for a reviewer
router.delete('/:reviewer_id', authenticateToken, async (req, res) => {
    try {
        const reviewerId = req.params.reviewer_id;
        
        // Verify reviewer belongs to user
        const [reviewers] = await db.query(
            'SELECT id FROM reviewers WHERE id = ? AND user_id = ?',
            [reviewerId, req.userId]
        );
        
        if (reviewers.length === 0) {
            return res.status(404).json({ error: 'Reviewer not found' });
        }
        
        // Delete flashcards
        const [result] = await db.query(
            'DELETE FROM flashcards WHERE reviewer_id = ? AND user_id = ?',
            [reviewerId, req.userId]
        );
        
        res.json({
            message: 'Flashcards deleted successfully',
            deletedCount: result.affectedRows
        });
    } catch (error) {
        console.error('Delete flashcards error:', error);
        res.status(500).json({ error: 'Failed to delete flashcards' });
    }
});

// PATCH /api/flashcards/:id/star - Toggle starred status
router.patch('/:id/star', authenticateToken, async (req, res) => {
    try {
        const flashcardId = req.params.id;
        const { is_starred } = req.body;
        
        await db.query(
            'UPDATE flashcards SET is_starred = ? WHERE id = ? AND user_id = ?',
            [is_starred, flashcardId, req.userId]
        );
        
        res.json({ success: true, is_starred });
    } catch (error) {
        console.error('Toggle star error:', error);
        res.status(500).json({ error: 'Failed to update starred status' });
    }
});

// PATCH /api/flashcards/:id/status - Update card status (learning/known)
router.patch('/:id/status', authenticateToken, async (req, res) => {
    try {
        const flashcardId = req.params.id;
        const { status } = req.body;
        
        await db.query(
            'UPDATE flashcards SET status = ?, last_reviewed = NOW() WHERE id = ? AND user_id = ?',
            [status, flashcardId, req.userId]
        );
        
        res.json({ success: true, status });
    } catch (error) {
        console.error('Update status error:', error);
        res.status(500).json({ error: 'Failed to update card status' });
    }
});

// GET /api/flashcards/stats/all - Get total stats for all flashcards
router.get('/stats/all', authenticateToken, async (req, res) => {
    try {
        const [stats] = await db.query(
            `SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN is_starred = 1 THEN 1 ELSE 0 END) as starred
            FROM flashcards 
            WHERE user_id = ?`,
            [req.userId]
        );
        
        const result = stats[0] || { total: 0, starred: 0 };
        
        // Convert to numbers
        res.json({
            total: parseInt(result.total) || 0,
            starred: parseInt(result.starred) || 0
        });
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
});

// GET /api/flashcards/count/:reviewer_id - Get flashcard count for a reviewer
router.get('/count/:reviewer_id', authenticateToken, async (req, res) => {
    try {
        const reviewerId = req.params.reviewer_id;
        
        const [result] = await db.query(
            'SELECT COUNT(*) as count FROM flashcards WHERE reviewer_id = ? AND user_id = ?',
            [reviewerId, req.userId]
        );
        
        res.json({ count: result[0].count });
    } catch (error) {
        console.error('Get count error:', error);
        res.status(500).json({ error: 'Failed to fetch count' });
    }
});

// GET /api/flashcards/progress/:reviewer_id - Get progress stats for a reviewer
router.get('/progress/:reviewer_id', authenticateToken, async (req, res) => {
    try {
        const reviewerId = req.params.reviewer_id;
        
        const [stats] = await db.query(
            `SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'known' THEN 1 ELSE 0 END) as known,
                SUM(CASE WHEN status = 'learning' THEN 1 ELSE 0 END) as learning
            FROM flashcards 
            WHERE reviewer_id = ? AND user_id = ?`,
            [reviewerId, req.userId]
        );
        
        const result = stats[0] || { total: 0, known: 0, learning: 0 };
        
        res.json({
            total: parseInt(result.total) || 0,
            known: parseInt(result.known) || 0,
            learning: parseInt(result.learning) || 0
        });
    } catch (error) {
        console.error('Get progress error:', error);
        res.status(500).json({ error: 'Failed to fetch progress' });
    }
});

// POST /api/flashcards/quick-generate-pdf - Generate flashcards from PDF (session only, no DB save)
router.post('/quick-generate-pdf', authenticateToken, async (req, res) => {
    let tempFilePath = null;
    
    try {
        const { pdf, card_count, difficulty } = req.body;
        
        // Validate inputs
        if (!pdf) {
            return res.status(400).json({ error: 'PDF data is required' });
        }
        
        let numCards = parseInt(card_count) || 10;
        if (numCards < 1) numCards = 1;
        if (numCards > 20) numCards = 20;
        
        // Decode base64 PDF
        const pdfBuffer = Buffer.from(pdf, 'base64');
        
        // Write to temp file
        tempFilePath = path.join('uploads', `quick_${Date.now()}.pdf`);
        await fs.writeFile(tempFilePath, pdfBuffer);
        
        // Parse PDF
        const extractedText = await parsePDF(tempFilePath);
        
        // Delete temp file
        await fs.unlink(tempFilePath);
        tempFilePath = null;
        
        // Validate extracted text
        if (!extractedText || extractedText.trim().length === 0) {
            return res.status(400).json({ error: 'Could not extract text from PDF' });
        }
        
        // Generate reviewer content with AI
        const reviewerContent = await generateReviewerWithAI(
            'PDF Content',
            'Quick Study',
            'College',
            difficulty,
            extractedText,
            numCards
        );
        
        // Return only key_concepts (no DB save)
        res.json({
            key_concepts: reviewerContent.key_concepts
        });
        
    } catch (error) {
        console.error('Quick generate PDF error:', error);
        
        // Clean up temp file if it exists
        if (tempFilePath) {
            await fs.unlink(tempFilePath).catch(() => {});
        }
        
        res.status(500).json({ error: error.message || 'Failed to generate flashcards from PDF' });
    }
});

module.exports = router;
