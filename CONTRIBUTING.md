# Contributing to LocalCast

Thank you for your interest in contributing to LocalCast! This document provides guidelines and instructions for contributing.

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone <your-fork-url>`
3. Create a feature branch: `git checkout -b feature/your-feature-name`
4. Make your changes
5. Test thoroughly
6. Commit with clear messages
7. Push to your fork
8. Open a Pull Request

## Development Setup

```bash
# Install dependencies
npm install

# Build shared types
npm run build -w @localcast/shared

# Run in development mode
npm run dev:server   # Terminal 1
npm run dev:presenter # Terminal 2
npm run dev:viewer   # Terminal 3 (optional)
```

## Code Standards

- **TypeScript**: All code must be TypeScript
- **Formatting**: Use Prettier (run `npm run format`)
- **Linting**: Pass ESLint checks
- **Types**: Strict type checking, no `any` unless absolutely necessary
- **Comments**: Add JSDoc comments for public APIs

## Testing

- Test on multiple platforms (Windows, macOS, Linux)
- Verify browser compatibility
- Test on both WiFi and wired connections
- Check with multiple concurrent viewers

## Pull Request Guidelines

- Clear, descriptive title
- Detailed description of changes
- Link related issues
- Include screenshots for UI changes
- Ensure all tests pass
- Update documentation if needed

## Reporting Issues

- Use GitHub Issues
- Provide clear reproduction steps
- Include system information
- Add error logs if applicable
- Screenshots/videos help!

## Code of Conduct

- Be respectful and inclusive
- Constructive feedback only
- Help others learn and grow
- Focus on the code, not the person

Thank you for contributing! 🎉
