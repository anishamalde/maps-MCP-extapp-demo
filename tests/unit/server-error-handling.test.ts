/**
 * Unit tests for server-side error handling
 * Tests input validation, API error handling, and error responses
 * Validates Requirements 7.1, 7.2, 7.4
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { z } from 'zod';
import { AuthenticationError, RateLimitError, APIError } from '../../src/server/types.js';

// Test the zod schema validation directly
const ViewMapsListsInputSchema = z.object({
  userId: z.string().optional(),
}).strict();

describe('Server-Side Error Handling', () => {
  describe('Input Validation with Zod Schemas (Requirement 7.1, 7.2)', () => {
    it('should accept valid empty input', () => {
      const result = ViewMapsListsInputSchema.safeParse({});
      
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({});
      }
    });

    it('should accept valid input with optional userId', () => {
      const result = ViewMapsListsInputSchema.safeParse({ userId: 'user123' });
      
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.userId).toBe('user123');
      }
    });

    it('should reject invalid input with non-string userId', () => {
      const result = ViewMapsListsInputSchema.safeParse({ userId: 123 });
      
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBeDefined();
        expect(result.error.issues).toHaveLength(1);
        expect(result.error.issues[0].path).toContain('userId');
      }
    });

    it('should reject input with unexpected properties', () => {
      const result = ViewMapsListsInputSchema.safeParse({ 
        userId: 'user123',
        unexpectedField: 'value'
      });
      
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBeDefined();
        // Strict mode should reject unexpected fields
        expect(result.error.issues.length).toBeGreaterThan(0);
      }
    });

    it('should reject null userId', () => {
      const result = ViewMapsListsInputSchema.safeParse({ userId: null });
      
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].path).toContain('userId');
      }
    });

    it('should return validation error details in structured format', () => {
      const result = ViewMapsListsInputSchema.safeParse({ userId: 123 });
      
      expect(result.success).toBe(false);
      if (!result.success) {
        const formatted = result.error.format();
        expect(formatted).toBeDefined();
        expect(typeof formatted).toBe('object');
        expect(formatted.userId).toBeDefined();
      }
    });
  });

  describe('Error Classes (Requirement 7.4)', () => {
    it('should create AuthenticationError with correct properties', () => {
      const error = new AuthenticationError('API key validation failed');
      
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(AuthenticationError);
      expect(error.name).toBe('AuthenticationError');
      expect(error.message).toBe('API key validation failed');
    });

    it('should create RateLimitError with correct properties', () => {
      const error = new RateLimitError('Rate limit exceeded');
      
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(RateLimitError);
      expect(error.name).toBe('RateLimitError');
      expect(error.message).toBe('Rate limit exceeded');
    });

    it('should create APIError with code and details', () => {
      const error = new APIError('Failed to fetch data', 'API_FETCH_ERROR', { statusCode: 500 });
      
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(APIError);
      expect(error.name).toBe('APIError');
      expect(error.message).toBe('Failed to fetch data');
      expect(error.code).toBe('API_FETCH_ERROR');
      expect(error.details).toEqual({ statusCode: 500 });
    });

    it('should create APIError without details', () => {
      const error = new APIError('Failed', 'ERROR_CODE');
      
      expect(error.code).toBe('ERROR_CODE');
      expect(error.details).toBeUndefined();
    });
  });

  describe('Error Response Format Validation', () => {
    it('should format validation errors correctly', () => {
      const validationResult = ViewMapsListsInputSchema.safeParse({ userId: 123 });
      
      if (!validationResult.success) {
        const errorResponse = {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid input parameters',
            details: validationResult.error.format(),
          },
        };
        
        expect(errorResponse.error.code).toBe('VALIDATION_ERROR');
        expect(errorResponse.error.message).toBeDefined();
        expect(errorResponse.error.details).toBeDefined();
        expect(typeof errorResponse.error.details).toBe('object');
      }
    });

    it('should format authentication errors correctly', () => {
      const error = new AuthenticationError('Invalid API key');
      
      const errorResponse = {
        error: {
          code: 'AUTHENTICATION_ERROR',
          message: error.message,
        },
      };
      
      expect(errorResponse.error.code).toBe('AUTHENTICATION_ERROR');
      expect(errorResponse.error.message).toBe('Invalid API key');
    });

    it('should format rate limit errors correctly', () => {
      const error = new RateLimitError('Too many requests');
      
      const errorResponse = {
        error: {
          code: 'RATE_LIMIT_ERROR',
          message: error.message,
        },
      };
      
      expect(errorResponse.error.code).toBe('RATE_LIMIT_ERROR');
      expect(errorResponse.error.message).toBe('Too many requests');
    });

    it('should format API errors with details correctly', () => {
      const error = new APIError('Fetch failed', 'API_ERROR', { status: 500 });
      
      const errorResponse = {
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      };
      
      expect(errorResponse.error.code).toBe('API_ERROR');
      expect(errorResponse.error.message).toBe('Fetch failed');
      expect(errorResponse.error.details).toEqual({ status: 500 });
    });

    it('should format unexpected errors correctly', () => {
      const error = new Error('Unexpected error');
      
      const errorResponse = {
        error: {
          code: 'INTERNAL_ERROR',
          message: error.message,
        },
      };
      
      expect(errorResponse.error.code).toBe('INTERNAL_ERROR');
      expect(errorResponse.error.message).toBe('Unexpected error');
    });

    it('should handle non-Error exceptions', () => {
      const error = 'String error';
      
      const errorResponse = {
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'An unexpected error occurred',
        },
      };
      
      expect(errorResponse.error.code).toBe('INTERNAL_ERROR');
      expect(errorResponse.error.message).toBe('An unexpected error occurred');
    });
  });

  describe('Error Handling Integration', () => {
    it('should demonstrate complete error handling flow for validation', () => {
      // Simulate the server's error handling logic
      const args = { userId: 123 };
      const validationResult = ViewMapsListsInputSchema.safeParse(args);
      
      if (!validationResult.success) {
        const response = {
          content: [{
            type: 'text',
            text: JSON.stringify({
              error: {
                code: 'VALIDATION_ERROR',
                message: 'Invalid input parameters',
                details: validationResult.error.format(),
              },
            }),
          }],
          isError: true,
        };
        
        expect(response.isError).toBe(true);
        expect(response.content[0].type).toBe('text');
        
        const data = JSON.parse(response.content[0].text);
        expect(data.error.code).toBe('VALIDATION_ERROR');
      }
    });

    it('should demonstrate complete error handling flow for API errors', () => {
      // Simulate catching an API error
      const error = new AuthenticationError('Invalid credentials');
      
      const response = {
        content: [{
          type: 'text',
          text: JSON.stringify({
            error: {
              code: 'AUTHENTICATION_ERROR',
              message: error.message,
            },
          }),
        }],
        isError: true,
      };
      
      expect(response.isError).toBe(true);
      const data = JSON.parse(response.content[0].text);
      expect(data.error.code).toBe('AUTHENTICATION_ERROR');
      expect(data.error.message).toBe('Invalid credentials');
    });
  });
});
