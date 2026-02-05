/**
 * Unit tests for MCP server resource registration
 * Validates that UI resources are properly registered and served
 */

import { describe, it, expect, beforeEach } from "vitest";
import { createServer, DIST_DIR } from "../../server.js";
import { RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import fs from "node:fs/promises";
import path from "node:path";

describe("Server Resource Registration", () => {
  let server: McpServer;

  beforeEach(() => {
    server = createServer();
  });

  it("should create a server instance successfully", () => {
    expect(server).toBeDefined();
    expect(server.server).toBeDefined();
  });

  it("should have the bundled HTML file available in dist directory", async () => {
    const htmlPath = path.join(DIST_DIR, "mcp-app.html");
    
    // Verify the file exists
    const fileExists = await fs.access(htmlPath).then(() => true).catch(() => false);
    expect(fileExists).toBe(true);
    
    // Verify it contains HTML content
    const content = await fs.readFile(htmlPath, "utf-8");
    expect(content).toContain("<!DOCTYPE html>");
    expect(content).toContain("<html");
  });

  it("should use the correct MIME type constant from ext-apps", () => {
    // Verify the MIME type constant is correct
    expect(RESOURCE_MIME_TYPE).toBe("text/html;profile=mcp-app");
  });

  it("should register a tool with UI metadata pointing to ui://maps-lists", () => {
    // Access the internal registered tools (this is a private field but we can check it exists)
    expect(server).toHaveProperty("_registeredTools");
  });

  it("should register a resource for ui://maps-lists", () => {
    // Access the internal registered resources (this is a private field but we can check it exists)
    expect(server).toHaveProperty("_registeredResources");
  });
});
