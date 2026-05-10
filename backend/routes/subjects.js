const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

// GET all subjects for logged-in user
router.get('/', authenticateToken, async (req, res) => {
    try {
        const [subjects] = await db.query(
            'SELECT id, name, color, created_at FROM subjects WHERE user_id = ? ORDER BY name ASC',
            [req.userId]
        );
        res.json(subjects);
    } catch (error) {
        console.error('Error fetching subjects:', error);
        res.status(500).json({ error: 'Failed to fetch subjects' });
    }
});

// POST create new subject
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { name, color } = req.body;
        if (!name || !name.trim()) {
            return res.status(400).json({ error: 'Subject name is required' });
        }

        // Check if user already has 20 subjects
        const [count] = await db.query(
            'SELECT COUNT(*) as total FROM subjects WHERE user_id = ?',
            [req.userId]
        );
        
        if (count[0].total >= 20) {
            return res.status(400).json({ error: 'Maximum 20 subjects allowed' });
        }

        const subjectColor = color || '#2D5F3F';
        const [result] = await db.query(
            'INSERT INTO subjects (user_id, name, color, created_at) VALUES (?, ?, ?, NOW())',
            [req.userId, name.trim(), subjectColor]
        );

        res.json({ id: result.insertId, name: name.trim(), color: subjectColor });
    } catch (error) {
        console.error('Error creating subject:', error);
        res.status(500).json({ error: 'Failed to create subject' });
    }
});

// DELETE subject
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        // Check if subject has reviewers
        const [reviewers] = await db.query(
            'SELECT COUNT(*) as count FROM reviewers WHERE user_id = ? AND subject = (SELECT name FROM subjects WHERE id = ? AND user_id = ?)',
            [req.userId, req.params.id, req.userId]
        );
        
        const reviewerCount = reviewers[0].count;
        
        // Delete the subject
        await db.query(
            'DELETE FROM subjects WHERE id = ? AND user_id = ?',
            [req.params.id, req.userId]
        );
        
        res.json({ 
            message: 'Subject deleted',
            reviewerCount: reviewerCount
        });
    } catch (error) {
        console.error('Error deleting subject:', error);
        res.status(500).json({ error: 'Failed to delete subject' });
    }
});

// PUT update subject color
router.put('/:id', authenticateToken, async (req, res) => {
    try {
        const { color } = req.body;
        if (!color) {
            return res.status(400).json({ error: 'Color is required' });
        }

        await db.query(
            'UPDATE subjects SET color = ? WHERE id = ? AND user_id = ?',
            [color, req.params.id, req.userId]
        );
        res.json({ message: 'Subject color updated' });
    } catch (error) {
        console.error('Error updating subject:', error);
        res.status(500).json({ error: 'Failed to update subject' });
    }
});

module.exports = router;
