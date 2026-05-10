const db = require('../config/database');

// Get Dashboard Statistics
const getDashboardStats = async (req, res) => {
    try {
        // Count users
        const [usersCount] = await db.query('SELECT COUNT(*) as count FROM users WHERE role = ?', ['User']);
        
        // Count reviewers
        const [reviewersCount] = await db.query('SELECT COUNT(*) as count FROM reviewers');
        
        // Count subjects
        const [subjectsCount] = await db.query('SELECT COUNT(DISTINCT subject) as count FROM reviewers');
        
        // Count exam sessions
        const [examCount] = await db.query('SELECT COUNT(*) as count FROM exam_sessions');
        
        // Get average score
        const [avgScore] = await db.query('SELECT AVG(percentage) as avg FROM exam_sessions');
        
        // Get recent users
        const [recentUsers] = await db.query(
            'SELECT id, first_name, last_name, email, created_at FROM users WHERE role = ? ORDER BY created_at DESC LIMIT 5',
            ['User']
        );
        
        // Get top subjects
        const [topSubjects] = await db.query(
            'SELECT subject, COUNT(*) as count FROM reviewers GROUP BY subject ORDER BY count DESC LIMIT 5'
        );

        res.json({
            stats: {
                totalUsers: usersCount[0].count,
                totalReviewers: reviewersCount[0].count,
                totalSubjects: subjectsCount[0].count,
                totalExams: examCount[0].count,
                averageScore: avgScore[0].avg ? parseFloat(avgScore[0].avg).toFixed(2) : 0
            },
            recentUsers,
            topSubjects
        });
    } catch (error) {
        console.error('Get dashboard stats error:', error);
        res.status(500).json({ error: 'Failed to get dashboard statistics' });
    }
};

// Get All Users
const getAllUsers = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        const search = req.query.search || '';

        let query = 'SELECT id, first_name, last_name, email, grade_level, school, created_at FROM users WHERE role = ?';
        let countQuery = 'SELECT COUNT(*) as count FROM users WHERE role = ?';
        const params = ['User'];

        if (search) {
            query += ' AND (first_name LIKE ? OR last_name LIKE ? OR email LIKE ?)';
            countQuery += ' AND (first_name LIKE ? OR last_name LIKE ? OR email LIKE ?)';
            const searchPattern = `%${search}%`;
            params.push(searchPattern, searchPattern, searchPattern);
            params.push(searchPattern, searchPattern, searchPattern);
        }

        query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(limit, offset);

        const [users] = await db.query(query, params);
        
        const countParams = ['User'];
        if (search) {
            const searchPattern = `%${search}%`;
            countParams.push(searchPattern, searchPattern, searchPattern);
        }
        const [countResult] = await db.query(countQuery, countParams);
        const total = countResult[0].count;

        res.json({
            users,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Get all users error:', error);
        res.status(500).json({ error: 'Failed to get users' });
    }
};

// Get User Details
const getUserDetails = async (req, res) => {
    try {
        const { userId } = req.params;

        const [users] = await db.query(
            'SELECT * FROM users WHERE id = ? AND role = ?',
            [userId, 'User']
        );

        if (users.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const user = users[0];

        // Get user statistics
        const [reviewerCount] = await db.query('SELECT COUNT(*) as count FROM reviewers WHERE user_id = ?', [userId]);
        const [noteCount] = await db.query('SELECT COUNT(*) as count FROM notes WHERE user_id = ?', [userId]);
        const [examCount] = await db.query('SELECT COUNT(*) as count FROM exam_sessions WHERE user_id = ?', [userId]);
        const [flashcardCount] = await db.query('SELECT COUNT(*) as count FROM flashcards WHERE user_id = ?', [userId]);

        // Get exam statistics
        const [examStats] = await db.query(
            'SELECT COUNT(*) as total, AVG(percentage) as average, MAX(percentage) as best FROM exam_sessions WHERE user_id = ?',
            [userId]
        );

        res.json({
            user,
            stats: {
                reviewers: reviewerCount[0].count,
                notes: noteCount[0].count,
                exams: examCount[0].count,
                flashcards: flashcardCount[0].count,
                examStats: {
                    total: examStats[0].total,
                    average: examStats[0].average ? parseFloat(examStats[0].average).toFixed(2) : 0,
                    best: examStats[0].best ? parseFloat(examStats[0].best).toFixed(2) : 0
                }
            }
        });
    } catch (error) {
        console.error('Get user details error:', error);
        res.status(500).json({ error: 'Failed to get user details' });
    }
};

// Update User
const updateUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const { first_name, last_name, grade_level, school } = req.body;

        if (!first_name || !last_name) {
            return res.status(400).json({ error: 'First name and last name are required' });
        }

        await db.query(
            'UPDATE users SET first_name = ?, last_name = ?, grade_level = ?, school = ? WHERE id = ? AND role = ?',
            [first_name, last_name, grade_level || null, school || null, userId, 'User']
        );

        res.json({ message: 'User updated successfully' });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ error: 'Failed to update user' });
    }
};

