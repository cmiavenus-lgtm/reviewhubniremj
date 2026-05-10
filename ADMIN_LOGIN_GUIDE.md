# Admin System Setup & Testing Guide

## Quick Start - Admin Login Fixed ✅

The admin system is now fully functional with proper authentication, validation, and error handling.

## Admin Credentials

```
📧 Email: reviewhub.remj@gmail.com
🔑 Password: reviewhub1234
```

## Step 1: Ensure Database Admin Account Exists

### Option A: Automatic (Recommended)
When you start the server, it automatically creates/updates the admin account:

```bash
node backend/server.js
```

Expected output:
```
✅ ReviewHub server running on http://localhost:3000
✅ Admin account already exists
```

### Option B: Manual Database Setup
If the admin account doesn't exist or has the wrong password, run:

```bash
# From project root
node backend/scripts/resetAdminPassword.js

# Or with custom password
node backend/scripts/resetAdminPassword.js yourcustompassword
```

## Step 2: Access Admin Portal

1. Open browser and go to: `http://localhost:3000/admin.html`
2. You'll see the admin login page with:
   - Email field
   - Password field (with eye icon to toggle visibility)
   - "Sign In" button (purple theme)
   - Features showcase on the right

## Step 3: Login & Dashboard Access

### Login Steps:
1. Enter email: `reviewhub.remj@gmail.com`
2. Enter password: `reviewhub1234`
3. Click "Sign In" button

### Expected Behavior:
- ✅ Form validates email format
- ✅ Form validates password length (minimum 6 characters)
- ✅ "Signing in..." message appears
- ✅ API authenticates credentials against database
- ✅ System verifies admin role
- ✅ Success message: "Admin login successful! Welcome back."
- ✅ Automatic redirect to Admin Dashboard

### Dashboard Features:
Once logged in, you can access:

1. **Dashboard** - System overview with stats cards
   - Total Users
   - Total Reviewers
   - Total Subjects
   - Total Exams
   - Average Score
   - Recent Users
   - Top Subjects

2. **Manage Users** - User administration
   - View all users
   - Search and filter
   - View user details and statistics
   - Delete users

3. **Manage Reviewers** - Reviewer management
   - View all reviewers
   - Filter by subject
   - Delete reviewers

4. **Manage Subjects** - Subject overview
   - View all subjects
   - Usage statistics
   - User count per subject

5. **Reports & Analytics** - System analytics
   - User growth trends
   - Exam performance metrics
   - Activity by type
   - Subject popularity
   - Customizable time filters (daily/weekly/monthly)

6. **System Settings** - System configuration
   - System information
   - Feature status
   - System actions (clear cache, backup, view logs)

## Step 4: Troubleshooting

### Problem: Login fails with "Email and password are required"
- **Solution:** Make sure both fields are filled

### Problem: Login fails with "Password must be at least 6 characters"
- **Solution:** Ensure password is at least 6 characters

### Problem: Login fails with "Admin access required"
- **Reason:** Account exists but doesn't have Admin role
- **Solution:** Run `node backend/scripts/resetAdminPassword.js`

### Problem: Connection refused on localhost:3000
- **Solution:** Make sure backend server is running
  ```bash
  cd backend
  node server.js
  ```

### Problem: Dashboard doesn't load after login
- **Solution:** Check browser console (F12) for errors
- Look for API response issues or network errors

### Problem: "Invalid response from server"
- **Solution:** Verify backend API is running and returning proper JSON

## Step 5: Testing the Admin Account

### Using Browser Developer Tools (F12):

1. **Test Login Success:**
   - Open Console tab
   - Enter email: `reviewhub.remj@gmail.com`
   - Enter password: `reviewhub1234`
   - Click Sign In
   - Check Console for logs: "Admin auth valid, showing app"
   - Check if localStorage has 'adminToken' and 'adminUser'

2. **Test with Wrong Credentials:**
   - Try wrong password: Should show "Login failed"
   - Try non-existent email: Should show "Login failed"

3. **Check Storage:**
   ```javascript
   // In Console:
   localStorage.getItem('adminToken')  // Should return a long JWT token
   JSON.parse(localStorage.getItem('adminUser'))  // Should show admin user object
   ```

## Step 6: Verify Admin Account in Database

```sql
-- Check if admin account exists
SELECT id, email, first_name, last_name, role FROM users 
WHERE email = 'reviewhub.remj@gmail.com';

-- Should return:
-- id | email | first_name | last_name | role
-- (some ID) | reviewhub.remj@gmail.com | Admin | Account | Admin
```

## Step 7: API Endpoints Reference

All admin endpoints are protected with JWT authentication:

```
POST   /api/auth/login                    - Admin login
GET    /api/admin/dashboard/stats         - Dashboard statistics
GET    /api/admin/users                   - Get all users (paginated)
GET    /api/admin/users/:userId           - Get user details
PUT    /api/admin/users/:userId           - Update user
DELETE /api/admin/users/:userId           - Delete user
GET    /api/admin/reviewers               - Get all reviewers
DELETE /api/admin/reviewers/:reviewerId   - Delete reviewer
GET    /api/admin/subjects                - Get all subjects
GET    /api/admin/reports                 - Get analytics reports
GET    /api/admin/activity                - Get activity log
GET    /api/admin/settings                - Get system settings
```

## Step 8: Security Notes

- Admin passwords are hashed with bcryptjs (10 salt rounds)
- JWT tokens expire after 7 days
- All admin endpoints require valid Bearer token
- Admin role verification on every protected request
- Automatic token validation with role checking

## Step 9: Password Management

### Change Admin Password:

```bash
# Using the reset utility
node backend/scripts/resetAdminPassword.js newpassword123

# Or use database directly:
-- Generate bcrypt hash first, then:
UPDATE users 
SET password_hash = 'bcrypt-hash-here' 
WHERE email = 'reviewhub.remj@gmail.com';
```

## System Files Location

- Admin App Controller: `/public/js/admin/adminApp.js`
- Admin UI: `/public/admin.html`
- Admin Styling: `/public/css/admin.css`
- Admin Routes: `/backend/routes/admin.js`
- Admin Controller: `/backend/controllers/adminController.js`
- Initialize Script: `/backend/scripts/initializeAdmin.js`
- Password Reset: `/backend/scripts/resetAdminPassword.js`

---

## Status Check

When you start the server, check for:

✅ Server running message
✅ Admin account creation/exists message
✅ No database errors

Then visit `/admin.html` and verify:
✅ Login form displays correctly
✅ Both email and password fields work
✅ Eye icon toggles password visibility
✅ Form validates and submits
✅ Dashboard loads on successful login

**Everything is now ready to use!** 🚀
