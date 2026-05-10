/**
 * Admin Password Reset Utility
 * Run this to update the admin account password in the database
 * Usage: node backend/scripts/resetAdminPassword.js <new_password>
 */

const bcrypt = require('bcryptjs');
const db = require('../config/database');

async function resetAdminPassword(newPassword) {
    try {
        if (!newPassword || newPassword.length < 6) {
            console.error('❌ Password must be at least 6 characters long');
            process.exit(1);
        }

        console.log('Resetting admin password...');

        // Check if admin exists
        const [adminUsers] = await db.query(
            'SELECT id FROM users WHERE email = ? AND role = ?',
            ['reviewhub.remj@gmail.com', 'Admin']
        );

        if (adminUsers.length === 0) {
            console.error('❌ Admin account not found');
            process.exit(1);
        }

        // Hash the new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Update password
        const [result] = await db.query(
            'UPDATE users SET password_hash = ? WHERE email = ? AND role = ?',
            [hashedPassword, 'reviewhub.remj@gmail.com', 'Admin']
        );

        if (result.affectedRows > 0) {
            console.log('✅ Admin password updated successfully!');
            console.log('📧 Email: reviewhub.remj@gmail.com');
            console.log('🔑 New Password:', newPassword);
        } else {
            console.error('❌ Failed to update password');
            process.exit(1);
        }

        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

// Get password from command line arguments
const newPassword = process.argv[2] || 'reviewhub1234';

console.log('🔐 ReviewHub Admin Password Reset Utility');
console.log('==========================================');
resetAdminPassword(newPassword);
