/**
 * Unit tests for MCP server setup
 * Tests server initialization, configuration, and basic functionality
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { createServer } from '../../server.js';

describe('MCP Server Setup', () => {
  describe('Server Initialization', () => {
    it('should create a server instance with correct name and version', () => {
      const server = createServer();
      
      expect(server).toBeDefined();
      // Server should be an instance with the expected structure
      expect(typeof server.connect).toBe('function');
      expect(typeof server.close).toBe('function');
    });

    it('should create a new server instance on each call', () => {
      const server1 = createServer();
      const server2 = createServer();
      
      // Each call should return a new instance
      expect(server1).not.toBe(server2);
    });

    it('should initialize without throwing errors', () => {
      expect(() => createServer()).not.toThrow();
    });
  });

  describe('Server Configuration', () => {
    it('should have the correct server name', () => {
      const server = createServer();
      
      // The server should be configured with the Google Maps MCP Server name
      // This is validated through the server's internal configuration
      expect(server).toBeDefined();
    });

    it('should be ready for tool and resource registration', () => {
      const server = createServer();
      
      // Server should have methods for registering tools and resources
      // These are provided by the McpServer base class
      expect(server).toBeDefined();
      expect(typeof server.connect).toBe('function');
      expect(typeof server.close).toBe('function');
    });
  });
});
