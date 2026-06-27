import express from "express";
import cors from "cors";
import { WebSocketServer, WebSocket } from "ws";
import { createServer } from "http";
import { INITIAL_RESTAURANTS } from "../src/utils/mockData.js";

const app = express();
app.use(cors());
app.use(express.json());

const server = createServer(app);
const wss = new WebSocketServer({ server });

// In-memory data store, seeded with standard mock data
let systemState = {
  restaurants: INITIAL_RESTAURANTS,
  orders: []
};

// HTTP routes
app.get("/api/state", (req, res) => {
  console.log("[HTTP GET] State requested by client");
  res.json(systemState);
});

app.post("/api/state", (req, res) => {
  console.log("[HTTP POST] State update received");
  const { restaurants, orders } = req.body;
  if (restaurants) {
    systemState.restaurants = restaurants;
    console.log(`[HTTP POST] Restaurant list updated. Total count: ${restaurants.length}`);
  }
  if (orders) {
    systemState.orders = orders;
    console.log(`[HTTP POST] Orders list updated. Total count: ${orders.length}`);
  }
  
  broadcastState();
  res.json({ success: true, state: systemState });
});

// WebSocket communication
wss.on("connection", (ws) => {
  console.log("[WS CONNECT] Client connected via WebSocket");
  
  // Send initial state to newly connected client
  ws.send(JSON.stringify({ type: "INIT", state: systemState }));

  ws.on("message", (message) => {
    try {
      const data = JSON.parse(message);
      console.log(`[WS MESSAGE] Received event type: ${data.type}`);
      if (data.type === "UPDATE_STATE") {
        if (data.state.restaurants) {
          systemState.restaurants = data.state.restaurants;
          console.log(`[WS UPDATE] Restaurants count: ${data.state.restaurants.length}`);
          
          // Log details of the menu of the first restaurant for diagnostics
          data.state.restaurants.forEach(r => {
            console.log(`  Restaurant "${r.name}" has ${r.menu.length} menu items.`);
          });
        }
        if (data.state.orders) {
          systemState.orders = data.state.orders;
          console.log(`[WS UPDATE] Orders count: ${data.state.orders.length}`);
        }
        
        broadcastState(ws); // Broadcast to all other clients
      }
    } catch (err) {
      console.error("[WS ERROR] Error processing websocket message:", err);
    }
  });

  ws.on("close", () => {
    console.log("[WS CLOSE] Client disconnected");
  });
});

// Helper to broadcast state to all clients
function broadcastState(excludeWs = null) {
  const payload = JSON.stringify({ type: "UPDATE", state: systemState });
  let count = 0;
  
  wss.clients.forEach((client) => {
    if (client !== excludeWs && client.readyState === WebSocket.OPEN) {
      client.send(payload);
      count++;
    }
  });
  console.log(`[WS BROADCAST] State broadcasted to ${count} clients.`);
}

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`Backend synchronization server running at http://localhost:${PORT}`);
  console.log(`======================================================\n`);
});
