const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const { authenticateToken } = require('../middleware/auth');
const reviewersController = require('../controllers/reviewersController');

const router = express.Router();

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
    limits: { fileSize: 10 * 1024 * 1024 }
});

// Cleanup middleware for file uploads
const cleanupFile = async (req, res, next) => {
    res.on('finish', async () => {
        if (req.file && res.statusCode >= 400) {
            await fs.unlink(req.file.path).catch(() => {});
        }
    });
    next();
};

// All routes require authentication
router.use(authenticateToken);

// Activity routes
router.get('/activity', reviewersController.getActivity);
router.post('/activity', reviewersController.logActivityManual);

// Reviewer CRUD routes
router.get('/', reviewersController.getAllReviewers);
router.get('/:id', reviewersController.getReviewer);
router.post('/generate', reviewersController.generateReviewer);
router.post('/upload', upload.single('pdf'), cleanupFile, reviewersController.uploadReviewer);
router.post('/manual', reviewersController.createManualReviewer);
router.put('/:id', reviewersController.updateReviewer);
router.delete('/:id', reviewersController.deleteReviewer);

module.exports = router;
