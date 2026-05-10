#!/usr/bin/env node
/**
 * Admin Authentication Test Script
 * Tests the complete admin login flow
 * Usage: node backend/scripts/testAdminAuth.js
 */

const http = require('http');
const db = require('../config/database');
const bcrypt = require('bcryptjs');

const API_URL = 'http://localhost:3000/api';
const ADMIN_EMAIL = 'reviewhub.remj@gmail.com';
const ADMIN_PASSWORD = 'reviewhub1234';

console.log('🧪 ReviewHub Admin Authentication Test\n');
console.log('═══════════════════════════════════════\n');

// Color codes for output
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m'
};

function log(type, message) {
    const icons = {
        info: 'ℹ️ ',
        success: '✅',
        error: '❌',
        test: '🧪',
        database: '🗄️ '
    };
    
    const icon = icons[type] || '';
    console.log(`${icon} ${message}`);
}

function logSection(title) {
    console.log(`\n${colors.blue}${colors.bright}${title}${colors.reset}`);
    console.log(`${colors.blue}${'─'.repeat(title.length)}${colors.reset}\n`);
}

// Test 1: Check if admin exists in database
async function testAdminExists() {
    logSection('Test 1: Database Check');
    try {
        const [users] = await db.query(
            'SELECT id, email, first_name, last_name, role FROM users WHERE email = ? AND role = ?',
            [ADMIN_EMAIL, 'Admin']
        );

        if (users.length === 0) {
            log('error', `Admin account not found: ${ADMIN_EMAIL}`);
            return false;
        }

        const admin = users[0];
        log('success', `Admin account found`);
        log('info', `ID: ${admin.id}`);
        log('info', `Email: ${admin.email}`);
        log('info', `Name: ${admin.first_name} ${admin.last_name}`);
        log('info', `Role: ${admin.role}`);
        return true;
    } catch (error) {
        log('error', `Database error: ${error.message}`);
        return false;
    }
}

// Test 2: Test API login endpoint
async function testApiLogin() {
    logSection('Test 2: API Login Test');
    
    return new Promise((resolve) => {
        const postData = JSON.stringify({
            email: ADMIN_EMAIL,
            password: ADMIN_PASSWORD
        });

        const options = {
            hostname: 'localhost',
            port: 3000,
            path: '/api/auth/login',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData)
            }
        };

        log('info', `POST /api/auth/login`);
        log('info', `Email: ${ADMIN_EMAIL}`);
        log('info', `Password: ${ADMIN_PASSWORD}`);

        const req = http.request(options, (res) => {
            let data = '';

            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                try {
                    const response = JSON.parse(data);

                    if (res.statusCode === 200) {
                        log('success', `Login successful (Status: ${res.statusCode})`);
                        
                        if (response.token) {
                            log('success', `JWT Token received`);
                            log('info', `Token (first 20 chars): ${response.token.substring(0, 20)}...`);
                        }

                        if (response.user) {
                            log('success', `User data received`);
                            log('info', `User ID: ${response.user.id}`);
                            log('info', `Email: ${response.user.email}`);
                            log('info', `Name: ${response.user.first_name} ${response.user.last_name}`);
                            log('info', `Role: ${response.user.role}`);

                            if (response.user.role === 'Admin') {
                                log('success', `✓ Admin role verified`);
                                resolve(true);
                            } else {
                                log('error', `✗ User role is not Admin: ${response.user.role}`);
                                resolve(false);
                            }
                        } else {
                            log('error', `No user data in response`);
                            resolve(false);
                        }
                    } else {
                        log('error', `Login failed (Status: ${res.statusCode})`);
                        log('error', `Response: ${response.error || data}`);
                        resolve(false);
                    }
                } catch (error) {
                    log('error', `Failed to parse response: ${error.message}`);
                    resolve(false);
                }
            });
        });

        req.on('error', (error) => {
            log('error', `Connection error: ${error.message}`);
            log('info', `Make sure the server is running on http://localhost:3000`);
            resolve(false);
        });

        req.write(postData);
        req.end();
    });
}

