# ReviewHub Admin System Documentation

## Overview
The ReviewHub Admin Portal is a comprehensive system management interface that allows administrators to manage users, reviewers, subjects, and view analytics. The system automatically creates a default admin account on first startup.

## Default Admin Account

### Credentials
- **Email:** reviewhub.remj@gmail.com
- **Password:** reviewhub1234
- **Role:** Admin

**Note:** These credentials are automatically created on the first server startup if no admin account exists.

## Features

### 1. Dashboard
The main dashboard provides an overview of the system:
- **Total Users:** Count of registered users
- **Total Reviewers:** Number of AI-generated reviewers
- **Total Subjects:** Unique study subjects
- **Total Exams:** Completed exam sessions
- **Average Score:** System-wide average exam score
- **Recent Users:** Latest registered users
- **Top Subjects:** Most popular study subjects

### 2. User Management
Manage all registered users in the system:
- **View All Users:** Paginated list of users with search functionality
- **User Details:** View comprehensive user statistics including:
  - Personal information (name, email, school, grade level)
  - Number of reviewers created
  - Number of notes
  - Number of flashcards
  - Exam statistics (total taken, average score, best score)
- **Edit User:** Update user information
- **Delete User:** Permanently remove user and all associated data

### 3. Reviewer Management
Manage all AI-generated study reviewers:
- **View All Reviewers:** List all reviewers with creator information
- **Filter by Subject:** Filter reviewers by subject
- **Difficulty Levels:** Easy, Medium, Hard
- **Delete Reviewer:** Remove specific reviewers

### 4. Subject Management
View and manage all study subjects:
- **View Subjects:** Grid view of all subjects with statistics
- **Subject Stats:** Number of reviewers and active users per subject
- **Subject Details:** Detailed information about each subject

### 5. Reports & Analytics
Monitor system activity and performance:
- **User Growth:** Track new user registrations over time
- **Exam Performance:** Monitor average exam scores and completion rates
- **Activity by Type:** Analyze different types of system activities
- **Subject Popularity:** See which subjects are most used
- **Time Filters:** View data for today, this week, or this month

### 6. Activity Log
Track all system activities:
- **User Activities:** View activities filtered by user
- **Activity Types:** See different action types (login, create, update, etc.)
- **Timestamps:** Detailed activity timestamps
- **Pagination:** Browse through activity history

### 7. System Settings
Configure and monitor the system:
- **General Settings:** System name, admin email, version
- **System Limits:** Upload size limits, session timeout
- **Active Features:** Enable/disable system features
- **Database Info:** Database connection and backup information
- **System Actions:**
  - Clear Cache
  - Backup Database
  - View System Logs
  - Check System Health

## Accessing the Admin Portal

### Method 1: Direct URL
Navigate directly to: `http://localhost:3000/admin.html`

### Method 2: Landing Page Link
Click the "Admin" button in the top navigation bar of the landing page.

### Method 3: Login Redirect
Log in with admin credentials on the regular login page and you'll be automatically redirected to the admin dashboard.

## Database Schema Changes

### Users Table
Added `role` field to track user roles:
```sql
ALTER TABLE users ADD COLUMN role ENUM('User', 'Admin') DEFAULT 'User';
ALTER TABLE users ADD INDEX idx_role (role);
```

## API Endpoints

All admin endpoints require authentication and admin role authorization.

### Dashboard
- `GET /api/admin/dashboard/stats` - Get dashboard statistics

### User Management
- `GET /api/admin/users` - List all users (paginated)
- `GET /api/admin/users/:userId` - Get user details
- `PUT /api/admin/users/:userId` - Update user
- `DELETE /api/admin/users/:userId` - Delete user

### Reviewer Management
- `GET /api/admin/reviewers` - List all reviewers
- `DELETE /api/admin/reviewers/:reviewerId` - Delete reviewer

### Subject Management
- `GET /api/admin/subjects` - List all subjects

### Reports
- `GET /api/admin/reports` - Get reports (query: type=daily|weekly|monthly)

### Activity
- `GET /api/admin/activity` - Get activity log (paginated)

### Settings
- `GET /api/admin/settings` - Get system settings

## Security Features

### Authentication & Authorization
1. **JWT Token:** Admin login uses JWT token authentication
2. **Admin Middleware:** `authorizeAdmin` middleware validates:
   - Valid JWT token
   - User role is 'Admin'
3. **Protected Routes:** All admin routes require authorization

### Best Practices
- Never share admin credentials
- Regularly monitor system activity
- Backup database periodically
- Keep the system updated

## File Structure

```
backend/
├── controllers/
│   └── adminController.js          # Admin business logic
├── routes/
│   └── admin.js                    # Admin API routes
├── middleware/
│   └── auth.js                     # Authentication & authorization
└── scripts/
    └── initializeAdmin.js          # Admin initialization

public/
├── admin.html                       # Admin portal main page
├── js/
│   └── admin/
│       ├── adminApp.js             # Main admin app controller
│       └── pages/
│           ├── adminDashboard.js   # Dashboard page
│           ├── manageUsers.js      # User management page
│           ├── manageReviewers.js  # Reviewer management page
│           ├── manageSubjects.js   # Subject management page
│           ├── reportsAnalytics.js # Reports page
│           └── systemSettings.js   # Settings page
└── css/
    └── admin.css                   # Admin portal styles
```

## Troubleshooting

### Admin Account Not Created
If the admin account wasn't created on startup:
1. Check database connection in `.env`
2. Verify `setup_database.sql` was executed
3. Check server logs for errors
4. Manually create admin account in database:
```sql
INSERT INTO users (first_name, last_name, email, password_hash, role)
VALUES ('Admin', 'Dashboard', 'reviewhub.remj@gmail.com', '<hashed_password>', 'Admin');
```

### Login Issues
- Verify credentials are correct
- Check browser console for errors
- Clear browser cache and localStorage
- Verify server is running on correct port

### Database Connection
- Check `.env` file for correct database credentials
- Verify MySQL server is running
- Check database name is correct

## Development Notes

### Adding New Admin Pages
1. Create new page class in `public/js/admin/pages/`
2. Add page loader method in `AdminApp` class
3. Add navigation link in sidebar
4. Create corresponding backend API endpoint if needed
5. Add CSS styles to `admin.css`

### Extending Admin Functions
1. Add new methods to `AdminController`
2. Create corresponding API routes
3. Update admin pages to call new endpoints
4. Add UI components as needed

## Support
For issues or questions about the admin system, refer to the main ReviewHub documentation or contact the development team.
