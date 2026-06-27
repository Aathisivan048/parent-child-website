import React, { useState, useEffect, useRef } from "react";
import { triggerSystemNotification, getSyncConnectionStatus } from "../hooks/useSyncState";

export function ParentPortal({ 
  restaurants, 
  setRestaurants, 
  orders, 
  setOrders, 
  setPortal 
}) {
  const [activeTab, setActiveTab] = useState("hotel"); // "hotel" or "driver"
  const [selectedRestId, setSelectedRestId] = useState("rest-1");
  const [selectedDriverId, setSelectedDriverId] = useState("driver-1");
  const [isSynced, setIsSynced] = useState(false);

  useEffect(() => {
    setIsSynced(getSyncConnectionStatus());
    const handleSyncChange = (e) => {
      setIsSynced(e.detail.connected);
    };
    window.addEventListener("sync_status_change", handleSyncChange);
    return () => {
      window.removeEventListener("sync_status_change", handleSyncChange);
    };
  }, []);
  
  // Menu form modal state
  const [isMenuModalOpen, setIsMenuModalOpen] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [newItemDesc, setNewItemDesc] = useState("");
  const [newItemVeg, setNewItemVeg] = useState(true);
  const [newItemImage, setNewItemImage] = useState("");
  const [newItemCategory, setNewItemCategory] = useState("Starters");
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategoryText, setCustomCategoryText] = useState("");

  // Sound effects using Web Audio API to alert new order without external assets
  const playAlertSound = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      
      // Dual beep sound
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
      
      setTimeout(() => {
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(880, ctx.currentTime); // A5
        gain2.gain.setValueAtTime(0.15, ctx.currentTime);
        osc2.start();
        osc2.stop(ctx.currentTime + 0.25);
      }, 200);
    } catch (e) {
      console.log("Audio not allowed yet by browser policy:", e);
    }
  };

  // Monitor incoming orders for the selected restaurant to play notification
  const previousOrdersCount = useRef(orders.length);
  useEffect(() => {
    if (orders.length > previousOrdersCount.current) {
      const newOrders = orders.filter(o => o.status === "placed");
      if (newOrders.length > 0) {
        const latestOrder = newOrders[newOrders.length - 1];
        if (latestOrder.restaurantId === selectedRestId) {
          playAlertSound();
          triggerSystemNotification(
            "New Order Received!",
            `Order #${latestOrder.id.slice(-5)} has been placed at your hotel.`
          );
        }
      }
    }
    previousOrdersCount.current = orders.length;
  }, [orders, selectedRestId]);

  // Find active restaurant data
  const currentRest = restaurants.find(r => r.id === selectedRestId) || restaurants[0];

  // Menu modification handlers
  const handleToggleAvailability = (menuItemId) => {
    setRestaurants(prev => prev.map(rest => {
      if (rest.id !== selectedRestId) return rest;
      return {
        ...rest,
        menu: rest.menu.map(item => 
          item.id === menuItemId ? { ...item, available: !item.available } : item
        )
      };
    }));
  };

  const handleAddMenuItem = (e) => {
    e.preventDefault();
    if (!newItemName || !newItemPrice) return;

    const defaultImage = newItemVeg
      ? "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=80"
      : "https://images.unsplash.com/photo-1544025162-d76694265947?w=500&auto=format&fit=crop&q=80";

    const categoryName = newItemCategory === "custom"
      ? (customCategoryText.trim() || "Others")
      : newItemCategory;

    const newItem = {
      id: `menu-${selectedRestId}-${Date.now()}`,
      name: newItemName,
      price: parseFloat(newItemPrice),
      description: newItemDesc || "Freshly cooked gourmet item prepared by our chef.",
      isVeg: newItemVeg,
      rating: 5.0,
      image: newItemImage || defaultImage,
      available: true,
      category: categoryName
    };

    setRestaurants(prev => prev.map(rest => {
      if (rest.id !== selectedRestId) return rest;
      return {
        ...rest,
        menu: [...rest.menu, newItem]
      };
    }));

    // Reset and Close
    setNewItemName("");
    setNewItemPrice("");
    setNewItemDesc("");
    setNewItemVeg(true);
    setNewItemImage("");
    setNewItemCategory("Starters");
    setIsCustomCategory(false);
    setCustomCategoryText("");
    setIsMenuModalOpen(false);

    triggerSystemNotification(
      "Menu Updated",
      `"${newItem.name}" has been added to your menu.`
    );
  };

  // Order processing handlers (Hotel)
  const handleAcceptOrder = (orderId) => {
    setOrders(prev => prev.map(o => 
      o.id === orderId ? { ...o, status: "preparing" } : o
    ));
    triggerSystemNotification("Order Accepted", `Order #${orderId.slice(-5)} is now preparing.`);
  };

  const handleReadyOrder = (orderId) => {
    setOrders(prev => prev.map(o => 
      o.id === orderId ? { ...o, status: "ready_for_pickup" } : o
    ));
    triggerSystemNotification("Order Ready", `Order #${orderId.slice(-5)} is ready for pickup.`);
  };

  // Driver active order and map simulation
  const [driverCoords, setDriverCoords] = useState({ x: 15, y: 45 });
  const [isSimulatingRoute, setIsSimulatingRoute] = useState(false);

  // Filter orders relevant to delivery portal
  const availableDeliveries = orders.filter(o => o.status === "ready_for_pickup");
  const driverActiveOrder = orders.find(o => 
    o.driverId === selectedDriverId && ["accepted_by_driver", "picked_up", "out_for_delivery"].includes(o.status)
  );

  // Driver accept delivery
  const handleDriverAccept = (orderId) => {
    setOrders(prev => prev.map(o => 
      o.id === orderId ? { ...o, status: "accepted_by_driver", driverId: selectedDriverId } : o
    ));
    setDriverCoords({ x: 15, y: 45 }); // starting position
    triggerSystemNotification("Delivery Accepted", `You have accepted delivery #${orderId.slice(-5)}.`);
  };

  // Driver pick up food
  const handleDriverPickup = (orderId) => {
    setOrders(prev => prev.map(o => 
      o.id === orderId ? { ...o, status: "picked_up" } : o
    ));
    setDriverCoords({ x: 30, y: 30 }); // Moved to Hotel
    triggerSystemNotification("Order Picked Up", `Food picked up. Proceed to customer location.`);
  };

  // Driver starts route simulation (out for delivery)
  const handleDriverOutForDelivery = (orderId) => {
    setOrders(prev => prev.map(o => 
      o.id === orderId ? { ...o, status: "out_for_delivery" } : o
    ));
    
    // Simulate route coordinates increment
    setIsSimulatingRoute(true);
    let step = 0;
    const startX = 30, startY = 30; // Hotel location
    const endX = 70, endY = 70; // Customer location
    
    const interval = setInterval(() => {
      step += 1;
      const progress = step / 5;
      const curX = startX + (endX - startX) * progress;
      const curY = startY + (endY - startY) * progress;
      
      // Update driver coordinates state
      setDriverCoords({ x: curX, y: curY });
      
      // Update orders coordinate so customer tab reads coordinates
      setOrders(prev => prev.map(o => 
        o.id === orderId ? { ...o, driverCoords: { x: curX, y: curY } } : o
      ));

      if (step >= 5) {
        clearInterval(interval);
        setIsSimulatingRoute(false);
        // Prompt driver to complete delivery
      }
    }, 1500);
  };

  // Complete delivery
  const handleDriverComplete = (orderId) => {
    setOrders(prev => prev.map(o => 
      o.id === orderId ? { ...o, status: "delivered", driverCoords: { x: 70, y: 70 } } : o
    ));
    triggerSystemNotification("Delivery Completed", `Order #${orderId.slice(-5)} successfully delivered!`);
  };

  // Calculate earnings
  const hotelOrders = orders.filter(o => o.restaurantId === selectedRestId);
  const hotelEarnings = hotelOrders.filter(o => o.status === "delivered").reduce((sum, o) => sum + o.total, 0);
  const hotelPendingOrders = hotelOrders.filter(o => ["placed", "preparing", "ready_for_pickup"].includes(o.status));
  const hotelCompletedCount = hotelOrders.filter(o => o.status === "delivered").length;

  const driverOrders = orders.filter(o => o.driverId === selectedDriverId);
  const driverEarnings = driverOrders.filter(o => o.status === "delivered").reduce((sum, o) => sum + 5.00, 0); // Flat $5 delivery charge
  const driverCompletedCount = driverOrders.filter(o => o.status === "delivered").length;

  return (
    <div className="portal-container">
      {/* Sidebar navigation */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2 className="sidebar-title">🏢 Operations Portal</h2>
          <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "block", marginBottom: "0.5rem" }}>Parent Website</span>
          <span 
            className="badge" 
            style={{ 
              background: isSynced ? "rgba(16, 185, 129, 0.1)" : "rgba(239, 68, 68, 0.1)", 
              color: isSynced ? "var(--color-success)" : "var(--color-danger)",
              border: `1px solid ${isSynced ? "rgba(16, 185, 129, 0.2)" : "rgba(239, 68, 68, 0.2)"}`,
              fontSize: "0.7rem",
              padding: "0.3rem 0.6rem",
              display: "inline-flex",
              alignItems: "center"
            }}
          >
            <span 
              style={{ 
                display: "inline-block", 
                width: "6px", 
                height: "6px", 
                borderRadius: "50%", 
                background: isSynced ? "var(--color-success)" : "var(--color-danger)",
                marginRight: "6px",
                animation: isSynced ? "pulse-glow 1.5s infinite" : "none" 
              }}
            ></span>
            {isSynced ? "Sync Active" : "Sync Offline"}
          </span>
        </div>
        
        <nav className="sidebar-menu">
          <button 
            className={`sidebar-item-btn ${activeTab === "hotel" ? "active hotel" : ""}`}
            onClick={() => setActiveTab("hotel")}
          >
            🍳 Hotel Partner
          </button>
          <button 
            className={`sidebar-item-btn ${activeTab === "driver" ? "active driver" : ""}`}
            onClick={() => setActiveTab("driver")}
          >
            🛵 Delivery Partner
          </button>
        </nav>

        <div className="sidebar-footer">
          <button className="back-lobby-btn" onClick={() => setPortal("lobby")}>
            ← Exit to Lobby
          </button>
        </div>
      </aside>

      {/* Main Dashboard Panel */}
      <main className="main-content">
        
        {/* HOTEL PARTNER TAB */}
        {activeTab === "hotel" && (
          <div>
            <div className="portal-view-header">
              <div>
                <h2>Hotel Dashboard</h2>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
                  Manage menus, toggle availability, and track customer orders.
                </p>
              </div>
              
              <div className="flex-align-center gap-md">
                <label style={{ fontSize: "0.85rem", color: "var(--text-secondary)", fontWeight: 600 }}>Active Hotel:</label>
                <select 
                  value={selectedRestId} 
                  onChange={(e) => setSelectedRestId(e.target.value)}
                  style={{ padding: "0.5rem 1rem", border: "1px solid var(--color-hotel)", color: "#fff" }}
                >
                  {restaurants.map(r => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Hotel Earnings Widgets */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.5rem", marginBottom: "2rem" }}>
              <div className="glass-card" style={{ padding: "1.5rem", borderLeft: "4px solid var(--color-hotel)" }}>
                <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>Total Revenue</span>
                <h3 style={{ fontSize: "2rem", marginTop: "0.25rem" }}>${hotelEarnings.toFixed(2)}</h3>
              </div>
              <div className="glass-card" style={{ padding: "1.5rem", borderLeft: "4px solid var(--color-success)" }}>
                <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>Completed Orders</span>
                <h3 style={{ fontSize: "2rem", marginTop: "0.25rem" }}>{hotelCompletedCount}</h3>
              </div>
              <div className="glass-card" style={{ padding: "1.5rem", borderLeft: "4px solid var(--color-warning)" }}>
                <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>Pending Orders</span>
                <h3 style={{ fontSize: "2rem", marginTop: "0.25rem" }}>{hotelPendingOrders.length}</h3>
              </div>
            </div>

            <div className="hotel-dashboard-grid">
              
              {/* Left Column: Order Management */}
              <section className="glass-card dashboard-panel">
                <div className="panel-header">
                  <h3>📦 Live Orders ({hotelPendingOrders.length})</h3>
                  <span className="badge badge-warning" style={{ animation: "pulse-glow 1.5s infinite" }}>Live Sync</span>
                </div>
                
                {hotelPendingOrders.length === 0 ? (
                  <div className="text-center" style={{ padding: "3rem 1rem", color: "var(--text-muted)" }}>
                    <p style={{ fontSize: "3rem", marginBottom: "1rem" }}>🍽️</p>
                    <p>No active orders. Customer orders placed in the Child Portal will appear here instantly.</p>
                  </div>
                ) : (
                  <div className="orders-list">
                    {hotelPendingOrders.map(order => (
                      <div key={order.id} className="order-item-card">
                        <div className="order-item-header">
                          <div>
                            <span className="order-id">Order #{order.id.slice(-5)}</span>
                            <div className="order-meta">Customer: {order.customerName}</div>
                          </div>
                          <div>
                            <span className={`badge ${order.status === "placed" ? "badge-danger" : order.status === "preparing" ? "badge-warning" : "badge-success"}`}>
                              {order.status}
                            </span>
                          </div>
                        </div>

                        <div className="order-details">
                          {order.items.map((it, idx) => (
                            <div key={idx} className="order-food-line">
                              <span>{it.qty}x {it.name}</span>
                              <span>${(it.price * it.qty).toFixed(2)}</span>
                            </div>
                          ))}
                          <div className="order-food-line" style={{ borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "0.5rem", marginTop: "0.5rem", fontWeight: 700 }}>
                            <span>Total</span>
                            <span className="order-total-price">${order.total.toFixed(2)}</span>
                          </div>
                        </div>

                        <div className="order-actions">
                          {order.status === "placed" && (
                            <button className="btn btn-primary" onClick={() => handleAcceptOrder(order.id)}>
                              Accept Order
                            </button>
                          )}
                          {order.status === "preparing" && (
                            <button className="btn btn-success" onClick={() => handleReadyOrder(order.id)}>
                              Mark Ready (Notify Driver)
                            </button>
                          )}
                          {order.status === "ready_for_pickup" && (
                            <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", display: "flex", alignItems: "center" }}>
                              ⏱️ Waiting for Delivery Partner pickup...
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Right Column: Menu Control */}
              <section className="glass-card dashboard-panel">
                <div className="panel-header">
                  <h3>🍔 Menu Control</h3>
                  <button className="btn btn-secondary" onClick={() => setIsMenuModalOpen(true)}>
                    + Add Item
                  </button>
                </div>

                <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "1rem" }}>
                  Items toggled unavailable will disappear from the Customer ordering app immediately.
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  {currentRest?.menu.map(item => (
                    <div key={item.id} className="menu-item-card" style={{ opacity: item.available ? 1 : 0.5 }}>
                      <div className="menu-item-info">
                        <div>
                          <span className="menu-item-name">
                            {item.isVeg ? "🟢 " : "🔴 "}
                            {item.name}
                          </span>
                          <p className="menu-item-desc">{item.description}</p>
                        </div>
                        <div className="text-right">
                          <span className="menu-item-price">${item.price.toFixed(2)}</span>
                        </div>
                      </div>
                      
                      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.5rem" }}>
                        <button 
                          className={`btn ${item.available ? "btn-secondary" : "btn-primary"}`}
                          style={{ padding: "0.3rem 0.75rem", fontSize: "0.75rem" }}
                          onClick={() => handleToggleAvailability(item.id)}
                        >
                          {item.available ? "Disable Item" : "Enable Item"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

            </div>
          </div>
        )}

        {/* DELIVERY PARTNER TAB */}
        {activeTab === "driver" && (
          <div>
            <div className="portal-view-header">
              <div>
                <h2>Delivery Partner Dashboard</h2>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
                  Accept ready orders, route navigation, and track delivery payouts.
                </p>
              </div>

              <div className="flex-align-center gap-md">
                <label style={{ fontSize: "0.85rem", color: "var(--text-secondary)", fontWeight: 600 }}>Active Driver:</label>
                <select 
                  value={selectedDriverId} 
                  onChange={(e) => setSelectedDriverId(e.target.value)}
                  style={{ padding: "0.5rem 1rem", border: "1px solid var(--color-driver)", color: "#fff" }}
                >
                  <option value="driver-1">Alex Mercer (Online)</option>
                  <option value="driver-2">Sarah Connor (Online)</option>
                  <option value="driver-3">Miles Morales (Online)</option>
                </select>
              </div>
            </div>

            {/* Driver Earnings details */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.5rem", marginBottom: "2rem" }}>
              <div className="glass-card" style={{ padding: "1.5rem", borderLeft: "4px solid var(--color-driver)" }}>
                <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>Driver Revenue ($5/del)</span>
                <h3 style={{ fontSize: "2rem", marginTop: "0.25rem" }}>${driverEarnings.toFixed(2)}</h3>
              </div>
              <div className="glass-card" style={{ padding: "1.5rem", borderLeft: "4px solid var(--color-success)" }}>
                <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>Deliveries Completed</span>
                <h3 style={{ fontSize: "2rem", marginTop: "0.25rem" }}>{driverCompletedCount}</h3>
              </div>
            </div>

            <div className="driver-portal-grid">
              
              {/* Left Column: Job Queue & Active Job */}
              <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
                
                {/* Active Delivery Card */}
                <section className="glass-card dashboard-panel" style={{ border: "1px solid rgba(0, 242, 254, 0.15)" }}>
                  <div className="panel-header">
                    <h3>🛵 Active Delivery Job</h3>
                  </div>

                  {!driverActiveOrder ? (
                    <div className="text-center" style={{ padding: "2rem 1rem", color: "var(--text-muted)" }}>
                      <p style={{ fontSize: "2.5rem" }}>🥱</p>
                      <p style={{ marginTop: "0.5rem" }}>No active delivery. Accept an order from the available pool below.</p>
                    </div>
                  ) : (
                    <div className="order-item-card" style={{ background: "rgba(0, 242, 254, 0.03)" }}>
                      <div className="order-item-header">
                        <span className="order-id" style={{ color: "var(--color-driver)" }}>Order #{driverActiveOrder.id.slice(-5)}</span>
                        <span className="badge badge-info">{driverActiveOrder.status}</span>
                      </div>

                      <div className="order-details" style={{ margin: "1rem 0" }}>
                        <div className="order-food-line">
                          <span>Restaurant:</span>
                          <span style={{ color: "#fff", fontWeight: 600 }}>
                            {restaurants.find(r => r.id === driverActiveOrder.restaurantId)?.name || "Partner"}
                          </span>
                        </div>
                        <div className="order-food-line">
                          <span>Delivery Location:</span>
                          <span style={{ color: "#fff" }}>772 Skyline Dr, Sector 4</span>
                        </div>
                        <div className="order-food-line">
                          <span>Payout:</span>
                          <span style={{ color: "var(--color-success)", fontWeight: 700 }}>$5.00</span>
                        </div>
                      </div>

                      <div className="order-actions">
                        {driverActiveOrder.status === "accepted_by_driver" && (
                          <button className="btn btn-primary" style={{ background: "var(--color-driver-gradient)" }} onClick={() => handleDriverPickup(driverActiveOrder.id)}>
                            Arrived & Picked Up Food
                          </button>
                        )}
                        {driverActiveOrder.status === "picked_up" && (
                          <button className="btn btn-warning" onClick={() => handleDriverOutForDelivery(driverActiveOrder.id)}>
                            Start Route Simulation
                          </button>
                        )}
                        {driverActiveOrder.status === "out_for_delivery" && (
                          <button 
                            className="btn btn-success" 
                            onClick={() => handleDriverComplete(driverActiveOrder.id)}
                            disabled={isSimulatingRoute}
                          >
                            {isSimulatingRoute ? "🛰️ Simulating GPS..." : "Mark Delivered"}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </section>

                {/* Available Queue */}
                <section className="glass-card dashboard-panel">
                  <div className="panel-header">
                    <h3>📋 Available Deliveries ({availableDeliveries.length})</h3>
                  </div>

                  {availableDeliveries.length === 0 ? (
                    <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", textAlign: "center", padding: "1.5rem" }}>
                      No orders ready for pickup. Hotels must mark orders "Ready" before they appear here.
                    </p>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                      {availableDeliveries.map(ord => (
                        <div key={ord.id} className="order-item-card">
                          <div className="flex-between">
                            <div>
                              <span className="order-id">Order #{ord.id.slice(-5)}</span>
                              <div className="order-meta">
                                Hotel: {restaurants.find(r => r.id === ord.restaurantId)?.name}
                              </div>
                            </div>
                            <button 
                              className="btn btn-secondary" 
                              style={{ border: "1px solid var(--color-driver)" }}
                              onClick={() => handleDriverAccept(ord.id)}
                              disabled={!!driverActiveOrder}
                            >
                              Accept Job
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

              </div>

              {/* Right Column: Route Map Simulation */}
              <section className="glass-card dashboard-panel">
                <div className="panel-header">
                  <h3>🗺️ Live Route GPS Simulator</h3>
                  <span className="badge badge-success">GPS Enabled</span>
                </div>
                
                <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "1rem" }}>
                  Real-time mapping representation showing the coordinate tracking between the hotel, customer, and driver.
                </p>

                <div className="mock-map">
                  <div className="mock-map-grid"></div>
                  
                  {/* Roads representation */}
                  <div className="map-road" style={{ top: "30%", left: "10%", width: "80%", height: "8px" }} title="Skyline Ave"></div>
                  <div className="map-road" style={{ top: "70%", left: "10%", width: "80%", height: "8px" }} title="Valley Rd"></div>
                  <div className="map-road" style={{ top: "10%", left: "30%", width: "8px", height: "80%" }} title="3rd St"></div>
                  <div className="map-road" style={{ top: "10%", left: "70%", width: "8px", height: "80%" }} title="7th St"></div>

                  {/* Marker 1: Hotel */}
                  <div className="map-marker map-marker-hotel" style={{ left: "30%", top: "30%" }} title="Hotel Location">
                    🍳
                  </div>

                  {/* Marker 2: Customer */}
                  <div className="map-marker map-marker-customer" style={{ left: "70%", top: "70%" }} title="Customer Location">
                    🏠
                  </div>

                  {/* Marker 3: Driver (Only shows if active order) */}
                  {driverActiveOrder && (
                    <div 
                      className="map-marker map-marker-driver" 
                      style={{ 
                        left: `${driverCoords.x}%`, 
                        top: `${driverCoords.y}%` 
                      }} 
                      title="Driver GPS Dot"
                    >
                      🛵
                    </div>
                  )}

                  {/* Legend overlay */}
                  <div style={{ position: "absolute", bottom: "12px", left: "12px", background: "rgba(5, 5, 8, 0.85)", padding: "10px", borderRadius: "8px", display: "flex", flexDirection: "column", gap: "5px", fontSize: "0.75rem", border: "1px solid rgba(255,255,255,0.05)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                      <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: "var(--color-hotel)" }}></span>
                      <span>Hotel (30, 30)</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                      <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: "var(--color-customer)" }}></span>
                      <span>Customer (70, 70)</span>
                    </div>
                    {driverActiveOrder && (
                      <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                        <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: "var(--color-driver)" }}></span>
                        <span>Driver ({Math.round(driverCoords.x)}, {Math.round(driverCoords.y)})</span>
                      </div>
                    )}
                  </div>
                </div>

                {driverActiveOrder && driverActiveOrder.status === "out_for_delivery" && (
                  <div className="mt-md" style={{ background: "rgba(0, 242, 254, 0.05)", border: "1px dashed var(--color-driver)", borderRadius: "8px", padding: "12px", fontSize: "0.85rem", color: "var(--text-primary)" }}>
                    {isSimulatingRoute ? (
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <div style={{ width: "15px", height: "15px", borderRadius: "50%", border: "2px solid var(--color-driver)", borderTopColor: "transparent", animation: "spin-slow 1s linear infinite" }}></div>
                        <span>GPS Simulation is currently running. Watch the driver move on the map!</span>
                      </div>
                    ) : (
                      <span>GPS Simulation reached the destination! Click "Mark Delivered" above to finalize.</span>
                    )}
                  </div>
                )}
              </section>

            </div>
          </div>
        )}

      </main>

      {/* Menu item creator Modal */}
      {isMenuModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ fontSize: "1.4rem", marginBottom: "1.5rem" }}>Add Menu Item</h3>
            <form onSubmit={handleAddMenuItem}>
              <div className="form-group">
                <label>Item Name</label>
                <input 
                  type="text" 
                  required 
                  placeholder="e.g. Garlic Cheese Toast" 
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Price ($)</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    required 
                    placeholder="12.99" 
                    value={newItemPrice}
                    onChange={(e) => setNewItemPrice(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Type</label>
                  <select value={newItemVeg ? "veg" : "non-veg"} onChange={(e) => setNewItemVeg(e.target.value === "veg")}>
                    <option value="veg">Vegetarian</option>
                    <option value="non-veg">Non-Vegetarian</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea 
                  rows="3" 
                  placeholder="Briefly describe ingredients or preparation details..."
                  value={newItemDesc}
                  onChange={(e) => setNewItemDesc(e.target.value)}
                ></textarea>
              </div>

              <div className="form-group">
                <label>Custom Image URL (Optional)</label>
                <input 
                  type="url" 
                  placeholder="https://images.unsplash.com/..." 
                  value={newItemImage}
                  onChange={(e) => setNewItemImage(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Category</label>
                <select 
                  value={newItemCategory} 
                  onChange={(e) => {
                    setNewItemCategory(e.target.value);
                    setIsCustomCategory(e.target.value === "custom");
                  }}
                >
                  <option value="Starters">Starters</option>
                  <option value="Main Course">Main Course</option>
                  <option value="Desserts">Desserts</option>
                  <option value="Beverages">Beverages</option>
                  <option value="Sides">Sides</option>
                  <option value="Pizzas">Pizzas</option>
                  <option value="Pasta">Pasta</option>
                  <option value="Burgers">Burgers</option>
                  <option value="Sushi">Sushi</option>
                  <option value="Curries">Curries</option>
                  <option value="custom">✍️ Custom Category (Type Manually...)</option>
                </select>
              </div>

              {isCustomCategory && (
                <div className="form-group mt-sm">
                  <label>Custom Category Name</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="e.g. Seafood Specials" 
                    value={customCategoryText}
                    onChange={(e) => setCustomCategoryText(e.target.value)}
                  />
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "1rem", marginTop: "2rem" }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsMenuModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
export default ParentPortal;