// Test 3: Test with wrong password
async function testWrongPassword() {
    logSection('Test 3: Wrong Password Test (Should Fail)');
    
    return new Promise((resolve) => {
        const postData = JSON.stringify({
            email: ADMIN_EMAIL,
            password: 'wrongpassword'
        });

        const options = {
            hostname: 'localhost',
            port: 3000,
            path: '/api/auth/login',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData)
            }
        };

        const req = http.request(options, (res) => {
            let data = '';

            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                try {
                    const response = JSON.parse(data);
                    
                    if (res.statusCode === 401) {
                        log('success', `Correctly rejected (Status: ${res.statusCode})`);
                        log('info', `Error message: ${response.error}`);
                        resolve(true);
                    } else {
                        log('error', `Should have rejected the wrong password`);
                        resolve(false);
                    }
                } catch (error) {
                    log('error', `Failed to parse response: ${error.message}`);
                    resolve(false);
                }
            });
        });

        req.on('error', (error) => {
            log('error', `Connection error: ${error.message}`);
            resolve(false);
        });

        req.write(postData);
        req.end();
    });
}

// Test 4: Test with non-existent email
async function testNonExistentEmail() {
    logSection('Test 4: Non-existent Email Test (Should Fail)');
    
    return new Promise((resolve) => {
        const postData = JSON.stringify({
            email: 'nonexistent@test.com',
            password: ADMIN_PASSWORD
        });

        const options = {
            hostname: 'localhost',
            port: 3000,
            path: '/api/auth/login',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData)
            }
        };

        const req = http.request(options, (res) => {
            let data = '';

            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                try {
                    const response = JSON.parse(data);
                    
                    if (res.statusCode === 401) {
                        log('success', `Correctly rejected (Status: ${res.statusCode})`);
                        log('info', `Error message: ${response.error}`);
                        resolve(true);
                    } else {
                        log('error', `Should have rejected non-existent email`);
                        resolve(false);
                    }
                } catch (error) {
                    log('error', `Failed to parse response: ${error.message}`);
                    resolve(false);
                }
            });
        });

        req.on('error', (error) => {
            log('error', `Connection error: ${error.message}`);
            resolve(false);
        });

        req.write(postData);
        req.end();
    });
}

// Run all tests
async function runAllTests() {
    try {
        const test1 = await testAdminExists();
        
        if (!test1) {
            log('error', 'Admin account not found. Stopping tests.');
            process.exit(1);
        }

        const test2 = await testApiLogin();
        const test3 = await testWrongPassword();
        const test4 = await testNonExistentEmail();

        // Summary
        logSection('Test Summary');
        log('success', `Database Check: ${test1 ? 'PASS' : 'FAIL'}`);
        log('success', `API Login Test: ${test2 ? 'PASS' : 'FAIL'}`);
        log('success', `Wrong Password Test: ${test3 ? 'PASS' : 'FAIL'}`);
        log('success', `Non-existent Email Test: ${test4 ? 'PASS' : 'FAIL'}`);

        const allPass = test1 && test2 && test3 && test4;
        console.log('\n' + '═'.repeat(35));
        
        if (allPass) {
            console.log(`${colors.green}${colors.bright}✅ ALL TESTS PASSED!${colors.reset}`);
            console.log('\nAdmin system is working correctly. You can now:');
            console.log('1. Visit http://localhost:3000/admin.html');
            console.log(`2. Login with email: ${ADMIN_EMAIL}`);
            console.log(`3. Password: ${ADMIN_PASSWORD}`);
        } else {
            console.log(`${colors.red}${colors.bright}❌ SOME TESTS FAILED${colors.reset}`);
            console.log('\nPlease check the errors above and try again.');
        }
        
        console.log('\n' + '═'.repeat(35) + '\n');
        
        process.exit(allPass ? 0 : 1);
    } catch (error) {
        log('error', `Unexpected error: ${error.message}`);
        process.exit(1);
    }
}

// Wait a moment for server to be ready, then start tests
setTimeout(() => {
    runAllTests();
}, 1000);
