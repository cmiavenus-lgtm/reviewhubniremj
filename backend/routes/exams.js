const express = require('express');
const db = require('../config/database');
const groqService = require('../services/groqService');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Helper: Shuffle array
const shuffleArray = (array) => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
};

// Helper: AI grading for short answer and essay questions
const gradeWithAI = async (question, studentAnswer, modelAnswer, maxPoints) => {
    try {
        const result = await groqService.gradeAnswer(question, studentAnswer, modelAnswer, maxPoints);
        return {
            points: Math.min(Math.max(0, result.points), maxPoints),
            feedback: result.feedback
        };
    } catch (error) {
        console.error('AI grading error:', error);
        // Fallback: simple keyword matching
        const studentLower = studentAnswer.toLowerCase();
        const modelLower = modelAnswer.toLowerCase();
        const modelWords = modelLower.split(/\s+/).filter(w => w.length > 3);
        const matchedWords = modelWords.filter(word => studentLower.includes(word));
        const matchPercentage = matchedWords.length / modelWords.length;
        
        let points = Math.round(matchPercentage * maxPoints);
        return {
            points,
            feedback: 'Auto-graded based on keyword matching'
        };
    }
};

// POST /api/exams/start/:reviewer_id - Start exam (generates 30 questions from reviewer content)
router.post('/start/:reviewer_id', authenticateToken, async (req, res) => {
    try {
        const reviewerId = req.params.reviewer_id;
        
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
        
        // Generate 22 exam questions with AI using groqService
        let examQuestions;
        try {
            examQuestions = await groqService.generateExamQuestions(content);
            
            // Sort questions by type to ensure proper order:
            // 1. Multiple choice (10)
            // 2. True/False (5)
            // 3. Identification (5)
            // 4. Short answer (1)
            // 5. Essay (1)
            const typeOrder = {
                'multiple_choice': 1,
                'true_or_false': 2,
                'identification': 3,
                'short_answer': 4,
                'essay': 5
            };
            
            examQuestions.sort((a, b) => {
                const orderA = typeOrder[a.type] || 999;
                const orderB = typeOrder[b.type] || 999;
                return orderA - orderB;
            });
        } catch (parseError) {
            console.error('Exam questions generation error:', parseError.message);
            return res.status(500).json({ error: 'Failed to generate exam questions. Please try again.' });
        }
        
        // Shuffle questions
        const shuffledQuestions = shuffleArray(examQuestions);
        
        // Remove answers from questions (client shouldn't see them yet)
        const questionsForClient = shuffledQuestions.map((q, index) => ({
            id: index,
            type: q.type,
            question: q.question,
            choices: q.choices || null,
            points: q.points || 1
        }));
        
        // Store full questions in session/cache for grading (in production, use Redis)
        // For now, we'll re-generate or store in memory
        global.examSessions = global.examSessions || {};
        const sessionId = `${req.userId}_${reviewerId}_${Date.now()}`;
        global.examSessions[sessionId] = shuffledQuestions;
        
        res.json({
            sessionId,
            reviewerId: reviewer.id,
            reviewerTitle: reviewer.title,
            totalQuestions: questionsForClient.length,
            questions: questionsForClient
        });
    } catch (error) {
        console.error('Start exam error:', error);
        res.status(500).json({ error: 'Failed to start exam' });
    }
});

