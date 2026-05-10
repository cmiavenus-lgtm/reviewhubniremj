# ⚡ Quick Start Guide

Get ReviewHub running in 5 minutes!

## 🎯 Prerequisites Checklist
- [ ] Node.js installed (v14+)
- [ ] MySQL installed (v8+)
- [ ] Groq API key ([Get free key](https://console.groq.com/))

## 🚀 5-Minute Setup

### 1️⃣ Install Dependencies (30 seconds)
```bash
npm install
```

### 2️⃣ Setup Database (1 minute)
```bash
mysql -u root -p < setup_database.sql
```
Enter your MySQL password when prompted.

### 3️⃣ Configure Environment (1 minute)
Copy `.env.example` to `.env`:
```bash
copy .env.example .env
```

Edit `.env` and update:
```env
GROQ_API_KEY=gsk_your_actual_key_here
DB_PASSWORD=your_mysql_password
JWT_SECRET=change_this_to_random_string_abc123xyz
```

### 4️⃣ Start Server (10 seconds)
```bash
npm start
```

### 5️⃣ Open Browser
Visit: **http://localhost:3000**

## 🎉 You're Ready!

### First Steps:
1. **Register** a new account
2. Go to **Library** → **Create New Reviewer**
3. Try **AI Generate** with a topic like "Photosynthesis"
4. Explore **Flashcards** and **Sample Exam**

## 🆘 Quick Troubleshooting

### Database Error?
```bash
# Check MySQL is running
mysql -u root -p

# Verify database exists
SHOW DATABASES;
USE reviewhub_system;
SHOW TABLES;
```

### Port 3000 Already in Use?
Change port in `.env`:
```env
PORT=3001
```

### AI Generation Not Working?
- Verify Groq API key is correct
- Check internet connection
- Ensure no spaces/quotes around API key in `.env`

## 📚 Next Steps

- Read full [README.md](README.md) for detailed documentation
- Check [SETUP_GUIDE.md](SETUP_GUIDE.md) for comprehensive setup
- See [GITHUB_SETUP.md](GITHUB_SETUP.md) to push to GitHub

## 💡 Pro Tips

- Use **Ctrl+Shift+I** to open browser DevTools for debugging
- Check browser console for JavaScript errors
- Check terminal for server errors
- Test with sample data before creating real reviewers

---

**Need Help?** Email: carlanderson22k@gmail.com
