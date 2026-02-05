/**
 * MCP Server for Google Maps Lists
 * Handles tool and resource registration for Maps Lists functionality
 */

import { RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ReadResourceResult } from "@modelcontextprotocol/sdk/types.js";
import fs from "node:fs/promises";
import path from "node:path";

// Works both from source (server.ts) and compiled (dist/server.js)
const DIST_DIR = import.meta.filename.endsWith(".ts")
  ? path.join(import.meta.dirname, "dist")
  : import.meta.dirname;

/**
 * Creates a new MCP server instance with tools and resources registered.
 * This factory function is called per request in stateless mode.
 */
export function createServer(): McpServer {
  const server = new McpServer({
    name: "Google Maps MCP Server",
    version: "1.0.0",
  });

  // Get API key from environment variable
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  // Register show-map tool using registerTool with UI metadata
  server.registerTool(
    "show-map",
    {
      title: "Show Map",
      description: "Display an interactive Google Map centered on your current location or a specified location.",
      inputSchema: {},
      _meta: {
        ui: {
          resourceUri: "ui://map-viewer",
        },
      },
    },
    async (args: unknown) => {
      try {
        // Pass through the API key and coordinates to the UI
        const params = args as { lat?: number; lng?: number; zoom?: number };
        
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({
                apiKey: apiKey || "",
                lat: params.lat,
                lng: params.lng,
                zoom: params.zoom || 12,
              }),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({
                error: {
                  code: "INTERNAL_ERROR",
                  message: error instanceof Error ? error.message : "An unexpected error occurred",
                },
              }),
            },
          ],
          isError: true,
        };
      }
    }
  );

  // Register UI resource for Map viewer
  // This serves the bundled React app HTML that renders the interactive map
  const resourceUri = "ui://map-viewer";
  
  server.registerResource(
    "Map Viewer",
    resourceUri,
    {
      mimeType: RESOURCE_MIME_TYPE,
      description: "Interactive UI for displaying Google Maps",
      _meta: {
        csp: {
          frameDomains: ["www.google.com"],
        },
      },
    },
    async (): Promise<ReadResourceResult> => {
      try {
        const html = await fs.readFile(path.join(DIST_DIR, "mcp-app.html"), "utf-8");
        return {
          contents: [{ 
            uri: resourceUri, 
            mimeType: RESOURCE_MIME_TYPE, 
            text: html,
            _meta: {
              ui: {
                csp: {
                  frameDomains: ["https://www.google.com"],
                },
              },
            },
          }],
        };
      } catch (error) {
        // Handle file read errors gracefully
        const errorMessage = error instanceof Error ? error.message : "Failed to read UI resource";
        console.error("Error reading UI resource:", errorMessage);
        
        // Return a minimal error page
        const errorHtml = `<!DOCTYPE html>
<html>
<head><title>Error</title></head>
<body>
  <h1>Error Loading UI</h1>
  <p>Failed to load the Map viewer interface.</p>
  <p>Error: ${errorMessage}</p>
</body>
</html>`;
        
        return {
          contents: [{ uri: resourceUri, mimeType: RESOURCE_MIME_TYPE, text: errorHtml }],
        };
      }
    }
  );

  return server;
}

export { DIST_DIR };
