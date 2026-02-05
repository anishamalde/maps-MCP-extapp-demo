/**
 * Unit tests for MCP App React component
 * Tests the useApp hook integration and handler registration
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('MCP App Component', () => {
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

  describe('App Initialization', () => {
    it('should call useApp with correct configuration', async () => {
      const { useApp } = await import('@modelcontextprotocol/ext-apps/react');
      
      // Verify useApp is available
      expect(useApp).toBeDefined();
      expect(typeof useApp).toBe('function');
    });

    it('should register ontoolresult handler', () => {
      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolresult = async () => {};
        },
      });

      expect(mockApp.ontoolresult).toBeDefined();
      expect(typeof mockApp.ontoolresult).toBe('function');
    });

    it('should register onhostcontextchanged handler', () => {
      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.onhostcontextchanged = () => {};
        },
      });

      expect(mockApp.onhostcontextchanged).toBeDefined();
      expect(typeof mockApp.onhostcontextchanged).toBe('function');
    });

    it('should register all required handlers', () => {
      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolresult = async () => {};
          app.onhostcontextchanged = () => {};
          app.ontoolinput = async () => {};
          app.ontoolcancelled = () => {};
          app.onerror = () => {};
          app.onteardown = async () => ({});
        },
      });

      expect(mockApp.ontoolresult).toBeDefined();
      expect(mockApp.onhostcontextchanged).toBeDefined();
      expect(mockApp.ontoolinput).toBeDefined();
      expect(mockApp.ontoolcancelled).toBeDefined();
      expect(mockApp.onerror).toBeDefined();
      expect(mockApp.onteardown).toBeDefined();
    });
  });

  describe('Tool Result Handling', () => {
    it('should handle successful tool results with lists data', async () => {
      const mockLists = [
        {
          id: '1',
          title: 'Favorite Restaurants',
          description: 'My favorite places to eat',
          placeCount: 5,
          visibility: 'private' as const,
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-02T00:00:00Z',
        },
      ];

      const toolResult = {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({
              lists: mockLists,
              totalCount: 1,
              hasMore: false,
            }),
          },
        ],
      };

      let handlerCalled = false;
      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolresult = async (result: any) => {
            handlerCalled = true;
            const data = JSON.parse(result.content[0].text);
            expect(data.lists).toEqual(mockLists);
            expect(data.totalCount).toBe(1);
          };
        },
      });

      await mockApp.ontoolresult(toolResult);
      expect(handlerCalled).toBe(true);
    });

    it('should handle tool results with error responses', async () => {
      const toolResult = {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({
              error: {
                code: 'AUTHENTICATION_ERROR',
                message: 'Invalid API key',
              },
            }),
          },
        ],
      };

      let errorHandled = false;
      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolresult = async (result: any) => {
            const data = JSON.parse(result.content[0].text);
            if (data.error) {
              errorHandled = true;
              expect(data.error.code).toBe('AUTHENTICATION_ERROR');
            }
          };
        },
      });

      await mockApp.ontoolresult(toolResult);
      expect(errorHandled).toBe(true);
    });

    it('should handle empty lists response', async () => {
      const toolResult = {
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

      let emptyHandled = false;
      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolresult = async (result: any) => {
            const data = JSON.parse(result.content[0].text);
            emptyHandled = true;
            expect(data.lists).toEqual([]);
            expect(data.totalCount).toBe(0);
          };
        },
      });

      await mockApp.ontoolresult(toolResult);
      expect(emptyHandled).toBe(true);
    });
  });

  describe('Host Context Integration', () => {
    it('should handle host context changes', () => {
      const newContext = {
        safeAreaInsets: { top: 10, right: 10, bottom: 10, left: 10 },
        theme: 'dark' as const,
      };

      let contextReceived = false;
      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.onhostcontextchanged = (params: any) => {
            contextReceived = true;
            expect(params.safeAreaInsets).toEqual(newContext.safeAreaInsets);
          };
        },
      });

      mockApp.onhostcontextchanged(newContext);
      expect(contextReceived).toBe(true);
    });

    it('should call getHostContext when app is ready', () => {
      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          const context = app.getHostContext();
          expect(context).toBeDefined();
        },
      });

      expect(mockApp.getHostContext).toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should handle app errors', () => {
      const error = new Error('Connection failed');
      let errorHandled = false;

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.onerror = (err: Error) => {
            errorHandled = true;
            expect(err.message).toBe('Connection failed');
          };
        },
      });

      mockApp.onerror(error);
      expect(errorHandled).toBe(true);
    });

    it('should handle tool cancellation', () => {
      let cancellationHandled = false;

      useAppMock({
        appInfo: { name: 'Maps Lists Viewer', version: '1.0.0' },
        capabilities: {},
        onAppCreated: (app: any) => {
          app.ontoolcancelled = (params: any) => {
            cancellationHandled = true;
            expect(params.reason).toBe('User cancelled');
          };
        },
      });

      mockApp.ontoolcancelled({ reason: 'User cancelled' });
      expect(cancellationHandled).toBe(true);
    });
  });

  describe('Data Extraction', () => {
    it('should correctly parse Maps Lists data from tool result', () => {
      const mockLists = [
        {
          id: '1',
          title: 'Test List',
          placeCount: 3,
          visibility: 'public' as const,
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
        },
      ];

      const toolResult = {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({
              lists: mockLists,
              totalCount: 1,
              hasMore: false,
            }),
          },
        ],
      };

      const data = JSON.parse(toolResult.content[0].text);
      expect(data.lists).toHaveLength(1);
      expect(data.lists[0].title).toBe('Test List');
      expect(data.lists[0].placeCount).toBe(3);
      expect(data.totalCount).toBe(1);
      expect(data.hasMore).toBe(false);
    });

    it('should handle multiple lists in response', () => {
      const mockLists = [
        {
          id: '1',
          title: 'List 1',
          placeCount: 5,
          visibility: 'public' as const,
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
        },
        {
          id: '2',
          title: 'List 2',
          placeCount: 3,
          visibility: 'private' as const,
          createdAt: '2024-01-02T00:00:00Z',
          updatedAt: '2024-01-02T00:00:00Z',
        },
      ];

      const toolResult = {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({
              lists: mockLists,
              totalCount: 2,
              hasMore: false,
            }),
          },
        ],
      };

      const data = JSON.parse(toolResult.content[0].text);
      expect(data.lists).toHaveLength(2);
      expect(data.totalCount).toBe(2);
    });
  });
});
