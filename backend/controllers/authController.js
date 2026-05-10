const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const db = require('../config/database');

// Transporter para sa pagpapadala ng emails (gamit ang credentials sa .env)
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
    }
});

// Function para mag-send ng OTP Code bago mag-register
const sendOTP = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ error: 'Email is required' });

        // Check kung registered na
        const [existing] = await db.query('SELECT id FROM users WHERE email = ? AND is_verified = 1', [email]);
        if (existing.length > 0) return res.status(400).json({ error: 'Email already registered and verified.' });

        // Generate 6-digit code
        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

        // Burahin ang mga lumang OTP para sa email na ito
        await db.query('DELETE FROM otp_verifications WHERE email = ?', [email]);

        // I-save ang bagong OTP
        await db.query('INSERT INTO otp_verifications (email, code) VALUES (?, ?)', [email, otpCode]);

        // I-send sa email
        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: email,
            subject: 'ReviewHub Verification Code',
            html: `<h3>Your verification code is: <b style="font-size: 24px; color: #2D5F3F;">${otpCode}</b></h3>
                   <p>This code will expire in 10 minutes.</p>`
        });

        res.json({ message: 'Verification code sent to your email!' });
    } catch (error) {
        console.error('OTP Error:', error);
        res.status(500).json({ error: 'Failed to send code.' });
    }
};

// Function para i-verify ang OTP Code
const verifyOTP = async (req, res) => {
    try {
        const { email, code } = req.body;
        const [record] = await db.query(
            'SELECT * FROM otp_verifications WHERE email = ? AND code = ? AND expires_at > CURRENT_TIMESTAMP',
            [email, code]
        );

        if (record.length === 0) {
            return res.status(400).json({ error: 'Invalid or expired code.' });
        }

        res.json({ message: 'Email verified successfully!' });
    } catch (error) {
        res.status(500).json({ error: 'Verification failed.' });
    }
};

// Register new user
const register = async (req, res) => {
    try {
        const { first_name, last_name, email, password, grade_level, school, otp_code } = req.body;

        // Double check sa backend kung verified na talaga ang OTP
        const [validOtp] = await db.query(
            'SELECT * FROM otp_verifications WHERE email = ? AND code = ?',
            [email, otp_code]
        );
        if (validOtp.length === 0) {
            return res.status(400).json({ error: 'Please verify your email first with a valid code.' });
        }

        // Validate required fields
        if (!first_name || !last_name || !email || !password) {
            return res.status(400).json({ error: 'First name, last name, email, and password are required' });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ error: 'Invalid email format' });
        }

        // Validate password length
        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters' });
        }

        // Check if email already exists and if it's verified
        const [existing] = await db.query('SELECT id, is_verified FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Email already registered' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert user sa Database
        try {
            await db.query(
                'INSERT INTO users (first_name, last_name, email, password_hash, grade_level, school, is_verified) VALUES (?, ?, ?, ?, ?, ?, 1)',
                [first_name, last_name, email, hashedPassword, grade_level || null, school || null]
            );
            
            // Linisin ang OTP table
            await db.query('DELETE FROM otp_verifications WHERE email = ?', [email]);

            res.status(201).json({ message: 'Account created successfully! You can now login.' });
        } catch (dbError) {
            console.error('Database Error:', dbError);
            return res.status(500).json({ error: 'Database error' });
        }
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ error: error.message || 'Registration failed' });
    }
};

// Login user
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        // Find user
        const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (users.length === 0) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const user = users[0];

        // Check kung verified na ang email
        if (!user.is_verified) {
            return res.status(403).json({ error: 'Please verify your email address before logging in.' });
        }

        // Verify password
        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        // Generate JWT
        const token = jwt.sign(
            { userId: user.id },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            token,
            user: {
                id: user.id,
                first_name: user.first_name,
                last_name: user.last_name,
                email: user.email,
                grade_level: user.grade_level,
                school: user.school,
                role: user.role || 'User',
                created_at: user.created_at
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
};

// Bagong function para sa email verification
const verifyEmail = async (req, res) => {
    try {
        const { token } = req.query;

        if (!token) {
            return res.status(400).send('<h1>Invalid Link</h1>');
        }

        const [users] = await db.query('SELECT id FROM users WHERE verification_token = ?', [token]);

        if (users.length === 0) {
            return res.status(400).send('<h1>Invalid or Expired Token</h1>');
        }

        await db.query('UPDATE users SET is_verified = 1, verification_token = NULL WHERE id = ?', [users[0].id]);

        // I-redirect sa login page o magpakita ng success message
        res.send('<h1>Email Verified!</h1><p>Maaari ka nang mag-login. <a href="/">Pumunta sa Login</a></p>');
    } catch (error) {
        console.error('Verify email error:', error);
        res.status(500).send('<h1>Verification failed. Please try again.</h1>');
    }
};

// Get current user
const getCurrentUser = async (req, res) => {
    try {
        const [users] = await db.query(
            'SELECT id, first_name, last_name, email, grade_level, school, role, created_at FROM users WHERE id = ?',
            [req.userId]
        );

        if (users.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({ user: users[0] });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ error: 'Failed to get user data' });
    }
};

// Update profile
const updateProfile = async (req, res) => {
    try {
        const { first_name, last_name, grade_level, school } = req.body;

        if (!first_name || !last_name) {
            return res.status(400).json({ error: 'First name and last name are required' });
        }

        await db.query(
            'UPDATE users SET first_name = ?, last_name = ?, grade_level = ?, school = ? WHERE id = ?',
            [first_name, last_name, grade_level || null, school || null, req.userId]
        );

        res.json({ message: 'Profile updated successfully' });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: 'Failed to update profile' });
    }
};

// Change password
const changePassword = async (req, res) => {
    try {
        const { current_password, new_password } = req.body;

        if (!current_password || !new_password) {
            return res.status(400).json({ error: 'Current and new password are required' });
        }

        if (new_password.length < 6) {
            return res.status(400).json({ error: 'New password must be at least 6 characters' });
        }

        const [users] = await db.query('SELECT password_hash FROM users WHERE id = ?', [req.userId]);
        if (users.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const validPassword = await bcrypt.compare(current_password, users[0].password_hash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Current password is incorrect' });
        }

        const hashedPassword = await bcrypt.hash(new_password, 10);
        await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [hashedPassword, req.userId]);

        res.json({ message: 'Password changed successfully' });
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({ error: 'Failed to change password' });
    }
};

// Delete account
const deleteAccount = async (req, res) => {
    try {
        await db.query('DELETE FROM study_streaks WHERE user_id = ?', [req.userId]);
        await db.query('DELETE FROM exam_sessions WHERE user_id = ?', [req.userId]);
        await db.query('DELETE FROM flashcards WHERE user_id = ?', [req.userId]);
        await db.query('DELETE FROM notes WHERE user_id = ?', [req.userId]);
        await db.query('DELETE FROM reviewers WHERE user_id = ?', [req.userId]);
        await db.query('DELETE FROM users WHERE id = ?', [req.userId]);

        res.json({ message: 'Account deleted successfully' });
    } catch (error) {
        console.error('Delete account error:', error);
        res.status(500).json({ error: 'Failed to delete account' });
    }
};

module.exports = {
    register,
    login,
    sendOTP,
    verifyOTP,
    verifyEmail,
    getCurrentUser,
    updateProfile,
    changePassword,
    deleteAccount
};
