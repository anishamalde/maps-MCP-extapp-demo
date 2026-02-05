/**
 * Unit tests for build system configuration
 * Validates that the build process produces correct output
 */

import { describe, it, expect } from 'vitest';
import fs from 'node:fs/promises';
import path from 'node:path';

describe('Build System', () => {
  describe('Server Build Output', () => {
    it('should generate main.js in dist directory', async () => {
      const mainPath = path.join(process.cwd(), 'dist', 'main.js');
      const exists = await fs.access(mainPath).then(() => true).catch(() => false);
      expect(exists).toBe(true);
    });

    it('should generate server.js in dist directory', async () => {
      const serverPath = path.join(process.cwd(), 'dist', 'server.js');
      const exists = await fs.access(serverPath).then(() => true).catch(() => false);
      expect(exists).toBe(true);
    });

    it('should generate TypeScript declaration files', async () => {
      const mainDtsPath = path.join(process.cwd(), 'dist', 'main.d.ts');
      const serverDtsPath = path.join(process.cwd(), 'dist', 'server.d.ts');
      
      const mainExists = await fs.access(mainDtsPath).then(() => true).catch(() => false);
      const serverExists = await fs.access(serverDtsPath).then(() => true).catch(() => false);
      
      expect(mainExists).toBe(true);
      expect(serverExists).toBe(true);
    });
  });

  describe('UI Build Output', () => {
    it('should generate mcp-app.html in dist directory', async () => {
      const htmlPath = path.join(process.cwd(), 'dist', 'mcp-app.html');
      const exists = await fs.access(htmlPath).then(() => true).catch(() => false);
      expect(exists).toBe(true);
    });

    it('should bundle mcp-app.html as a single file with embedded JS and CSS', async () => {
      const htmlPath = path.join(process.cwd(), 'dist', 'mcp-app.html');
      const html = await fs.readFile(htmlPath, 'utf-8');
      
      // Should contain embedded JavaScript
      expect(html).toContain('<script');
      
      // Should contain embedded CSS
      expect(html).toContain('<style');
      
      // Should NOT reference external JS files (all should be inlined)
      expect(html).not.toMatch(/<script[^>]*src=["'][^"']*\.js["']/);
      
      // Should NOT reference external CSS files (all should be inlined)
      expect(html).not.toMatch(/<link[^>]*href=["'][^"']*\.css["']/);
    });

    it('should include React app code in bundled HTML', async () => {
      const htmlPath = path.join(process.cwd(), 'dist', 'mcp-app.html');
      const html = await fs.readFile(htmlPath, 'utf-8');
      
      // Should contain React-related code
      expect(html).toMatch(/react/i);
    });
  });

  describe('Server Configuration', () => {
    it('should configure server to read dist/mcp-app.html', async () => {
      const serverPath = path.join(process.cwd(), 'dist', 'server.js');
      const serverCode = await fs.readFile(serverPath, 'utf-8');
      
      // Should reference mcp-app.html
      expect(serverCode).toContain('mcp-app.html');
      
      // Should use DIST_DIR to locate the file
      expect(serverCode).toContain('DIST_DIR');
    });
  });
});
