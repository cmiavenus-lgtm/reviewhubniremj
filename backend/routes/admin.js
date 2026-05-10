const express = require('express');
const adminController = require('../controllers/adminController');
const { authorizeAdmin } = require('../middleware/auth');

const router = express.Router();

// All routes require admin authorization
router.use(authorizeAdmin);

// Dashboard
router.get('/dashboard/stats', adminController.getDashboardStats);

// Users Management
router.get('/users', adminController.getAllUsers);
router.get('/users/:userId', adminController.getUserDetails);
router.put('/users/:userId', adminController.updateUser);
router.delete('/users/:userId', adminController.deleteUser);

// Reviewers Management
router.get('/reviewers', adminController.getAllReviewers);
router.delete('/reviewers/:reviewerId', adminController.deleteReviewer);

// Subjects Management
router.get('/subjects', adminController.getAllSubjects);

// Reports and Analytics
router.get('/reports', adminController.getReports);

// Activity Log
router.get('/activity', adminController.getActivityLog);

// System Settings
router.get('/settings', adminController.getSystemSettings);

module.exports = router;