// Delete User
const deleteUser = async (req, res) => {
    try {
        const { userId } = req.params;

        // Check if user exists
        const [users] = await db.query('SELECT id FROM users WHERE id = ? AND role = ?', [userId, 'User']);
        if (users.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Delete all user-related data
        await db.query('DELETE FROM study_streaks WHERE user_id = ?', [userId]);
        await db.query('DELETE FROM exam_sessions WHERE user_id = ?', [userId]);
        await db.query('DELETE FROM flashcards WHERE user_id = ?', [userId]);
        await db.query('DELETE FROM notes WHERE user_id = ?', [userId]);
        await db.query('DELETE FROM reviewers WHERE user_id = ?', [userId]);
        await db.query('DELETE FROM activities WHERE user_id = ?', [userId]);
        await db.query('DELETE FROM subjects WHERE user_id = ?', [userId]);
        await db.query('DELETE FROM users WHERE id = ?', [userId]);

        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ error: 'Failed to delete user' });
    }
};

// Get All Reviewers
const getAllReviewers = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        const subject = req.query.subject || '';

        let query = `
            SELECT r.id, r.user_id, r.title, r.subject, r.difficulty, r.created_at,
                   u.first_name, u.last_name
            FROM reviewers r
            JOIN users u ON r.user_id = u.id
        `;
        let countQuery = 'SELECT COUNT(*) as count FROM reviewers';
        const params = [];

        if (subject) {
            query += ' WHERE r.subject LIKE ?';
            countQuery += ' WHERE subject LIKE ?';
            params.push(`%${subject}%`);
        }

        query += ' ORDER BY r.created_at DESC LIMIT ? OFFSET ?';
        params.push(limit, offset);

        const [reviewers] = await db.query(query, params);

        let countParams = [];
        if (subject) {
            countParams.push(`%${subject}%`);
        }
        const [countResult] = await db.query(countQuery, countParams);
        const total = countResult[0].count;

        res.json({
            reviewers,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Get all reviewers error:', error);
        res.status(500).json({ error: 'Failed to get reviewers' });
    }
};

// Delete Reviewer
const deleteReviewer = async (req, res) => {
    try {
        const { reviewerId } = req.params;

        const [reviewers] = await db.query('SELECT id FROM reviewers WHERE id = ?', [reviewerId]);
        if (reviewers.length === 0) {
            return res.status(404).json({ error: 'Reviewer not found' });
        }

        await db.query('DELETE FROM exam_sessions WHERE reviewer_id = ?', [reviewerId]);
        await db.query('DELETE FROM flashcards WHERE reviewer_id = ?', [reviewerId]);
        await db.query('DELETE FROM reviewers WHERE id = ?', [reviewerId]);

        res.json({ message: 'Reviewer deleted successfully' });
    } catch (error) {
        console.error('Delete reviewer error:', error);
        res.status(500).json({ error: 'Failed to delete reviewer' });
    }
};

