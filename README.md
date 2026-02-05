# Google Maps MCP Server

A Model Context Protocol (MCP) server that displays interactive Google Maps in an embedded iframe.

## Features

- **MCP Server**: TypeScript-based server that serves a map viewer UI
- **Interactive Map**: Displays Google Maps at specified coordinates
- **MCP App**: React-based UI that renders inside MCP hosts

## Prerequisites

- Node.js 18+
- Google Maps Platform API key with Maps Embed API enabled

## Installation

```bash
npm install
```

## Configuration

1. Obtain a Google Maps Platform API key from [Google Cloud Console](https://console.cloud.google.com/)
2. Enable "Maps Embed API" for your project
3. Set the API key as an environment variable:

```bash
export GOOGLE_MAPS_API_KEY="YOUR_API_KEY"
```

## Usage

### Development

Start the server in development mode:

```bash
npm run dev
```

### Production

Build and run the server:

```bash
npm run build
npm start
```

## Testing

### Option 1: Claude Desktop (Recommended)

The map iframe will work properly in Claude Desktop, which fully implements the MCP Apps CSP specification.

1. Build the server:
```bash
npm run build
```

2. Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "google-maps": {
      "command": "node",
      "args": ["/absolute/path/to/MapsMCP/dist/main.js"],
      "env": {
        "GOOGLE_MAPS_API_KEY": "YOUR_API_KEY"
      }
    }
  }
}
```

3. Restart Claude Desktop (Cmd+Q, then reopen)

4. Ask Claude: "Show me a map of San Francisco"

### Option 2: Basic Host (Development Testing)

For quick testing during development, use the basic-host example:

1. Start your server (Terminal 1):
```bash
npm run dev
```

2. Clone and run basic-host (Terminal 2):
```bash
git clone --branch "v$(npm view @modelcontextprotocol/ext-apps version)" --depth 1 https://github.com/modelcontextprotocol/ext-apps.git /tmp/mcp-ext-apps
cd /tmp/mcp-ext-apps/examples/basic-host
npm install
SERVERS='["http://localhost:3001/mcp"]' npm run start
```

3. Open http://localhost:8080 and call the `show-map` tool

**Note:** Basic-host has limited CSP support, so the map iframe may be blocked. The server code is correct - test in Claude Desktop for full functionality.

## Tool

### `show-map`

Displays an interactive Google Map at the specified location.

**Parameters:**
- `lat` (number, optional): Latitude coordinate
- `lng` (number, optional): Longitude coordinate  
- `zoom` (number, optional): Zoom level (1-20, default: 12)

**Example:**
```json
{
  "lat": 37.7749,
  "lng": -122.4194,
  "zoom": 14
}
```

## Architecture

- **Server** (`server.ts`): Registers the `show-map` tool and serves the UI resource
- **UI** (`src/mcp-app.tsx`): React app that displays the map iframe
- **Build**: Vite bundles the React app into a single HTML file with all assets inlined

## License

MIT
