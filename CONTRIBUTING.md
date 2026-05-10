# Contributing to ReviewHub

Thank you for considering contributing to ReviewHub! We welcome contributions from the community.

## How to Contribute

### Reporting Bugs
1. Check if the bug has already been reported in [Issues](https://github.com/yourusername/reviewhub/issues)
2. If not, create a new issue with:
   - Clear title and description
   - Steps to reproduce
   - Expected vs actual behavior
   - Screenshots if applicable
   - Your environment (OS, browser, Node version)

### Suggesting Features
1. Check existing feature requests in Issues
2. Create a new issue with:
   - Clear feature description
   - Use case and benefits
   - Possible implementation approach

### Pull Requests
1. Fork the repository
2. Create a feature branch: `git checkout -b feature/YourFeature`
3. Make your changes following our code style
4. Test your changes thoroughly
5. Commit with clear messages: `git commit -m 'Add: Feature description'`
6. Push to your fork: `git push origin feature/YourFeature`
7. Open a Pull Request with:
   - Description of changes
   - Related issue number
   - Screenshots/videos if UI changes

## Code Style Guidelines

### JavaScript
- Use ES6+ features
- Use `const` and `let`, avoid `var`
- Use meaningful variable names
- Add comments for complex logic
- Follow existing code structure

### CSS
- Use CSS variables for colors
- Follow BEM naming convention where applicable
- Keep selectors specific but not overly nested
- Add comments for complex styles

### Commits
- Use present tense: "Add feature" not "Added feature"
- Use imperative mood: "Move cursor to..." not "Moves cursor to..."
- Prefix with type: `Add:`, `Fix:`, `Update:`, `Remove:`

## Development Setup

1. Clone your fork
2. Install dependencies: `npm install`
3. Setup database: Run `setup_database.sql`
4. Create `.env` file with your credentials
5. Start server: `npm start`
6. Make changes and test

## Testing
- Test all features before submitting PR
- Ensure no console errors
- Test on different browsers if possible
- Verify database operations work correctly

## Questions?
Feel free to ask questions in Issues or contact us at carlanderson22k@gmail.com

Thank you for contributing! 🎉
