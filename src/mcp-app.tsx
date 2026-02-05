/**
 * @file Google Maps MCP App - Interactive UI for displaying Google Maps
 */
import type { App, McpUiHostContext } from "@modelcontextprotocol/ext-apps";
import { useApp } from "@modelcontextprotocol/ext-apps/react";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { StrictMode, useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./global.css";
import styles from "./mcp-app.module.css";

/**
 * Response structure from the show-map tool
 */
interface MapResponse {
  apiKey: string;
  lat?: number;
  lng?: number;
  zoom?: number;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

/**
 * Error types for better error handling
 */
type ErrorType = 'connection' | 'api' | 'parsing' | 'unknown';

interface AppError {
  type: ErrorType;
  message: string;
  details?: string;
  retryable: boolean;
}

/**
 * Extract map data from tool result
 */
function extractMapData(callToolResult: CallToolResult): MapResponse {
  const textContent = callToolResult.content?.find((c) => c.type === "text");
  if (!textContent || textContent.type !== "text") {
    throw new Error("No text content in tool result");
  }
  return JSON.parse(textContent.text);
}

/**
 * Main App component using useApp hook
 * Manages connection to MCP host and handles tool results
 */
function GoogleMapApp() {
  const [mapData, setMapData] = useState<MapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppError | null>(null);
  const [hostContext, setHostContext] = useState<McpUiHostContext | undefined>();

  // useApp creates an App instance, registers handlers, and connects to the host
  const { app, error: appError } = useApp({
    appInfo: { name: "Google Map Viewer", version: "1.0.0" },
    capabilities: {},
    onAppCreated: (app) => {
      // Register all handlers BEFORE connect is called
      
      // Handle tool results - receives initial data when tool is called
      app.ontoolresult = async (result) => {
        console.info("Received tool call result:", result);
        try {
          const data = extractMapData(result);
          
          // Check for error in response
          if (data.error) {
            setError({
              type: 'api',
              message: data.error.message,
              details: data.error.details,
              retryable: true,
            });
            setLoading(false);
            return;
          }
          
          setMapData(data);
          setError(null);
        } catch (err) {
          console.error("Error parsing tool result:", err);
          setError({
            type: 'parsing',
            message: 'Failed to parse server response',
            details: err instanceof Error ? err.message : undefined,
            retryable: false,
          });
        } finally {
          setLoading(false);
        }
      };

      // Handle host context changes for theme/styling updates
      app.onhostcontextchanged = (params) => {
        console.info("Host context changed:", params);
        setHostContext((prev) => ({ ...prev, ...params }));
      };

      // Handle tool input (optional logging)
      app.ontoolinput = async (input) => {
        console.info("Received tool call input:", input);
      };

      // Handle tool cancellation
      app.ontoolcancelled = (params) => {
        console.info("Tool call cancelled:", params.reason);
        setLoading(false);
        setError({
          type: 'unknown',
          message: 'Operation was cancelled',
          details: params.reason,
          retryable: true,
        });
      };

      // Handle errors
      app.onerror = (error) => {
        console.error("App error:", error);
        setError({
          type: 'connection',
          message: 'Connection error occurred',
          details: error.message,
          retryable: true,
        });
        setLoading(false);
      };

      // Handle teardown
      app.onteardown = async () => {
        console.info("App is being torn down");
        return {};
      };
    },
  });

  // Get initial host context when app is ready
  useEffect(() => {
    if (app) {
      setHostContext(app.getHostContext());
    }
  }, [app]);

  // Handle app connection errors
  if (appError) {
    const connectionError: AppError = {
      type: 'connection',
      message: 'Failed to connect to host',
      details: appError.message,
      retryable: false,
    };
    return <ErrorDisplay error={connectionError} />;
  }

  // Show connecting state while app is initializing
  if (!app) {
    return <div className={styles.loadingState}>Connecting to host...</div>;
  }

  return <MapViewer app={app} mapData={mapData} loading={loading} error={error} hostContext={hostContext} />;
}

/**
 * Props for the MapViewer component
 */
interface MapViewerProps {
  app: App;
  mapData: MapResponse | null;
  loading: boolean;
  error: AppError | null;
  hostContext?: McpUiHostContext;
}

/**
 * Map Viewer component
 * Displays an interactive Google Map
 */
function MapViewer({ app, mapData, loading, error, hostContext }: MapViewerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [scriptError, setScriptError] = useState<string | null>(null);

  // Load Google Maps JavaScript API
  useEffect(() => {
    if (!mapData?.apiKey) return;

    // Check if script is already loaded
    if (window.google?.maps) {
      setScriptLoaded(true);
      return;
    }

    // Fetch and inject script as inline to bypass CSP
    fetch(`https://maps.googleapis.com/maps/api/js?key=${mapData.apiKey}`)
      .then(response => response.text())
      .then(scriptContent => {
        const script = document.createElement('script');
        script.textContent = scriptContent;
        document.head.appendChild(script);
        console.info("Google Maps API loaded successfully");
        setScriptLoaded(true);
      })
      .catch(error => {
        console.error("Failed to load Google Maps API:", error);
        setScriptError("Failed to load Google Maps API");
      });
  }, [mapData?.apiKey]);

  // Initialize map when script is loaded
  useEffect(() => {
    if (!scriptLoaded || !mapRef.current || !mapData) return;

    const initMap = async () => {
      try {
        let center: google.maps.LatLngLiteral;

        // Use provided coordinates or get user's location
        if (mapData.lat !== undefined && mapData.lng !== undefined) {
          center = { lat: mapData.lat, lng: mapData.lng };
          createMap(center);
        } else {
          // Try to get user's location
          if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
              (position) => {
                center = {
                  lat: position.coords.latitude,
                  lng: position.coords.longitude,
                };
                createMap(center);
              },
              (error) => {
                console.warn("Geolocation error:", error);
                // Default to San Francisco if geolocation fails
                center = { lat: 37.7749, lng: -122.4194 };
                createMap(center);
              }
            );
          } else {
            // Default to San Francisco if geolocation not available
            center = { lat: 37.7749, lng: -122.4194 };
            createMap(center);
          }
        }
      } catch (err) {
        console.error("Error initializing map:", err);
        setScriptError("Failed to initialize map");
      }
    };

    const createMap = (center: google.maps.LatLngLiteral) => {
      if (!mapRef.current) return;

      const map = new google.maps.Map(mapRef.current, {
        center,
        zoom: mapData.zoom || 12,
        mapTypeControl: true,
        streetViewControl: true,
        fullscreenControl: true,
      });

      // Add a marker at the center
      new google.maps.Marker({
        position: center,
        map,
        title: "Your Location",
      });

      mapInstanceRef.current = map;
    };

    initMap();
  }, [scriptLoaded, mapData]);

  return (
    <main
      className={styles.main}
      style={{
        paddingTop: hostContext?.safeAreaInsets?.top,
        paddingRight: hostContext?.safeAreaInsets?.right,
        paddingBottom: hostContext?.safeAreaInsets?.bottom,
        paddingLeft: hostContext?.safeAreaInsets?.left,
      }}
    >
      {loading && <LoadingState />}

      {error && <ErrorDisplay error={error} />}

      {!loading && !error && mapData && (
        <iframe
          width="100%"
          height="600"
          style={{ border: 0 }}
          loading="lazy"
          src={`https://www.google.com/maps/embed/v1/view?key=${mapData.apiKey}&center=${mapData.lat || 37.7749},${mapData.lng || -122.4194}&zoom=${mapData.zoom || 12}`}
          title="Google Maps"
        />
      )}
    </main>
  );
}

