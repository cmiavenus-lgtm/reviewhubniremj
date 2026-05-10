const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const reviewerRoutes = require('./routes/reviewers');
const flashcardRoutes = require('./routes/flashcards');
const examRoutes = require('./routes/exams');
const noteRoutes = require('./routes/notes');
const subjectRoutes = require('./routes/subjects');
const adminRoutes = require('./routes/admin');

// Import middleware
const errorHandler = require('./middleware/errorHandler');

// Import admin initialization
const { initializeAdmin } = require('./scripts/initializeAdmin');

const app = express();
const PORT = process.env.PORT || 3000;

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reviewers', reviewerRoutes);
app.use('/api/flashcards', flashcardRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/subjects', subjectRoutes);

// Serve static files
app.use(express.static(path.join(__dirname, '../public')));

// Page routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/landing.html'));
});

app.get('/app', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/app.html'));
});

app.get('/admin.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/admin.html'));
});

// Error handler (must be last)
app.use(errorHandler);

app.listen(PORT, async () => {
    console.log(`✅ ReviewHub server running on http://localhost:${PORT}`);
    
    // Initialize admin account on startup
    await initializeAdmin();
});
