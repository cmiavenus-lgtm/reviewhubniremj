# 🚀 ReviewHub Setup Guide

**Welcome!** This guide will help you set up the ReviewHub project on your computer from scratch. Follow each step carefully.

---

## 📋 What You'll Need

Before starting, make sure you have these installed:

1. **Node.js** (v14 or higher)
   - Download: https://nodejs.org/
   - Choose the LTS (Long Term Support) version
   - Verify installation: Open Command Prompt and type `node --version`

2. **MySQL** (v8 or higher)
   - Download: https://dev.mysql.com/downloads/installer/
   - Choose "MySQL Installer for Windows"
   - During installation, remember your **root password**!

3. **Code Editor** (Optional but recommended)
   - VS Code: https://code.visualstudio.com/
   - Or any text editor you prefer

4. **Web Browser**
   - Chrome, Firefox, or Edge (any modern browser)

---

## 🎯 Step-by-Step Setup

### Step 1: Get the Project Files

1. Copy the entire `review_hub` folder to your computer
2. Place it in a location you can easily find (e.g., `C:\Projects\review_hub`)

---

### Step 2: Install Node.js Dependencies

1. Open **Command Prompt** (Windows Key + R, type `cmd`, press Enter)
2. Navigate to the project folder:
   ```bash
   cd C:\Projects\review_hub
   ```
3. Install all required packages:
   ```bash
   npm install
   ```
4. Wait for installation to complete (this may take 2-5 minutes)
5. You should see a message like "added XXX packages"

---

### Step 3: Setup MySQL Database

#### Option A: Using MySQL Workbench (Easier)

1. Open **MySQL Workbench**
2. Click on your local MySQL connection (usually "Local instance MySQL80")
3. Enter your root password
4. Click **File** → **Open SQL Script**
5. Navigate to `C:\Projects\review_hub\setup_database.sql`
6. Click **Open**
7. Click the **⚡ Execute** button (or press Ctrl+Shift+Enter)
8. Wait for completion - you should see "Action Output" showing success messages
9. Verify: Look for `reviewhub_system` in the left sidebar under "Schemas"

#### Option B: Using Command Line

1. Open **Command Prompt**
2. Navigate to project folder:
   ```bash
   cd C:\Projects\review_hub
   ```
3. Run the setup script:
   ```bash
   mysql -u root -p < setup_database.sql
   ```
4. Enter your MySQL root password when prompted
5. Wait for completion (no error messages = success!)

---

### Step 4: Get Your Groq API Key (FREE)

1. Go to: https://console.groq.com/
2. Click **Sign Up** (or Sign In if you have an account)
3. Sign up with Google, GitHub, or email
4. After logging in, click **API Keys** in the left sidebar
5. Click **Create API Key**
6. Give it a name (e.g., "ReviewHub")
7. Click **Submit**
8. **IMPORTANT:** Copy the API key immediately (it starts with `gsk_`)
9. Save it somewhere safe - you'll need it in the next step!

---

### Step 5: Setup Gmail for Password Reset (Optional but Recommended)

1. Go to your **Google Account**: https://myaccount.google.com/
2. Click **Security** in the left sidebar
3. Enable **2-Step Verification** if not already enabled
4. After enabling 2-Step, go back to Security
5. Scroll down to **App passwords**
6. Click **App passwords**
7. Select **Mail** and **Windows Computer**
8. Click **Generate**
9. Copy the 16-character password (format: `xxxx xxxx xxxx xxxx`)
10. Save it - you'll need it in the next step!

---

### Step 6: Configure Environment Variables

1. Open the `.env` file in the project root folder
2. Update the following values:

```env
# Leave this as is
PORT=3000

# CHANGE THIS! Use a long random string (at least 32 characters)
# Example: use a password generator or type random characters
JWT_SECRET=your_super_long_random_secret_key_here_make_it_at_least_32_characters

# Paste your Groq API key from Step 4
GROQ_API_KEY=gsk_your_actual_groq_api_key_here

# MySQL Configuration
DB_HOST=localhost
DB_USER=root
# CHANGE THIS! Enter your MySQL root password
DB_PASSWORD=your_mysql_password_here
DB_NAME=reviewhub_system

# Email Configuration (from Step 5)
# CHANGE THIS! Enter your Gmail address
EMAIL_USER=your_email@gmail.com
# CHANGE THIS! Enter your Gmail App Password (16 characters)
EMAIL_PASSWORD=xxxx xxxx xxxx xxxx
APP_URL=http://localhost:3000
```

3. **Save the file** (Ctrl+S)

**⚠️ IMPORTANT SECURITY NOTES:**
- Never share your `.env` file with anyone
- Never upload it to GitHub or any public place
- Keep your API keys secret!

---

### Step 7: Start the Server

