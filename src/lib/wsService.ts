import { WebSocketServer, WebSocket } from 'ws';

// Extend the global type in Node.js to store the WebSocket server instance
declare global {
  var wss: WebSocketServer | undefined;
}

/**
 * Initializes and returns the global WebSocket Server on port 3001.
 * Prevents multiple instantiations during hot-reloading in Next.js development.
 */
export function getWebSocketServer(): WebSocketServer | null {
  if (typeof window !== 'undefined') {
    return null; // Don't run on the client side
  }

  if (!global.wss) {
    try {
      console.log('Initializing Global WebSocket Server on port 3001...');
      global.wss = new WebSocketServer({ port: 3001 });

      global.wss.on('connection', (ws: WebSocket) => {
        console.log('Admin Dashboard Client Connected to WebSocket Server');
        
        ws.on('error', (err) => {
          console.error('WebSocket client connection error:', err);
        });

        ws.on('close', () => {
          console.log('Admin Dashboard Client Disconnected');
        });
      });
    } catch (err) {
      console.error('Failed to initialize WebSocket Server:', err);
      return null;
    }
  }

  return global.wss;
}

/**
 * Broadcasts an event to all active WebSocket clients.
 * @param event The event type (e.g., 'SECURITY_ALERT', 'NEW_SCAN_LOG')
 * @param data The payload associated with the event
 */
export function broadcastWebSocket(event: string, data: any) {
  const server = getWebSocketServer();
  if (!server) return;

  const payload = JSON.stringify({ event, data });
  let count = 0;

  server.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
      count++;
    }
  });

  if (count > 0) {
    console.log(`[WebSocket] Broadcasted ${event} to ${count} active clients.`);
  }
}
