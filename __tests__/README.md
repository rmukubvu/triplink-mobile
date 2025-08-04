# TripLink Mobile App Testing

This directory contains tests for the TripLink mobile application. The tests are organized by module and follow the same structure as the source code.

## Test Structure

- `__tests__/components/` - Tests for React components
- `__tests__/services/` - Tests for API and device services
- `__tests__/state/` - Tests for Redux state management
- `__tests__/utils/` - Tests for utility functions

## Running Tests

To run the tests, use the following commands:

```bash
# Run all tests
npm test

# Run tests with watch mode (for development)
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

## Testing Strategy

### Unit Tests

Unit tests focus on testing individual components, services, and utilities in isolation. They use mocks to replace dependencies and focus on specific functionality.

### Integration Tests

Integration tests verify that different parts of the application work together correctly. They test the interaction between components, services, and the Redux store.

### Mock Strategy

- External APIs are mocked using Jest mock functions
- Native device features (Location, SecureStore, etc.) are mocked
- AsyncStorage is mocked for testing storage operations
- Network connectivity is mocked using NetInfo

## Test Coverage

The test suite aims to cover:

1. Authentication logic
2. Location tracking algorithms
3. Offline synchronization
4. API service functionality
5. UI component rendering and interaction
6. Redux state management
7. Storage utilities

## Adding New Tests

When adding new tests:

1. Follow the existing directory structure
2. Mock external dependencies
3. Test both success and failure scenarios
4. Test edge cases and error handling
5. Use descriptive test names that explain the expected behavior

## Troubleshooting

If you encounter issues with the tests:

1. Make sure all dependencies are installed
2. Check that mocks are properly set up
3. Verify that the test environment is correctly configured
4. Check for any pending timers or promises that need to be resolved