1. Open **Command Prompt**
2. Navigate to project folder:
   ```bash
   cd C:\Projects\review_hub
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. You should see:
   ```
   ✅ MySQL Connected
   🚀 Server running on http://localhost:3000
   ```

**If you see errors, check the [Troubleshooting](#-troubleshooting) section below!**

---

### Step 8: Open the Application

1. Open your web browser
2. Go to: http://localhost:3000
3. You should see the ReviewHub landing page!
4. Click **Sign Up** to create your account
5. Fill in your details and start using ReviewHub!

---

## ✅ Verification Checklist

Make sure everything is working:

- [ ] Node.js is installed (`node --version` shows a version number)
- [ ] MySQL is installed and running
- [ ] Database `reviewhub_system` exists in MySQL
- [ ] All dependencies installed (`node_modules` folder exists)
- [ ] `.env` file is configured with your credentials
- [ ] Server starts without errors
- [ ] Can access http://localhost:3000 in browser
- [ ] Can register a new account
- [ ] Can login successfully

---

## 🐛 Troubleshooting

### Problem: "npm is not recognized"
**Solution:** Node.js is not installed or not in PATH
- Reinstall Node.js from https://nodejs.org/
- Make sure to check "Add to PATH" during installation
- Restart Command Prompt after installation

---

### Problem: "Cannot connect to MySQL"
**Solution:** MySQL is not running or wrong credentials
- Open **Services** (Windows Key + R, type `services.msc`)
- Find "MySQL80" (or similar)
- Right-click → Start
- Check your password in `.env` matches your MySQL root password

---

### Problem: "Database 'reviewhub_system' does not exist"
**Solution:** Database setup script didn't run
- Re-run `setup_database.sql` in MySQL Workbench
- Or run: `mysql -u root -p < setup_database.sql`

---

### Problem: "Error: ER_ACCESS_DENIED_ERROR"
**Solution:** Wrong MySQL password
- Open `.env` file
- Update `DB_PASSWORD` with your correct MySQL root password
- Save and restart the server

---

### Problem: "Groq API Error 401"
**Solution:** Invalid or missing API key
- Go to https://console.groq.com/keys
- Create a new API key
- Copy it to `.env` file under `GROQ_API_KEY`
- Make sure there are no extra spaces
- Restart the server

---

### Problem: "Port 3000 is already in use"
**Solution:** Another app is using port 3000
- Option 1: Close other apps using port 3000
- Option 2: Change `PORT=3001` in `.env` file
- Restart the server

---

### Problem: "Email not sending"
**Solution:** Gmail App Password issue
- Make sure you're using an **App Password**, not your regular Gmail password
- Enable 2-Step Verification first
- Generate a new App Password
- Copy it exactly (with or without spaces) to `.env`
- Restart the server

---

### Problem: Server starts but page won't load
**Solution:** Check browser and URL
- Make sure you're going to `http://localhost:3000` (not https)
- Try a different browser
- Clear browser cache (Ctrl+Shift+Delete)
- Check if firewall is blocking the connection

---

### Problem: "Cannot find module 'express'"
**Solution:** Dependencies not installed
- Run `npm install` again
- Make sure you're in the correct folder
- Check if `node_modules` folder exists

---

## 🔄 Restarting the Server

If you make changes to `.env` or backend code:

1. Stop the server: Press **Ctrl+C** in Command Prompt
2. Start again: `npm start`

---

## 📝 Quick Reference Commands

```bash
# Navigate to project
cd C:\Projects\review_hub

# Install dependencies
npm install

# Start server
npm start

# Stop server
Ctrl+C

# Check Node.js version
node --version

# Check npm version
npm --version

# Setup database
mysql -u root -p < setup_database.sql
```

---

## 🎓 First Time Using the App?

### Create Your First Reviewer:

1. **Register** an account
2. **Login** with your credentials
3. Go to **Library** page
4. Click **"Create New Reviewer"**
5. Choose **"AI Generate"** tab
6. Fill in:
   - Topic: "Photosynthesis"
   - Subject: "Science"
   - Grade Level: "Grade 10"
   - Difficulty: "Medium"
7. Click **"Generate Reviewer"**
8. Wait 10-30 seconds for AI to generate
9. View your reviewer!

### Try Other Features:

- **Flashcards**: Generate flashcards from your reviewer
- **Sample Exam**: Take a practice test
- **My Notes**: Write study notes and convert them to reviewers
- **Progress**: Track your exam scores and study streaks

---

## 📞 Need More Help?

1. Check the main **README.md** for detailed documentation
2. Review error messages carefully
3. Make sure all steps were followed in order
4. Verify all credentials in `.env` are correct
5. Try restarting your computer if nothing works

---

## 🎉 You're All Set!

If you've completed all steps successfully, you're ready to use ReviewHub!

**Happy Studying! 📚✨**

---

## 📌 Important Files Reference

| File | Purpose |
|------|---------|
| `setup_database.sql` | Creates the database and tables |
| `.env` | Your secret configuration (passwords, API keys) |
| `package.json` | Lists all dependencies |
| `backend/server.js` | Main server file |
| `public/app.html` | Main application page |
| `README.md` | Complete project documentation |

---

## 🔐 Security Reminders

- ✅ Keep `.env` file private
- ✅ Never share API keys
- ✅ Use strong passwords
- ✅ Don't commit `.env` to Git
- ✅ Change JWT_SECRET to something unique

---

**Last Updated:** January 2025
