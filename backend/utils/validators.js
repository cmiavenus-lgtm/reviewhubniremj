const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

const validatePassword = (password) => {
    return password && password.length >= 6;
};

const validateRequired = (fields, data) => {
    const missing = [];
    for (const field of fields) {
        if (!data[field]) {
            missing.push(field);
        }
    }
    return missing.length === 0 ? null : missing;
};

const sanitizeInput = (input) => {
    if (typeof input !== 'string') return input;
    return input.trim();
};

module.exports = {
    validateEmail,
    validatePassword,
    validateRequired,
    sanitizeInput
};
