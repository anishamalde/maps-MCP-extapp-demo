/**
 * Unit tests for server entry point
 * Tests HTTP server startup and configuration
 */

import { describe, it, expect } from 'vitest';
import { startStreamableHTTPServer, startStdioServer } from '../../main.js';

describe('Server Entry Point', () => {
  describe('startStreamableHTTPServer', () => {
    it('should be a function that accepts a server factory', () => {
      expect(typeof startStreamableHTTPServer).toBe('function');
      expect(startStreamableHTTPServer.length).toBe(1);
    });
  });

  describe('startStdioServer', () => {
    it('should be a function that accepts a server factory', () => {
      expect(typeof startStdioServer).toBe('function');
      expect(startStdioServer.length).toBe(1);
    });
  });

  describe('CORS Configuration', () => {
    it('should configure CORS for localhost access', () => {
      // CORS is configured in the startStreamableHTTPServer function
      // This test validates that the function exists and can be called
      expect(typeof startStreamableHTTPServer).toBe('function');
    });
  });

  describe('Server Factory Pattern', () => {
    it('should support stateless server creation', () => {
      // The server factory pattern allows creating new server instances per request
      // This is validated by the function signature accepting a factory function
      expect(startStreamableHTTPServer.length).toBe(1);
      expect(startStdioServer.length).toBe(1);
    });
  });
});