/**
 * Props for the ErrorDisplay component
 */
interface ErrorDisplayProps {
  error: AppError;
  onRetry?: () => void;
}

/**
 * ErrorDisplay component
 * Shows error messages with appropriate styling and retry option
 */
function ErrorDisplay({ error, onRetry }: ErrorDisplayProps) {
  const getErrorIcon = () => {
    switch (error.type) {
      case 'connection':
        return '🔌';
      case 'api':
        return '⚠️';
      case 'parsing':
        return '📄';
      default:
        return '❌';
    }
  };

  const getErrorTitle = () => {
    switch (error.type) {
      case 'connection':
        return 'Connection Error';
      case 'api':
        return 'API Error';
      case 'parsing':
        return 'Data Error';
      default:
        return 'Error';
    }
  };

  return (
    <div className={styles.errorState}>
      <div className={styles.errorIcon}>{getErrorIcon()}</div>
      <div className={styles.errorContent}>
        <strong className={styles.errorTitle}>{getErrorTitle()}</strong>
        <p className={styles.errorMessage}>{error.message}</p>
        {error.details && (
          <details className={styles.errorDetails}>
            <summary>Technical details</summary>
            <pre>{error.details}</pre>
          </details>
        )}
        {onRetry && (
          <button className={styles.retryButton} onClick={onRetry}>
            Try Again
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * LoadingState component
 * Shows loading indicator
 */
function LoadingState() {
  return (
    <div className={styles.loadingState}>
      <div className={styles.spinner} />
      <p>Loading Map...</p>
    </div>
  );
}

// Add Google Maps types to window
declare global {
  interface Window {
    google: typeof google;
  }
}

// Render the app
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <GoogleMapApp />
  </StrictMode>
);
