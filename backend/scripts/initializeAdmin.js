/**
 * Admin Initialization Script
 * Automatically creates default admin account on first run
 * Email: reviewhub.remj@gmail.com
 * Password: reviewhub1234
 */

const bcrypt = require('bcryptjs');
const db = require('../config/database');

const initializeAdmin = async () => {
    try {
        // AUTO-FIX: Idadagdag ang mga kulang na columns automatically para hindi ka na mahirapan
        console.log('🔧 Checking and updating database structure...');
        try {
            await db.query('ALTER TABLE users ADD COLUMN is_verified TINYINT(1) DEFAULT 0');
            console.log('✅ Added is_verified column');
        } catch (e) { /* I-ignore kung nandun na yung column */ }

        try {
            await db.query('ALTER TABLE users ADD COLUMN verification_token VARCHAR(255) DEFAULT NULL');
            console.log('✅ Added verification_token column');
        } catch (e) { /* I-ignore kung nandun na yung column */ }

        // Gawa ng table para sa OTP Verifications
        try {
            await db.query(`
                CREATE TABLE IF NOT EXISTS otp_verifications (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    email VARCHAR(255) NOT NULL,
                    code VARCHAR(6) NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    expires_at TIMESTAMP DEFAULT (CURRENT_TIMESTAMP + INTERVAL 10 MINUTE)
                )
            `);
            console.log('✅ OTP Verifications table ready');
        } catch (e) { console.error('Error creating OTP table:', e); }

        // Check if account already exists with this email
        const [existingUsers] = await db.query(
            'SELECT id, role FROM users WHERE email = ?',
            ['reviewhub.remj@gmail.com']
        );

        // Hash the admin password
        const adminPassword = 'reviewhub1234';
        const hashedPassword = await bcrypt.hash(adminPassword, 10);

        if (existingUsers.length > 0) {
            // Kung existing na, i-update ang role at password
            await db.query(
                'UPDATE users SET role = ?, password_hash = ?, is_verified = 1, first_name = ?, last_name = ? WHERE email = ?',
                ['Admin', hashedPassword, 'Admin', 'Dashboard', 'reviewhub.remj@gmail.com']
            );
            console.log('✨ Admin account (reviewhub.remj@gmail.com) verified and updated!');
        } else {
            // Kung wala pa, i-insert bilang bagong admin
            const [result] = await db.query(
                'INSERT INTO users (first_name, last_name, email, password_hash, role, is_verified) VALUES (?, ?, ?, ?, ?, ?)',
                ['Admin', 'Dashboard', 'reviewhub.remj@gmail.com', hashedPassword, 'Admin', 1]
            );
            console.log('✅ Default admin account created successfully!');
            console.log('🎯 Admin ID:', result.insertId);
        }

        console.log('📧 Email: reviewhub.remj@gmail.com');
        console.log('🔑 Password: reviewhub1234');

    } catch (error) {
        // Table might not exist on first run, or connection issue
        if (error.code === 'ER_NO_SUCH_TABLE') {
            console.log('⚠️  Users table not found. Please run setup_database.sql first.');
        } else {
            console.error('⚠️  Error initializing admin account:', error.message);
        }
    }
};

module.exports = { initializeAdmin };