// Get All Subjects
const getAllSubjects = async (req, res) => {
    try {
        const [subjects] = await db.query(`
            SELECT subject, COUNT(*) as reviewerCount
            FROM reviewers
            GROUP BY subject
            ORDER BY reviewerCount DESC
        `);

        // Get detailed stats for each subject
        const subjectsWithStats = await Promise.all(
            subjects.map(async (subject) => {
                const [users] = await db.query(
                    'SELECT COUNT(DISTINCT user_id) as userCount FROM reviewers WHERE subject = ?',
                    [subject.subject]
                );

                return {
                    ...subject,
                    userCount: users[0].userCount
                };
            })
        );

        res.json({ subjects: subjectsWithStats });
    } catch (error) {
        console.error('Get all subjects error:', error);
        res.status(500).json({ error: 'Failed to get subjects' });
    }
};

// Get Reports and Analytics
const getReports = async (req, res) => {
    try {
        const { type } = req.query; // 'daily', 'weekly', 'monthly'

        let dateFilter = 'DATE(created_at) = CURDATE()'; // default: today

        if (type === 'weekly') {
            dateFilter = 'WEEK(created_at) = WEEK(CURDATE())';
        } else if (type === 'monthly') {
            dateFilter = 'MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())';
        }

        // User growth
        const [userGrowth] = await db.query(`
            SELECT DATE(created_at) as date, COUNT(*) as count
            FROM users
            WHERE role = ? AND ${dateFilter}
            GROUP BY DATE(created_at)
        `, ['User']);

        // Exam performance
        const [examPerformance] = await db.query(`
            SELECT DATE(created_at) as date, AVG(percentage) as avgScore, COUNT(*) as totalExams
            FROM exam_sessions
            WHERE ${dateFilter}
            GROUP BY DATE(created_at)
        `);

        // Activity by type
        const [activityByType] = await db.query(`
            SELECT action_type, COUNT(*) as count
            FROM activities
            WHERE ${dateFilter}
            GROUP BY action_type
        `);

        // Subject popularity
        const [subjectPopularity] = await db.query(`
            SELECT subject, COUNT(*) as usageCount
            FROM reviewers
            WHERE ${dateFilter}
            GROUP BY subject
            ORDER BY usageCount DESC
        `);

        res.json({
            userGrowth,
            examPerformance,
            activityByType,
            subjectPopularity
        });
    } catch (error) {
        console.error('Get reports error:', error);
        res.status(500).json({ error: 'Failed to get reports' });
    }
};

// Get Activity Log
const getActivityLog = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const userId = req.query.userId || null;

        let query = `
            SELECT a.*, u.first_name, u.last_name, u.email
            FROM activities a
            JOIN users u ON a.user_id = u.id
        `;
        const params = [];

        if (userId) {
            query += ' WHERE a.user_id = ?';
            params.push(userId);
        }

        query += ' ORDER BY a.created_at DESC LIMIT ? OFFSET ?';
        params.push(limit, offset);

        const [activities] = await db.query(query, params);

        let countQuery = 'SELECT COUNT(*) as count FROM activities';
        let countParams = [];
        if (userId) {
            countQuery += ' WHERE user_id = ?';
            countParams.push(userId);
        }

        const [countResult] = await db.query(countQuery, countParams);
        const total = countResult[0].count;

        res.json({
            activities,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Get activity log error:', error);
        res.status(500).json({ error: 'Failed to get activity log' });
    }
};

// Get System Settings
const getSystemSettings = async (req, res) => {
    try {
        res.json({
            settings: {
                adminEmail: 'reviewhub.remj@gmail.com',
                systemName: 'ReviewHub',
                version: '1.0.0',
                maxUploadSize: '50MB',
                sessionTimeout: '7 days',
                features: {
                    aiReviewer: true,
                    flashcards: true,
                    exams: true,
                    notes: true,
                    studyStreaks: true
                }
            }
        });
    } catch (error) {
        console.error('Get system settings error:', error);
        res.status(500).json({ error: 'Failed to get system settings' });
    }
};

module.exports = {
    getDashboardStats,
    getAllUsers,
    getUserDetails,
    updateUser,
    deleteUser,
    getAllReviewers,
    deleteReviewer,
    getAllSubjects,
    getReports,
    getActivityLog,
    getSystemSettings
};
