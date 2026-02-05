/**
 * Unit tests for Vite configuration
 * Validates that the build system is properly configured
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';

describe('Vite Configuration', () => {
  it('should produce a single HTML file output', () => {
    const outputPath = resolve(process.cwd(), 'dist/mcp-app.html');
    expect(existsSync(outputPath)).toBe(true);
  });

  it('should inline all JavaScript and CSS in the HTML file', () => {
    const outputPath = resolve(process.cwd(), 'dist/mcp-app.html');
    const content = readFileSync(outputPath, 'utf-8');
    
    // Should contain inlined script
    expect(content).toContain('<script type="module"');
    
    // Should contain inlined styles (vite-plugin-singlefile uses <style rel="stylesheet">)
    expect(content).toContain('<style');
    
    // Should NOT contain external script references with src attribute
    expect(content).not.toMatch(/<script[^>]*src="[^"]+"/);
    
    // Should NOT contain external stylesheet link references (href to .css files)
    expect(content).not.toMatch(/<link[^>]*href="[^"]+\.css"/);
  });

  it('should include React in the bundled output', () => {
    const outputPath = resolve(process.cwd(), 'dist/mcp-app.html');
    const content = readFileSync(outputPath, 'utf-8');
    
    // Should contain React code
    expect(content).toContain('react');
  });

  it('should have proper HTML structure', () => {
    const outputPath = resolve(process.cwd(), 'dist/mcp-app.html');
    const content = readFileSync(outputPath, 'utf-8');
    
    expect(content).toContain('<!DOCTYPE html>');
    expect(content).toContain('<html');
    expect(content).toContain('<head>');
    expect(content).toContain('<body>');
    expect(content).toContain('</html>');
  });

  it('should include viewport meta tag for responsive design', () => {
    const outputPath = resolve(process.cwd(), 'dist/mcp-app.html');
    const content = readFileSync(outputPath, 'utf-8');
    
    expect(content).toContain('<meta name="viewport"');
  });

  it('should include color-scheme meta tag for theme support', () => {
    const outputPath = resolve(process.cwd(), 'dist/mcp-app.html');
    const content = readFileSync(outputPath, 'utf-8');
    
    expect(content).toContain('<meta name="color-scheme"');
  });
});
