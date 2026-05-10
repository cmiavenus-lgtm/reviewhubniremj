# 📚 ReviewHub - AI-Powered Study Platform

![ReviewHub Banner](https://img.shields.io/badge/ReviewHub-AI%20Study%20Platform-2D5F3F?style=for-the-badge&logo=graduation-cap)
![Version](https://img.shields.io/badge/version-1.0.0-7CB342?style=for-the-badge)
![License](https://img.shields.io/badge/license-MIT-blue?style=for-the-badge)

> Transform your study materials into comprehensive, AI-generated reviewers with flashcards, practice exams, and progress tracking.

## 🌟 Features

### 🤖 AI-Powered Reviewer Generation
- **Smart Content Analysis**: Upload PDFs or paste notes to generate structured study materials
- **Comprehensive Output**: Get overview, key concepts, detailed explanations, and practice questions
- **Customizable Difficulty**: Choose Easy, Medium, or Hard based on your grade level
- **Multiple Input Methods**: AI generation, PDF upload, or manual entry

### 📇 Interactive Flashcards
- **Auto-Generation**: Create flashcards from reviewer key concepts
- **Flip Animation**: Smooth card flipping with click or spacebar
- **Progress Tracking**: Mark cards as "Known" or "Still Learning"
- **Keyboard Navigation**: Arrow keys, K/L shortcuts for efficient studying

### 📝 Practice Exams
- **Multiple Question Types**: Multiple choice, True/False, Identification, Short answer
- **Timed Mode**: Set custom timers (5/10/15/30 min) or go untimed
- **Instant Scoring**: Automatic grading with detailed answer breakdown
- **Performance Analytics**: Track scores, identify weak areas, monitor improvement

### 📊 Progress Dashboard
- **Study Statistics**: Total exams, average score, highest score
- **Study Streaks**: 30-day activity calendar (GitHub-style)
- **Score Trends**: Visual charts showing performance over time
- **Exam History**: Complete log of all past attempts

### 📓 Notes Management
- **Create & Edit**: Simple note-taking interface
- **Search Functionality**: Find notes quickly by title
- **Convert to Reviewer**: Transform notes into AI-generated study materials
- **Organized Storage**: All notes in one centralized location

### 🎨 Modern UI/UX
- **Forest Focus Theme**: Clean, nature-inspired design with green accents
- **Responsive Layout**: Works on desktop, tablet, and mobile
- **Smooth Animations**: Page transitions, card flips, hover effects
- **Intuitive Navigation**: Easy-to-use sidebar with clear sections

## 🛠️ Technology Stack

### Frontend
- **HTML5** - Semantic markup
- **CSS3** - Modern styling with CSS Grid & Flexbox
- **Vanilla JavaScript** - No frameworks, pure JS for performance
- **Font Awesome** - Icon library
- **Google Fonts (Inter)** - Typography

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web application framework
- **MySQL** - Relational database
- **JWT** - Authentication tokens
- **bcrypt** - Password hashing

### AI & Processing
- **Groq API** - AI model (llama-3.3-70b-versatile)
- **pdf2json** - PDF text extraction
- **multer** - File upload handling

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js** (v14 or higher) - [Download](https://nodejs.org/)
- **MySQL** (v8 or higher) - [Download](https://dev.mysql.com/downloads/)
- **Groq API Key** - [Get Free Key](https://console.groq.com/)

## 🚀 Installation & Setup

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/reviewhub.git
cd reviewhub
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Setup MySQL Database
Open MySQL Workbench or MySQL Command Line and run:
```bash
mysql -u root -p < setup_database.sql
```

Or manually:
1. Open `setup_database.sql` in MySQL Workbench
2. Execute the entire script
3. Verify tables were created: `SHOW TABLES;`

### 4. Configure Environment Variables
Create a `.env` file in the root directory:
```env
PORT=3000
JWT_SECRET=your_super_secret_jwt_key_here_change_this
GROQ_API_KEY=your_groq_api_key_here
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=reviewhub_system
```

**Important**: 
- Replace `your_groq_api_key_here` with your actual Groq API key
- Replace `your_mysql_password` with your MySQL root password
- Change `JWT_SECRET` to a random secure string

### 5. Start the Server
```bash
npm start
```

The application will be available at: **http://localhost:3000**

## 📖 Usage Guide

### Creating Your First Reviewer

#### Method 1: AI Generation
1. Navigate to **Library** → Click **"Create New Reviewer"**
2. Select **"AI Generate"** tab
3. Fill in:
   - Topic (e.g., "Photosynthesis")
   - Subject (e.g., "Biology")
   - Grade Level
   - Difficulty (Easy/Medium/Hard)
   - Optional: Paste your notes
4. Click **"Generate"** and wait 10-30 seconds
5. View your comprehensive reviewer!

#### Method 2: PDF Upload
1. Navigate to **Library** → Click **"Create New Reviewer"**
2. Select **"Upload PDF"** tab
3. Choose your PDF file (max 10MB, text-based)
4. Set subject, grade level, and difficulty
5. Click **"Upload & Generate"**
6. AI extracts text and creates reviewer

#### Method 3: Manual Entry
1. Navigate to **Library** → Click **"Create New Reviewer"**
2. Select **"Manual"** tab
3. Fill in all sections manually
4. Click **"Create Reviewer"**

### Studying with Flashcards
1. Go to **Flashcards** page
2. Select a reviewer from dropdown
3. Click **"Generate Flashcards"**
4. Study using:
   - **Click** or **Spacebar** to flip
   - **Arrow Keys** to navigate
   - **K** for Known, **L** for Still Learning

### Taking Practice Exams
1. Go to **Sample Exam** page
2. Select a reviewer
3. Configure timer and display mode
4. Click **"Start Exam"**
5. Answer all questions
6. Click **"Submit Exam"**
7. Review your score and correct answers

### Converting Notes to Reviewers
1. Go to **My Notes** page
2. Create a note with your study content
3. Click **"Convert to Reviewer"**
4. AI generates a full reviewer from your notes
5. Find it in your Library

## 🎯 API Endpoints

### Authentication
- `POST /api/auth/register` - Create new account
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/update-profile` - Update profile
- `PUT /api/auth/change-password` - Change password
- `DELETE /api/auth/delete-account` - Delete account

### Reviewers
- `GET /api/reviewers` - Get all user reviewers
- `GET /api/reviewers/:id` - Get single reviewer
- `POST /api/reviewers/generate` - AI generate reviewer
- `POST /api/reviewers/upload` - Upload PDF and generate
- `POST /api/reviewers/manual` - Create manual reviewer
- `DELETE /api/reviewers/:id` - Delete reviewer

### Flashcards
- `POST /api/flashcards/generate/:reviewer_id` - Generate flashcards
- `GET /api/flashcards/:reviewer_id` - Get flashcards
- `DELETE /api/flashcards/:reviewer_id` - Delete flashcards

### Exams
- `POST /api/exams/start/:reviewer_id` - Start exam
- `POST /api/exams/submit` - Submit exam
- `GET /api/exams/stats` - Get exam statistics
- `GET /api/exams/history` - Get exam history

### Notes
- `GET /api/notes` - Get all notes
- `GET /api/notes/:id` - Get single note
- `POST /api/notes` - Create note
- `PUT /api/notes/:id` - Update note
- `DELETE /api/notes/:id` - Delete note
- `POST /api/notes/:id/convert` - Convert note to reviewer

## 🗂️ Project Structure

```
reviewhub/
├── backend/
│   ├── config/
│   │   └── database.js          # MySQL connection pool
│   ├── controllers/
│   │   ├── authController.js    # Auth logic
│   │   └── reviewersController.js
│   ├── middleware/
│   │   ├── auth.js              # JWT verification
│   │   └── errorHandler.js
│   ├── routes/
│   │   ├── auth.js              # Auth routes
│   │   ├── reviewers.js         # Reviewer routes
│   │   ├── flashcards.js        # Flashcard routes
│   │   ├── exams.js             # Exam routes
│   │   └── notes.js             # Notes routes
│   ├── services/
│   │   ├── groqService.js       # AI integration
│   │   └── pdfService.js        # PDF processing
│   └── server.js                # Express app entry
├── public/
│   ├── css/
│   │   ├── base/                # Reset, variables
│   │   ├── components/          # Buttons, cards, modals
│   │   ├── layout/              # Grid, sidebar
│   │   ├── pages/               # Page-specific styles
│   │   └── main.css             # Main stylesheet
│   ├── js/
│   │   ├── components/          # Reusable components
│   │   ├── pages/               # Page controllers
│   │   └── app.js               # Main app controller
│   └── app.html                 # Single page application
├── uploads/                     # User-uploaded PDFs
├── .env                         # Environment variables
├── .gitignore                   # Git ignore rules
├── package.json                 # Dependencies
├── setup_database.sql           # Database schema
└── README.md                    # This file
```

## 🎨 Design System

### Color Palette
- **Primary**: `#2D5F3F` (Deep Forest Green)
- **Primary Dark**: `#1a3d28`
- **Primary Light**: `#7CB342` (Lime Green)
- **Success**: `#7CB342`
- **Warning**: `#f59e0b`
- **Danger**: `#ef4444`
- **Background**: `#FFFFFF`
- **Surface**: `#F8F9FA`
- **Text**: `#1A1A2A`
- **Text Secondary**: `#6B7280`

### Typography
- **Font Family**: Inter (Google Fonts)
- **Weights**: 300, 400, 500, 600, 700, 800

## 🔒 Security Features

- **Password Hashing**: bcrypt with salt rounds
- **JWT Authentication**: Secure token-based auth
- **SQL Injection Prevention**: Parameterized queries
- **XSS Protection**: Input sanitization
- **CORS Enabled**: Cross-origin resource sharing
- **Environment Variables**: Sensitive data in .env

## 🐛 Troubleshooting

### Database Connection Failed
```bash
# Check MySQL is running
mysql -u root -p

# Verify credentials in .env match MySQL
DB_USER=root
DB_PASSWORD=your_actual_password
```

### AI Generation Not Working
```bash
# Verify Groq API key is valid
# Check internet connection
# Ensure API key in .env has no quotes or spaces
GROQ_API_KEY=gsk_xxxxxxxxxxxxx
```

### PDF Upload Fails
- Ensure PDF is text-based (not scanned image)
- Check file size is under 10MB
- Verify uploads/ folder exists and has write permissions

### Port Already in Use
```bash
# Change port in .env
PORT=3001

# Or kill process using port 3000
# Windows: netstat -ano | findstr :3000
# Mac/Linux: lsof -ti:3000 | xargs kill
```

## 👥 Development Team

- **Jay Mark Del Valle** - Backend Developer
- **Renee Rose** - Frontend Developer
- **Mia Venus Cambe** - Database & Optimization

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📞 Support

Need help? Contact us:
- **Email**: carlanderson22k@gmail.com
- **Issues**: [GitHub Issues](https://github.com/yourusername/reviewhub/issues)

## 🙏 Acknowledgments

- **Groq** for providing the AI API
- **Font Awesome** for icons
- **Google Fonts** for Inter typeface
- All students who inspired this project

---

<div align="center">
  <p>Made with ❤️ for students, by students</p>
  <p>© 2026 ReviewHub. All rights reserved.</p>
</div>