// POST /api/exams/submit - Submit exam and get results
router.post('/submit', authenticateToken, async (req, res) => {
    try {
        const { session_id, reviewer_id, answers, time_taken } = req.body;
        
        if (!reviewer_id || !answers || !Array.isArray(answers)) {
            return res.status(400).json({ error: 'Reviewer ID and answers array are required' });
        }
        
        // Get questions from session
        let questions;
        if (session_id && global.examSessions && global.examSessions[session_id]) {
            questions = global.examSessions[session_id];
            // Clean up session after use
            delete global.examSessions[session_id];
        } else {
            return res.status(400).json({ error: 'Invalid or expired exam session' });
        }
        
        // Grade the exam
        let score = 0;
        let totalPoints = 0;
        let earnedPoints = 0;
        const results = [];
        
        for (let i = 0; i < answers.length; i++) {
            const userAnswer = answers[i];
            const question = questions[i]; // Match by index instead of question text
            
            if (!question) continue;
            
            const questionPoints = question.points || 1;
            totalPoints += questionPoints;
            
            let isCorrect = false;
            let pointsEarned = 0;
            let feedback = '';
            const correctAnswer = question.answer;
            const submittedAnswer = userAnswer.answer;
            
            // Check answer based on question type
            if (question.type === 'multiple_choice') {
                isCorrect = submittedAnswer === correctAnswer;
                pointsEarned = isCorrect ? questionPoints : 0;
                if (isCorrect) score++;
            } else if (question.type === 'true_or_false') {
                const submitted = submittedAnswer ? submittedAnswer.toString().toLowerCase() : '';
                const correct = correctAnswer ? correctAnswer.toString().toLowerCase() : '';
                isCorrect = submitted === correct;
                pointsEarned = isCorrect ? questionPoints : 0;
                if (isCorrect) score++;
            } else if (question.type === 'identification') {
                const submitted = submittedAnswer ? submittedAnswer.toString().trim().toLowerCase() : '';
                const correct = correctAnswer ? correctAnswer.toString().trim().toLowerCase() : '';
                isCorrect = submitted === correct;
                pointsEarned = isCorrect ? questionPoints : 0;
                if (isCorrect) score++;
            } else if (question.type === 'short_answer' || question.type === 'essay') {
                // AI grading for short answer and essay
                if (submittedAnswer && submittedAnswer.trim().length > 0) {
                    const gradeResult = await gradeWithAI(
                        question.question,
                        submittedAnswer,
                        correctAnswer,
                        questionPoints
                    );
                    pointsEarned = gradeResult.points;
                    feedback = gradeResult.feedback;
                    isCorrect = pointsEarned >= (questionPoints * 0.6);
                } else {
                    pointsEarned = 0;
                    feedback = 'No answer provided';
                }
            }
            
            earnedPoints += pointsEarned;
            
            results.push({
                question: question.question,
                type: question.type,
                userAnswer: submittedAnswer,
                correctAnswer: correctAnswer,
                isCorrect,
                points: questionPoints,
                pointsEarned,
                feedback: feedback || undefined
            });
        }
        
        const total = answers.length;
        const percentage = totalPoints > 0 ? (earnedPoints / totalPoints) * 100 : 0;
        
        // Save exam session with points
        const [result] = await db.query(
            'INSERT INTO exam_sessions (user_id, reviewer_id, score, total, total_points, earned_points, percentage, time_taken, answers) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [req.userId, reviewer_id, score, total, totalPoints, earnedPoints, percentage.toFixed(2), time_taken || 0, JSON.stringify(results)]
        );
        
        res.json({
            examSessionId: result.insertId,
            score,
            total,
            totalPoints,
            earnedPoints: parseFloat(earnedPoints.toFixed(2)),
            percentage: parseFloat(percentage.toFixed(2)),
            timeTaken: time_taken || 0,
            results
        });
    } catch (error) {
        console.error('Submit exam error:', error);
        res.status(500).json({ error: 'Failed to submit exam' });
    }
});

// GET /api/exams/stats - Get exam statistics for user
router.get('/stats', authenticateToken, async (req, res) => {
    try {
        const [stats] = await db.query(
            `SELECT 
                COUNT(*) as total_exams,
                AVG(percentage) as average_score,
                MAX(percentage) as highest_score
            FROM exam_sessions 
            WHERE user_id = ?`,
            [req.userId]
        );
        
        res.json({
            total_exams: stats[0].total_exams || 0,
            average_score: parseFloat(stats[0].average_score) || 0,
            highest_score: parseFloat(stats[0].highest_score) || 0
        });
    } catch (error) {
        console.error('Get exam stats error:', error);
        res.status(500).json({ error: 'Failed to fetch exam statistics' });
    }
});

// GET /api/exams/history - Get last 10 exam sessions
router.get('/history', authenticateToken, async (req, res) => {
    try {
        const [history] = await db.query(
            `SELECT 
                e.id,
                e.reviewer_id,
                e.score,
                e.total,
                e.percentage,
                e.time_taken,
                e.created_at,
                r.title as reviewer_title,
                r.subject
            FROM exam_sessions e
            JOIN reviewers r ON e.reviewer_id = r.id
            WHERE e.user_id = ?
            ORDER BY e.created_at DESC
            LIMIT 10`,
            [req.userId]
        );
        
        res.json(history);
    } catch (error) {
        console.error('Get exam history error:', error);
        res.status(500).json({ error: 'Failed to fetch exam history' });
    }
});

module.exports = router;
