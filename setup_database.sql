-- =====================================================
-- ReviewHub Database Setup Script
-- =====================================================
-- This script will create the complete database structure
-- for the ReviewHub AI Study Platform
-- 
-- INSTRUCTIONS FOR YOUR CLASSMATE:
-- 1. Open MySQL Workbench or MySQL Command Line
-- 2. Run this entire script
-- 3. Update the .env file with your database credentials
-- 4. Run: npm install
-- 5. Run: npm start
-- =====================================================

-- Drop database if exists (WARNING: This will delete all data!)
DROP DATABASE IF EXISTS reviewhub_system;

-- Create the database
CREATE DATABASE reviewhub_system CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Use the database
USE reviewhub_system;

-- =====================================================
-- TABLE: users
-- Stores all registered users
-- =====================================================
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    grade_level VARCHAR(50),
    school VARCHAR(255),
    role ENUM('User', 'Admin') DEFAULT 'User',
    is_verified TINYINT(1) DEFAULT 0,
    verification_token VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_role (role)
) ENGINE=InnoDB;

-- =====================================================
-- TABLE: reviewers
-- Stores AI-generated study reviewers
-- =====================================================
CREATE TABLE reviewers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    subject VARCHAR(100) NOT NULL,
    grade_level VARCHAR(50),
    difficulty ENUM('Easy', 'Medium', 'Hard') DEFAULT 'Medium',
    content JSON NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_subject (subject),
    INDEX idx_difficulty (difficulty)
) ENGINE=InnoDB;

-- =====================================================
-- TABLE: notes
-- Stores user's personal study notes
-- =====================================================
CREATE TABLE notes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id)
) ENGINE=InnoDB;

-- =====================================================
-- TABLE: flashcards
-- Stores flashcards generated from reviewers
-- =====================================================
CREATE TABLE flashcards (
    id INT AUTO_INCREMENT PRIMARY KEY,
    reviewer_id INT NOT NULL,
    user_id INT NOT NULL,
    term VARCHAR(255) NOT NULL,
    definition TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (reviewer_id) REFERENCES reviewers(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_reviewer_id (reviewer_id),
    INDEX idx_user_id (user_id)
) ENGINE=InnoDB;

-- =====================================================
-- TABLE: exam_sessions
-- Stores completed exam attempts and results
-- =====================================================
CREATE TABLE exam_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    reviewer_id INT NOT NULL,
    score INT NOT NULL,
    total INT NOT NULL,
    percentage DECIMAL(5,2) NOT NULL,
    time_taken INT COMMENT 'Time in seconds',
    answers JSON NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewer_id) REFERENCES reviewers(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_reviewer_id (reviewer_id),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB;

-- =====================================================
-- TABLE: study_streaks
-- Tracks daily study activity for streak calculation
-- =====================================================
CREATE TABLE study_streaks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    date DATE NOT NULL,
    minutes_studied INT DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_date (user_id, date),
    INDEX idx_user_id (user_id),
    INDEX idx_date (date)
) ENGINE=InnoDB;

-- =====================================================
-- TABLE: password_reset_tokens
-- Stores tokens for password reset functionality
-- =====================================================
CREATE TABLE password_reset_tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_token (token),
    INDEX idx_user_id (user_id)
) ENGINE=InnoDB;

-- =====================================================
-- INSERT SAMPLE DATA (Optional - for testing)
-- =====================================================
-- Sample user (password: password123)
INSERT INTO users (first_name, last_name, email, password_hash, grade_level, school) VALUES
('Test', 'User', 'test@example.com', '$2a$10$rZ5qH8qF9xK3yL2mN4pO5.vW7xY9zA1bC2dE3fG4hI5jK6lM7nO8p', 'Grade 10', 'Sample High School');

-- =====================================================
-- VERIFICATION QUERIES
-- Run these to verify the setup was successful
-- =====================================================
-- SELECT 'Database created successfully!' AS status;
-- SHOW TABLES;
-- SELECT COUNT(*) as user_count FROM users;

-- =====================================================
-- SETUP COMPLETE!
-- =====================================================
-- Next steps:
-- 1. Update your .env file with database credentials
-- 2. Run: npm install
-- 3. Run: npm start
-- 4. Visit: http://localhost:3000
-- =====================================================

CREATE TABLE subjects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    color VARCHAR(7) DEFAULT '#2D5F3F',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id)
) ENGINE=InnoDB;

DROP TABLE IF EXISTS activities;

CREATE TABLE activities (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    reviewer_id INT,
    action_type VARCHAR(50) NOT NULL,
    title VARCHAR(255),
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB;

ALTER TABLE flashcards 
ADD COLUMN card_type VARCHAR(20) DEFAULT 'term',
ADD COLUMN question_data JSON,
ADD COLUMN is_starred TINYINT(1) DEFAULT 0,
ADD COLUMN status VARCHAR(20) DEFAULT 'new',
ADD COLUMN last_reviewed TIMESTAMP NULL;

ALTER TABLE exam_sessions 
ADD COLUMN total_points INT DEFAULT 0,
ADD COLUMN earned_points DECIMAL(8,2) DEFAULT 0;

ALTER TABLE notes ADD COLUMN tags VARCHAR(255) DEFAULT '';