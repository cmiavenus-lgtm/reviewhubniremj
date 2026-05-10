# 🚀 GitHub Setup Guide

Follow these steps to push your ReviewHub project to GitHub.

## Prerequisites
- Git installed on your computer ([Download Git](https://git-scm.com/downloads))
- GitHub account ([Sign up](https://github.com/signup))

## Step-by-Step Instructions

### 1. Initialize Git Repository
Open terminal/command prompt in your project folder and run:
```bash
cd c:\Projects\review_hub
git init
```

### 2. Configure Git (First Time Only)
```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

### 3. Add All Files to Git
```bash
git add .
```

### 4. Create Initial Commit
```bash
git commit -m "Initial commit: ReviewHub AI Study Platform"
```

### 5. Create GitHub Repository
1. Go to [GitHub](https://github.com)
2. Click the **"+"** icon in top-right corner
3. Select **"New repository"**
4. Fill in:
   - **Repository name**: `reviewhub` (or your preferred name)
   - **Description**: "AI-powered study platform with reviewer generation, flashcards, and practice exams"
   - **Visibility**: Choose Public or Private
   - **DO NOT** initialize with README, .gitignore, or license (we already have these)
5. Click **"Create repository"**

### 6. Connect Local Repository to GitHub
Copy the commands from GitHub's "push an existing repository" section, or use:
```bash
git remote add origin https://github.com/YOUR_USERNAME/reviewhub.git
git branch -M main
git push -u origin main
```

**Replace `YOUR_USERNAME` with your actual GitHub username!**

### 7. Verify Upload
1. Refresh your GitHub repository page
2. You should see all your files uploaded
3. README.md will be displayed on the repository homepage

## 🔐 Important: Protect Your Secrets

### Before Pushing, Verify .env is Ignored
```bash
git status
```

**Make sure `.env` is NOT listed!** It should be ignored by `.gitignore`.

### If .env Appears in Git Status:
```bash
git rm --cached .env
git commit -m "Remove .env from tracking"
```

### Create .env.example for Others
Create a template file without real credentials:
```bash
# Copy .env to .env.example
cp .env .env.example
```

Then edit `.env.example` and replace real values with placeholders:
```env
PORT=3000
JWT_SECRET=your_secret_key_here
GROQ_API_KEY=your_groq_api_key_here
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=reviewhub_system
```

Add and commit:
```bash
git add .env.example
git commit -m "Add environment variables template"
git push
```

## 📝 Future Updates

### Making Changes and Pushing
```bash
# 1. Make your changes to files

# 2. Check what changed
git status

# 3. Add changed files
git add .

# 4. Commit with message
git commit -m "Description of changes"

# 5. Push to GitHub
git push
```

### Common Git Commands
```bash
# View commit history
git log

# View current status
git status

# View differences
git diff

# Create new branch
git checkout -b feature-name

# Switch branches
git checkout main

# Pull latest changes
git pull
```

## 🎯 Repository Settings (Optional)

### Add Topics
1. Go to your repository on GitHub
2. Click **"Add topics"** near the description
3. Add: `ai`, `education`, `study-platform`, `nodejs`, `mysql`, `groq`, `flashcards`

### Add Repository Description
Click the ⚙️ icon next to "About" and add:
- **Description**: "AI-powered study platform with reviewer generation, flashcards, and practice exams"
- **Website**: Your deployed URL (if any)
- **Topics**: As mentioned above

### Enable Issues
1. Go to **Settings** → **General**
2. Under "Features", check **Issues**
3. This allows others to report bugs and suggest features

### Add README Badges (Optional)
Your README already has badges! They'll work once you push to GitHub.

## 🌐 Deploy to Production (Optional)

Consider deploying to:
- **Heroku** (Free tier available)
- **Railway** (Easy Node.js deployment)
- **DigitalOcean** (More control)
- **AWS** (Scalable)

## ❓ Troubleshooting

### "Permission denied (publickey)"
You need to set up SSH keys. Follow [GitHub's SSH guide](https://docs.github.com/en/authentication/connecting-to-github-with-ssh).

Or use HTTPS instead:
```bash
git remote set-url origin https://github.com/YOUR_USERNAME/reviewhub.git
```

### "Repository not found"
- Check the repository URL is correct
- Verify you have access to the repository
- Make sure you're logged into the correct GitHub account

### "Failed to push some refs"
```bash
# Pull latest changes first
git pull origin main --rebase

# Then push
git push
```

## 🎉 Success!

Your ReviewHub project is now on GitHub! Share the link with:
- Classmates who want to contribute
- Teachers for project submission
- Your portfolio/resume

**Repository URL Format:**
```
https://github.com/YOUR_USERNAME/reviewhub
```

---

Need help? Contact: carlanderson22k@gmail.com
