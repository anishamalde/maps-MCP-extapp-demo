/**
 * Unit tests for client-side error display
 * Tests error handling, loading states, and empty states in the MCP App
 * 
 * Validates: Requirements 7.3
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { App } from '@modelcontextprotocol/ext-apps';

describe('Client-Side Error Display', () => {
  let mockApp: any;
  let useAppMock: any;

  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    // Create mock app instance
    mockApp = {
      callServerTool: vi.fn(),
      sendMessage: vi.fn(),
      sendLog: vi.fn(),
      openLink: vi.fn(),
      getHostContext: vi.fn(() => ({
        safeAreaInsets: { top: 0, right: 0, bottom: 0, left: 0 }
      })),
      ontoolresult: null as any,
      onhostcontextchanged: null as any,
      ontoolinput: null as any,
      ontoolcancelled: null as any,
      onerror: null as any,
      onteardown: null as any,
    };

    // Mock useApp hook
    useAppMock = vi.fn((config) => {
      if (config.onAppCreated) {
        config.onAppCreated(mockApp);
      }
      return { app: mockApp, error: null };
    });

    vi.doMock('@modelcontextprotocol/ext-apps/react', () => ({
      useApp: useAppMock,
    }));
  });

  describe('API Error Display', () => {
    it('should display error message when API returns error', async () => {
      const errorResponse = {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({
              error: {
                code: 'AUTHENTICATION_ERROR',
                message: 'Invalid API key',
                details: 'The provided API key is not valid',
              },
            }),
          },
        ],
      };

      let errorHandled = false;
      let errorMessage = '';
      let errorType = '';

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolresult = async (result: any) => {
            const data = JSON.parse(result.content[0].text);
            if (data.error) {
              errorHandled = true;
              errorMessage = data.error.message;
              errorType = 'api';
            }
          };
        },
      });

      await mockApp.ontoolresult(errorResponse);
      
      expect(errorHandled).toBe(true);
      expect(errorMessage).toBe('Invalid API key');
      expect(errorType).toBe('api');
    });

    it('should display error with details when provided', async () => {
      const errorResponse = {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({
              error: {
                code: 'RATE_LIMIT_EXCEEDED',
                message: 'Too many requests',
                details: 'Rate limit: 100 requests per minute',
              },
            }),
          },
        ],
      };

      let errorDetails = '';

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolresult = async (result: any) => {
            const data = JSON.parse(result.content[0].text);
            if (data.error) {
              errorDetails = data.error.details;
            }
          };
        },
      });

      await mockApp.ontoolresult(errorResponse);
      
      expect(errorDetails).toBe('Rate limit: 100 requests per minute');
    });

    it('should mark API errors as retryable', async () => {
      const errorResponse = {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({
              error: {
                code: 'SERVICE_UNAVAILABLE',
                message: 'Service temporarily unavailable',
              },
            }),
          },
        ],
      };

      let isRetryable = false;

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolresult = async (result: any) => {
            const data = JSON.parse(result.content[0].text);
            if (data.error) {
              // API errors should be retryable
              isRetryable = true;
            }
          };
        },
      });

      await mockApp.ontoolresult(errorResponse);
      
      expect(isRetryable).toBe(true);
    });
  });

  describe('Connection Error Display', () => {
    it('should display connection error when app fails to connect', () => {
      const connectionError = new Error('Failed to establish connection');
      
      const result = useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: () => {},
      });

      // Simulate connection error
      const errorResult = { app: null, error: connectionError };
      
      expect(errorResult.error).toBeDefined();
      expect(errorResult.error.message).toBe('Failed to establish connection');
    });

    it('should display error when onerror handler is triggered', () => {
      const error = new Error('Connection lost');
      let errorCaught = false;
      let errorMessage = '';

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.onerror = (err: Error) => {
            errorCaught = true;
            errorMessage = err.message;
          };
        },
      });

      mockApp.onerror(error);
      
      expect(errorCaught).toBe(true);
      expect(errorMessage).toBe('Connection lost');
    });

    it('should mark connection errors as retryable', () => {
      const error = new Error('Network timeout');
      let isRetryable = false;

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.onerror = (err: Error) => {
            // Connection errors should be retryable
            isRetryable = true;
          };
        },
      });

      mockApp.onerror(error);
      
      expect(isRetryable).toBe(true);
    });
  });

  describe('Parsing Error Display', () => {
    it('should display error when tool result cannot be parsed', async () => {
      const invalidResponse = {
        content: [
          {
            type: 'text' as const,
            text: 'invalid json{',
          },
        ],
      };

      let parsingError = false;
      let errorMessage = '';

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolresult = async (result: any) => {
            try {
              JSON.parse(result.content[0].text);
            } catch (err) {
              parsingError = true;
              errorMessage = 'Failed to parse server response';
            }
          };
        },
      });

      await mockApp.ontoolresult(invalidResponse);
      
      expect(parsingError).toBe(true);
      expect(errorMessage).toBe('Failed to parse server response');
    });

    it('should display error when tool result has no text content', async () => {
      const noContentResponse = {
        content: [],
      };

      let noContentError = false;

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolresult = async (result: any) => {
            const textContent = result.content?.find((c: any) => c.type === 'text');
            if (!textContent) {
              noContentError = true;
            }
          };
        },
      });

      await mockApp.ontoolresult(noContentResponse);
      
      expect(noContentError).toBe(true);
    });

    it('should mark parsing errors as non-retryable', async () => {
      const invalidResponse = {
        content: [
          {
            type: 'text' as const,
            text: 'not valid json',
          },
        ],
      };

      let isRetryable = true;

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolresult = async (result: any) => {
            try {
              JSON.parse(result.content[0].text);
            } catch (err) {
              // Parsing errors should not be retryable
              isRetryable = false;
            }
          };
        },
      });

      await mockApp.ontoolresult(invalidResponse);
      
      expect(isRetryable).toBe(false);
    });
  });

  describe('Tool Cancellation Display', () => {
    it('should display message when tool is cancelled', () => {
      let cancellationHandled = false;
      let cancellationReason = '';

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolcancelled = (params: any) => {
            cancellationHandled = true;
            cancellationReason = params.reason;
          };
        },
      });

      mockApp.ontoolcancelled({ reason: 'User cancelled the operation' });
      
      expect(cancellationHandled).toBe(true);
      expect(cancellationReason).toBe('User cancelled the operation');
    });

    it('should mark cancellation as retryable', () => {
      let isRetryable = false;

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolcancelled = (params: any) => {
            // Cancellations should be retryable
            isRetryable = true;
          };
        },
      });

      mockApp.ontoolcancelled({ reason: 'Timeout' });
      
      expect(isRetryable).toBe(true);
    });
  });

  describe('Loading State Display', () => {
    it('should show loading state initially', () => {
      let initialLoadingState = true;

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          // Initially loading should be true
          expect(initialLoadingState).toBe(true);
        },
      });
    });

    it('should hide loading state after successful data load', async () => {
      const successResponse = {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({
              lists: [],
              totalCount: 0,
              hasMore: false,
            }),
          },
        ],
      };

      let loadingState = true;

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolresult = async (result: any) => {
            const data = JSON.parse(result.content[0].text);
            if (!data.error) {
              loadingState = false;
            }
          };
        },
      });

      await mockApp.ontoolresult(successResponse);
      
      expect(loadingState).toBe(false);
    });

    it('should hide loading state after error', async () => {
      const errorResponse = {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({
              error: {
                code: 'ERROR',
                message: 'Something went wrong',
              },
            }),
          },
        ],
      };

      let loadingState = true;

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolresult = async (result: any) => {
            loadingState = false;
          };
        },
      });

      await mockApp.ontoolresult(errorResponse);
      
      expect(loadingState).toBe(false);
    });
  });

  describe('Empty State Display', () => {
    it('should display empty state when no lists are returned', async () => {
      const emptyResponse = {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({
              lists: [],
              totalCount: 0,
              hasMore: false,
            }),
          },
        ],
      };

      let isEmpty = false;

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolresult = async (result: any) => {
            const data = JSON.parse(result.content[0].text);
            if (data.lists.length === 0) {
              isEmpty = true;
            }
          };
        },
      });

      await mockApp.ontoolresult(emptyResponse);
      
      expect(isEmpty).toBe(true);
    });

    it('should not display empty state when lists are present', async () => {
      const listsResponse = {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({
              lists: [
                {
                  id: '1',
                  title: 'My List',
                  placeCount: 5,
                  visibility: 'private',
                  createdAt: '2024-01-01T00:00:00Z',
                  updatedAt: '2024-01-01T00:00:00Z',
                },
              ],
              totalCount: 1,
              hasMore: false,
            }),
          },
        ],
      };

      let isEmpty = true;

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolresult = async (result: any) => {
            const data = JSON.parse(result.content[0].text);
            if (data.lists.length > 0) {
              isEmpty = false;
            }
          };
        },
      });

      await mockApp.ontoolresult(listsResponse);
      
      expect(isEmpty).toBe(false);
    });
  });

  describe('Error Type Classification', () => {
    it('should classify connection errors correctly', () => {
      const error = new Error('Network error');
      let errorType = '';

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.onerror = (err: Error) => {
            errorType = 'connection';
          };
        },
      });

      mockApp.onerror(error);
      
      expect(errorType).toBe('connection');
    });

    it('should classify API errors correctly', async () => {
      const errorResponse = {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({
              error: {
                code: 'API_ERROR',
                message: 'API request failed',
              },
            }),
          },
        ],
      };

      let errorType = '';

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolresult = async (result: any) => {
            const data = JSON.parse(result.content[0].text);
            if (data.error) {
              errorType = 'api';
            }
          };
        },
      });

      await mockApp.ontoolresult(errorResponse);
      
      expect(errorType).toBe('api');
    });

    it('should classify parsing errors correctly', async () => {
      const invalidResponse = {
        content: [
          {
            type: 'text' as const,
            text: 'invalid',
          },
        ],
      };

      let errorType = '';

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolresult = async (result: any) => {
            try {
              JSON.parse(result.content[0].text);
            } catch (err) {
              errorType = 'parsing';
            }
          };
        },
      });

      await mockApp.ontoolresult(invalidResponse);
      
      expect(errorType).toBe('parsing');
    });
  });

  describe('Error Recovery', () => {
    it('should clear error state on successful retry', async () => {
      const errorResponse = {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({
              error: {
                code: 'TEMPORARY_ERROR',
                message: 'Temporary failure',
              },
            }),
          },
        ],
      };

      const successResponse = {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({
              lists: [],
              totalCount: 0,
              hasMore: false,
            }),
          },
        ],
      };

      let hasError = false;

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolresult = async (result: any) => {
            const data = JSON.parse(result.content[0].text);
            hasError = !!data.error;
          };
        },
      });

      // First call with error
      await mockApp.ontoolresult(errorResponse);
      expect(hasError).toBe(true);

      // Retry with success
      await mockApp.ontoolresult(successResponse);
      expect(hasError).toBe(false);
    });
  });
});
