import React, { useState, useEffect } from "react";
import { useSyncState } from "./hooks/useSyncState";
import { INITIAL_RESTAURANTS } from "./utils/mockData";
import Lobby from "./components/Lobby";
import ParentPortal from "./components/ParentPortal";
import ChildPortal from "./components/ChildPortal";

function App({ defaultPortal }) {
  // Query param detection to force route on multi-tab launch
  const params = new URLSearchParams(window.location.search);
  const initialPortal = params.get("portal") || defaultPortal || "lobby";
  const [portal, setPortal] = useState(initialPortal);

  // Sync state across multiple tabs/windows
  const [restaurants, setRestaurants] = useSyncState("food_sync_restaurants", INITIAL_RESTAURANTS);
  const [orders, setOrders] = useSyncState("food_sync_orders", []);

  console.log("[App.jsx] Render - Restaurants count:", restaurants?.length, "Orders count:", orders?.length);

  // System toast alerts
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const handleSystemToast = (e) => {
      const { title, body } = e.detail;
      const id = Date.now() + Math.random().toString();
      
      setToasts(prev => [...prev, { id, title, body }]);

      // Remove after 4 seconds
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, 4000);
    };

    window.addEventListener("system_toast", handleSystemToast);
    return () => {
      window.removeEventListener("system_toast", handleSystemToast);
    };
  }, []);

  // Determine which portal to render
  const renderPortal = () => {
    switch (portal) {
      case "parent":
        return (
          <ParentPortal 
            restaurants={restaurants} 
            setRestaurants={setRestaurants} 
            orders={orders} 
            setOrders={setOrders} 
            setPortal={setPortal}
          />
        );
      case "child":
        return (
          <ChildPortal 
            restaurants={restaurants} 
            orders={orders} 
            setOrders={setOrders} 
            setPortal={setPortal}
          />
        );
      case "lobby":
      default:
        return <Lobby setPortal={setPortal} />;
    }
  };

  // Helper to resolve toast border color based on keywords
  const getToastClass = (title = "") => {
    const t = title.toLowerCase();
    if (t.includes("order") || t.includes("checkout")) return "toast-hotel";
    if (t.includes("driver") || t.includes("delivery")) return "toast-driver";
    return "";
  };

  return (
    <div>
      {/* Dynamic Portal View */}
      {renderPortal()}

      {/* Global Real-time Toasts Overlay */}
      <div className="toast-container">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast ${getToastClass(toast.title)}`}>
            <div className="toast-header">
              <span>{toast.title}</span>
              <button 
                onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
                style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}
              >
                ✕
              </button>
            </div>
            <div className="toast-body">{toast.body}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
