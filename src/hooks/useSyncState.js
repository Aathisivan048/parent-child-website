import { useState, useEffect } from "react";

// Central cache for all state items
let globalState = {
  restaurants: [],
  orders: []
};

const listeners = new Set();
let socket = null;

function connectWebSocket() {
  console.log("[WS Client] Connecting to ws://localhost:3000...");
  socket = new WebSocket("ws://localhost:3000");

  socket.onopen = () => {
    console.log("[WS Client] Connection established with server.");
    // Dispatch connection event to active React UI components
    window.dispatchEvent(new CustomEvent("sync_status_change", { detail: { connected: true } }));
  };

  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      console.log(`[WS Client] Received message type: ${data.type}`);
      if (data.type === "INIT" || data.type === "UPDATE") {
        globalState = data.state;
        console.log(`[WS Client] Cache updated. Restaurants: ${globalState.restaurants?.length}, Orders: ${globalState.orders?.length}`);
        
        // Notify all active React state hook subscribers
        listeners.forEach(callback => callback(globalState));
      }
    } catch (err) {
      console.error("[WS Client] Error reading WebSocket packet:", err);
    }
  };

  socket.onclose = () => {
    console.log("[WS Client] Sync socket closed. Retrying reconnection in 2s...");
    window.dispatchEvent(new CustomEvent("sync_status_change", { detail: { connected: false } }));
    setTimeout(connectWebSocket, 2000);
  };

  socket.onerror = (err) => {
    console.error("[WS Client] Sync socket error:", err);
    window.dispatchEvent(new CustomEvent("sync_status_change", { detail: { connected: false } }));
  };
}

// Start connection
connectWebSocket();

// Helper to query socket state
export function getSyncConnectionStatus() {
  return socket && socket.readyState === WebSocket.OPEN;
}

export function useSyncState(key, initialValue) {
  // Map our localStorage keys to backend properties
  const getPropName = () => {
    if (key === "food_sync_restaurants") return "restaurants";
    if (key === "food_sync_orders") return "orders";
    return key;
  };

  const propName = getPropName();

  // Get current state from cache, or fall back to initial value
  const getInitialValue = () => {
    const cached = globalState[propName];
    return (cached && cached.length > 0) ? cached : initialValue;
  };

  const [state, setState] = useState(getInitialValue);

  useEffect(() => {
    // Sync React state when cache changes
    const handleChange = (newGlobalState) => {
      const val = newGlobalState[propName];
      if (val !== undefined) {
        console.log(`[useSyncState] Updating state for ${propName}. Items count: ${val?.length}`);
        setState(val);
      }
    };

    listeners.add(handleChange);
    
    // Also pull state via HTTP on mount to prevent sync lag
    console.log(`[useSyncState] Pulling initial state for ${propName} via HTTP...`);
    fetch("http://localhost:3000/api/state")
      .then(res => res.json())
      .then(data => {
        globalState = data;
        console.log(`[useSyncState] Initial state loaded via HTTP for ${propName}. Count: ${data[propName]?.length}`);
        setState(data[propName]);
      })
      .catch(err => console.log("Failed fetching initial server state, using defaults:", err));

    return () => {
      listeners.delete(handleChange);
    };
  }, [propName]);

  const setSyncedState = (value) => {
    const currentValue = globalState[propName] !== undefined ? globalState[propName] : state;
    const valueToStore = value instanceof Function ? value(currentValue) : value;
    
    console.log(`[useSyncState] Setting state for ${propName}. New count: ${valueToStore?.length}`);

    // Update local cache
    globalState = {
      ...globalState,
      [propName]: valueToStore
    };
    
    // Notify local subscribers
    listeners.forEach(callback => callback(globalState));

    // Send update packet to backend
    if (socket && socket.readyState === WebSocket.OPEN) {
      console.log(`[WS Client] Sending UPDATE_STATE via WebSocket...`);
      socket.send(JSON.stringify({
        type: "UPDATE_STATE",
        state: globalState
      }));
    } else {
      console.warn(`[WS Client] WebSocket not open (state: ${socket?.readyState}). Skipping WebSocket send.`);
    }
    
    // Send state to HTTP backend for persistence
    console.log(`[HTTP Client] Sending POST to persist state...`);
    fetch("http://localhost:3000/api/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(globalState)
    })
      .then(() => console.log(`[HTTP Client] POST persist successful for ${propName}`))
      .catch(err => console.error("Failed persisting state to API:", err));
  };

  return [state, setSyncedState];
}

// Trigger utility to play sound/notification in parent or child website
export function triggerSystemNotification(title, body) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(title, { body });
  }
  
  const toastEvent = new CustomEvent("system_toast", { detail: { title, body } });
  window.dispatchEvent(toastEvent);
}
