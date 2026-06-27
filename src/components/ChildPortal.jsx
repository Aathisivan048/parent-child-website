import React, { useState, useEffect } from "react";
import { triggerSystemNotification, getSyncConnectionStatus } from "../hooks/useSyncState";

export function ChildPortal({ 
  restaurants, 
  orders, 
  setOrders, 
  setPortal 
}) {
  const [activeTab, setActiveTab] = useState("browse"); // "browse", "tracking"
  const [selectedRestId, setSelectedRestId] = useState(null); // null means showing list
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [activeTrackingId, setActiveTrackingId] = useState(null);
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

  // Monitor order status updates to trigger customer notifications
  const lastKnownStatuses = React.useRef({});
  useEffect(() => {
    orders.forEach(order => {
      const prevStatus = lastKnownStatuses.current[order.id];
      if (prevStatus && prevStatus !== order.status) {
        if (order.id === activeTrackingId) {
          let msg = "";
          if (order.status === "preparing") msg = "Hotel is preparing your food!";
          else if (order.status === "ready_for_pickup") msg = "Food is ready! Waiting for delivery partner.";
          else if (order.status === "out_for_delivery") msg = "Delivery partner is on the way with your food!";
          else if (order.status === "delivered") msg = "Enjoy your meal! Order has been delivered.";

          if (msg) {
            triggerSystemNotification("Order Status Update", msg);
          }
        }
      }
      lastKnownStatuses.current[order.id] = order.status;
    });
  }, [orders, activeTrackingId]);

  // Find currently selected restaurant details
  const selectedRest = restaurants.find(r => r.id === selectedRestId);
  console.log("[ChildPortal.jsx] Render - Selected restaurant:", selectedRest?.name, "Menu count:", selectedRest?.menu?.length, "Restaurants list count:", restaurants?.length);

  // Filtering logic
  const filteredRestaurants = restaurants.filter(rest => {
    const matchesSearch = rest.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          rest.cuisine.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  // Cart operations
  const handleAddToCart = (item, restaurantId) => {
    setCart(prev => {
      // Check if we are ordering from a different restaurant
      const hasOtherRestItems = prev.some(cartItem => cartItem.restaurantId !== restaurantId);
      if (hasOtherRestItems) {
        if (confirm("You have items from another restaurant in your cart. Discard cart and start new order?")) {
          return [{ ...item, qty: 1, restaurantId }];
        }
        return prev;
      }

      const existing = prev.find(cartItem => cartItem.id === item.id);
      if (existing) {
        return prev.map(cartItem => 
          cartItem.id === item.id ? { ...cartItem, qty: cartItem.qty + 1 } : cartItem
        );
      }
      return [...prev, { ...item, qty: 1, restaurantId }];
    });
    setIsCartOpen(true);
  };

  const handleUpdateQty = (itemId, change) => {
    setCart(prev => prev.map(item => {
      if (item.id !== itemId) return item;
      const newQty = item.qty + change;
      return newQty > 0 ? { ...item, qty: newQty } : null;
    }).filter(Boolean));
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;

    const newOrder = {
      id: `order-${Date.now()}`,
      restaurantId: cart[0].restaurantId,
      items: cart.map(it => ({ id: it.id, name: it.name, price: it.price, qty: it.qty })),
      total: cart.reduce((sum, it) => sum + (it.price * it.qty), 0) + 2.99 + 1.50, // subtotal + delivery + tax
      status: "placed",
      customerName: "Aathisivan",
      driverId: null,
      driverCoords: null
    };

    setOrders(prev => [...prev, newOrder]);
    setCart([]);
    setIsCartOpen(false);
    setActiveTrackingId(newOrder.id);
    setActiveTab("tracking");

    triggerSystemNotification(
      "Order Placed!",
      `Order #${newOrder.id.slice(-5)} placed successfully.`
    );
  };

  // Helper values
  const cartSubtotal = cart.reduce((sum, it) => sum + (it.price * it.qty), 0);
  const cartCount = cart.reduce((sum, it) => sum + it.qty, 0);

  // Active tracking order
  const activeOrder = orders.find(o => o.id === activeTrackingId) || orders.find(o => o.status !== "delivered") || orders[orders.length - 1];

  // Helper driver object for active tracking order
  const mockDrivers = {
    "driver-1": { name: "Alex Mercer", phone: "+1 (555) 019-2834" },
    "driver-2": { name: "Sarah Connor", phone: "+1 (555) 014-9988" },
    "driver-3": { name: "Miles Morales", phone: "+1 (555) 012-3456" }
  };

  // Get active step index for progress tracker
  const getStepIndex = (status) => {
    switch (status) {
      case "placed": return 0;
      case "preparing": return 1;
      case "ready_for_pickup": return 2;
      case "accepted_by_driver":
      case "picked_up":
      case "out_for_delivery": return 3;
      case "delivered": return 4;
      default: return 0;
    }
  };

  // Extract custom dishes added by the user
  const allDishes = restaurants.flatMap(r => 
    r.menu.map(item => ({ ...item, restaurantName: r.name, restaurantId: r.id }))
  );

  const getTimestamp = (id) => {
    const parts = id.split("-");
    const lastPart = parts[parts.length - 1];
    const parsed = parseFloat(lastPart);
    return isNaN(parsed) || parsed < 1000000000000 ? 0 : parsed;
  };

  const newlyAddedDishes = allDishes
    .filter(dish => getTimestamp(dish.id) > 0)
    .sort((a, b) => getTimestamp(b.id) - getTimestamp(a.id))
    .slice(0, 4);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Customer Header */}
      <header className="customer-header">
        <h2 className="customer-logo" style={{ cursor: "pointer" }} onClick={() => { setSelectedRestId(null); setActiveTab("browse"); }}>
          🛵 Antigravity Foods
        </h2>

        <nav className="customer-nav">
          <span 
            className="badge" 
            style={{ 
              background: isSynced ? "rgba(16, 185, 129, 0.1)" : "rgba(239, 68, 68, 0.1)", 
              color: isSynced ? "var(--color-success)" : "var(--color-danger)",
              border: `1px solid ${isSynced ? "rgba(16, 185, 129, 0.2)" : "rgba(239, 68, 68, 0.2)"}`,
              fontSize: "0.75rem",
              padding: "0.4rem 0.8rem",
              marginRight: "1rem",
              display: "inline-flex",
              alignItems: "center"
            }}
          >
            <span 
              style={{ 
                display: "inline-block", 
                width: "8px", 
                height: "8px", 
                borderRadius: "50%", 
                background: isSynced ? "var(--color-success)" : "var(--color-danger)",
                marginRight: "6px",
                animation: isSynced ? "pulse-glow 1.5s infinite" : "none" 
              }}
            ></span>
            {isSynced ? "Sync Active" : "Sync Offline"}
          </span>

          <button 
            className={`nav-link ${activeTab === "browse" ? "active" : ""}`}
            onClick={() => { setActiveTab("browse"); setSelectedRestId(null); }}
          >
            Browse
          </button>
          
          <button 
            className={`nav-link ${activeTab === "tracking" ? "active" : ""}`}
            onClick={() => setActiveTab("tracking")}
          >
            Track Order
          </button>

          <button className="cart-indicator" onClick={() => setIsCartOpen(true)}>
            🛒 Cart <span className="cart-count">{cartCount}</span>
          </button>

          <button className="btn btn-secondary" style={{ padding: "0.5rem 1rem" }} onClick={() => setPortal("lobby")}>
            Exit
          </button>
        </nav>
      </header>

      {/* Main View Area */}
      <main style={{ flexGrow: 1, paddingBottom: "4rem" }}>
        
        {/* BROWSE VIEW */}
        {activeTab === "browse" && !selectedRestId && (
          <div>
            <div className="customer-hero">
              <h1>Delicious food, <span>delivered instant</span>.</h1>
              <p>Place an order and experience instant coordination with the merchant and delivery driver.</p>
              
              <div style={{ display: "flex", justifyContent: "center", gap: "1rem", marginTop: "2rem", maxWidth: "600px", margin: "2rem auto 0 auto" }}>
                <input 
                  type="text" 
                  placeholder="Search cuisine, dishes, restaurants..." 
                  style={{ flexGrow: 1 }}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <button 
                  className={`btn ${vegOnly ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => setVegOnly(!vegOnly)}
                >
                  🟢 Veg Only
                </button>
              </div>
            </div>

            {/* Newly Added Dishes Section */}
            {newlyAddedDishes.length > 0 && (
              <div style={{ maxWidth: "1400px", margin: "2rem auto 2rem auto", padding: "0 2rem" }}>
                <div className="flex-between" style={{ marginBottom: "1.5rem", borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: "0.5rem" }}>
                  <h2 style={{ fontSize: "1.6rem", display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    ✨ Freshly Added to Menu
                  </h2>
                  <span className="badge badge-success" style={{ animation: "pulse-glow 1.5s infinite" }}>Live Sync</span>
                </div>
                
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1.5rem" }}>
                  {newlyAddedDishes.map(dish => (
                    <div key={dish.id} className="glass-card food-card" style={{ display: "flex", flexDirection: "column", padding: "1.25rem", gap: "0.5rem" }}>
                      <img className="food-image" src={dish.image} alt={dish.name} style={{ width: "100%", height: "160px", borderRadius: "12px", objectFit: "cover" }} />
                      <div className="food-details" style={{ flexGrow: 1, display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                        <span style={{ fontSize: "0.7rem", color: "var(--color-customer)", fontWeight: 700, textTransform: "uppercase" }}>
                          {dish.restaurantName}
                        </span>
                        <h4 style={{ fontSize: "1rem", fontWeight: 700 }}>
                          {dish.isVeg ? "🟢 " : "🔴 "}
                          {dish.name}
                        </h4>
                        <p className="food-desc" style={{ flexGrow: 1, fontSize: "0.75rem", color: "var(--text-secondary)", lineHeight: "1.3" }}>
                          {dish.description}
                        </p>
                        <div className="flex-between" style={{ marginTop: "0.5rem" }}>
                          <span style={{ fontWeight: 800, color: "#fff", fontSize: "0.95rem" }}>${dish.price.toFixed(2)}</span>
                          <button className="add-cart-btn" onClick={() => handleAddToCart(dish, dish.restaurantId)}>
                            Add to Cart +
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Restaurant Listings */}
            <div className="restaurant-grid">
              {filteredRestaurants.map(rest => (
                <div key={rest.id} className="glass-card rest-card" onClick={() => setSelectedRestId(rest.id)}>
                  <div className="rest-banner-container">
                    <img className="rest-banner" src={rest.banner} alt={rest.name} />
                    <span className="rest-badge">⭐ {rest.rating}</span>
                  </div>
                  <div className="rest-body">
                    <h3 className="rest-title">{rest.name}</h3>
                    <p className="rest-cuisine">{rest.cuisine}</p>
                    <div className="rest-stats">
                      <span>⏱️ {rest.deliveryTime}</span>
                      <span>💰 ${rest.costForTwo} for two</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* RESTAURANT MENU VIEW */}
        {activeTab === "browse" && selectedRestId && selectedRest && (
          <div>
            <div className="rest-detail-header">
              <img className="rest-detail-banner" src={selectedRest.banner} alt={selectedRest.name} />
              <div className="rest-detail-info">
                <button 
                  className="btn btn-secondary" 
                  style={{ marginBottom: "1rem", background: "rgba(0,0,0,0.6)", backdropFilter: "blur(5px)" }}
                  onClick={() => setSelectedRestId(null)}
                >
                  ← Back to Restaurants
                </button>
                <h2>{selectedRest.name}</h2>
                <p>{selectedRest.cuisine} • ⭐ {selectedRest.rating} • {selectedRest.deliveryTime}</p>
              </div>
            </div>

            <div className="menu-section">
              <h3>🍽️ Menu</h3>
              {(() => {
                const groupedMenu = selectedRest.menu
                  .filter(item => !vegOnly || item.isVeg)
                  .reduce((groups, item) => {
                    const cat = item.category || "Others";
                    if (!groups[cat]) groups[cat] = [];
                    groups[cat].push(item);
                    return groups;
                  }, {});

                if (Object.keys(groupedMenu).length === 0) {
                  return (
                    <p style={{ color: "var(--text-muted)", textAlign: "center", padding: "2rem" }}>
                      No items match the active filters.
                    </p>
                  );
                }

                return Object.entries(groupedMenu).map(([category, items]) => (
                  <div key={category} style={{ marginBottom: "2.5rem" }}>
                    <h4 
                      style={{ 
                        fontSize: "1.25rem", 
                        color: "#fff", 
                        borderBottom: "1px solid rgba(255,255,255,0.06)", 
                        paddingBottom: "0.5rem", 
                        marginBottom: "1.25rem",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                        marginTop: "1.5rem"
                      }}
                    >
                      📁 {category} <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>({items.length})</span>
                    </h4>
                    <div className="food-items-grid">
                      {items.map(item => (
                        <div key={item.id} className="glass-card food-card" style={{ opacity: item.available ? 1 : 0.5 }}>
                          <img className="food-image" src={item.image} alt={item.name} />
                          <div className="food-details">
                            <div className="flex-between">
                              <span className="food-name">
                                {item.isVeg ? "🟢 " : "🔴 "}
                                {item.name}
                              </span>
                              <span className="food-price">${item.price.toFixed(2)}</span>
                            </div>
                            <p className="food-desc">{item.description}</p>
                            
                            <div className="food-action">
                              <button 
                                className="add-cart-btn" 
                                onClick={() => handleAddToCart(item, selectedRestId)}
                                disabled={!item.available}
                              >
                                {item.available ? "Add to Cart +" : "Sold Out"}
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>
        )}

        {/* LIVE TRACKING VIEW */}
        {activeTab === "tracking" && (
          <div className="tracking-container">
            {!activeOrder ? (
              <div className="glass-card text-center" style={{ padding: "4rem 2rem" }}>
                <p style={{ fontSize: "3rem", marginBottom: "1rem" }}>📋</p>
                <h3>No active orders</h3>
                <p style={{ color: "var(--text-secondary)", marginTop: "0.5rem" }}>
                  Place an order from the Browse tab to track it here in real-time.
                </p>
                <button className="btn btn-primary mt-lg" onClick={() => setActiveTab("browse")}>
                  Browse Restaurants
                </button>
              </div>
            ) : (
              <div className="glass-card" style={{ padding: "2.5rem" }}>
                <div className="tracking-header">
                  <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", textTransform: "uppercase" }}>Tracking Order</span>
                  <h2 style={{ fontSize: "2rem", marginTop: "0.25rem", marginBottom: "0.5rem" }}>
                    Order #{activeOrder.id.slice(-5)}
                  </h2>
                  <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem" }}>
                    Restaurant: <strong>{restaurants.find(r => r.id === activeOrder.restaurantId)?.name}</strong>
                  </p>

                  <span className={`badge tracking-status-badge ${
                    activeOrder.status === "delivered" 
                      ? "badge-success" 
                      : activeOrder.status === "placed" 
                      ? "badge-danger" 
                      : "badge-warning"
                  }`}>
                    Status: {activeOrder.status.replace(/_/g, " ")}
                  </span>
                </div>

                {/* Progress bar timeline */}
                <div className="tracking-timeline">
                  <div 
                    className="tracking-timeline-progress" 
                    style={{ width: `${getStepIndex(activeOrder.status) * 25}%` }}
                  ></div>

                  <div className={`timeline-step ${getStepIndex(activeOrder.status) >= 0 ? "completed" : ""} ${activeOrder.status === "placed" ? "active" : ""}`}>
                    <div className="step-dot">📝</div>
                    <span className="step-label">Placed</span>
                  </div>

                  <div className={`timeline-step ${getStepIndex(activeOrder.status) > 1 ? "completed" : ""} ${activeOrder.status === "preparing" ? "active" : ""}`}>
                    <div className="step-dot">👨‍🍳</div>
                    <span className="step-label">Preparing</span>
                  </div>

                  <div className={`timeline-step ${getStepIndex(activeOrder.status) > 2 ? "completed" : ""} ${activeOrder.status === "ready_for_pickup" ? "active" : ""}`}>
                    <div className="step-dot">🥡</div>
                    <span className="step-label">Ready</span>
                  </div>

                  <div className={`timeline-step ${getStepIndex(activeOrder.status) > 3 ? "completed" : ""} ${["accepted_by_driver", "picked_up", "out_for_delivery"].includes(activeOrder.status) ? "active" : ""}`}>
                    <div className="step-dot">🛵</div>
                    <span className="step-label">In Transit</span>
                  </div>

                  <div className={`timeline-step ${activeOrder.status === "delivered" ? "completed active" : ""}`}>
                    <div className="step-dot">🎉</div>
                    <span className="step-label">Delivered</span>
                  </div>
                </div>

                {/* Driver information */}
                {activeOrder.driverId && mockDrivers[activeOrder.driverId] && (
                  <div className="driver-info-box">
                    <div className="driver-avatar">👨‍✈️</div>
                    <div className="driver-details-text">
                      <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Your Delivery Partner</span>
                      <div className="driver-name">{mockDrivers[activeOrder.driverId].name}</div>
                      <div className="driver-phone">{mockDrivers[activeOrder.driverId].phone}</div>
                    </div>
                    <div>
                      <span className="badge badge-success" style={{ animation: "pulse-glow 1.5s infinite" }}>GPS Connected</span>
                    </div>
                  </div>
                )}

                {/* Real-time Map Simulation on Customer side too! */}
                {activeOrder.status !== "placed" && activeOrder.status !== "delivered" && (
                  <div style={{ marginTop: "2rem" }}>
                    <h4 style={{ fontSize: "1.1rem", marginBottom: "0.75rem" }}>🛰️ Real-Time GPS Tracking</h4>
                    <div className="mock-map" style={{ height: "240px" }}>
                      <div className="mock-map-grid"></div>
                      <div className="map-road" style={{ top: "30%", left: "10%", width: "80%", height: "8px" }}></div>
                      <div className="map-road" style={{ top: "70%", left: "10%", width: "80%", height: "8px" }}></div>
                      <div className="map-road" style={{ top: "10%", left: "30%", width: "8px", height: "80%" }}></div>
                      <div className="map-road" style={{ top: "10%", left: "70%", width: "8px", height: "80%" }}></div>

                      {/* Hotel location */}
                      <div className="map-marker map-marker-hotel" style={{ left: "30%", top: "30%" }}>🍳</div>
                      {/* Customer location */}
                      <div className="map-marker map-marker-customer" style={{ left: "70%", top: "70%" }}>🏠</div>
                      
                      {/* Driver location dot */}
                      {activeOrder.driverCoords ? (
                        <div 
                          className="map-marker map-marker-driver" 
                          style={{ 
                            left: `${activeOrder.driverCoords.x}%`, 
                            top: `${activeOrder.driverCoords.y}%` 
                          }}
                        >
                          🛵
                        </div>
                      ) : activeOrder.status === "ready_for_pickup" || activeOrder.status === "accepted_by_driver" ? (
                        <div className="map-marker map-marker-driver" style={{ left: "15%", top: "45%" }}>🛵</div>
                      ) : activeOrder.status === "picked_up" ? (
                        <div className="map-marker map-marker-driver" style={{ left: "30%", top: "30%" }}>🛵</div>
                      ) : null}
                    </div>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "block", marginTop: "5px", textAlign: "right" }}>
                      Values auto-sync in real-time when the driver moves the vehicle.
                    </span>
                  </div>
                )}

                {/* Items Summary list */}
                <div style={{ marginTop: "2.5rem", borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "1.5rem" }}>
                  <h4 style={{ fontSize: "1.1rem", marginBottom: "1rem" }}>Order Summary</h4>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    {activeOrder.items.map((it, idx) => (
                      <div key={idx} className="flex-between" style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>
                        <span>{it.qty}x {it.name}</span>
                        <span>${(it.price * it.qty).toFixed(2)}</span>
                      </div>
                    ))}
                    <div className="flex-between" style={{ fontSize: "0.9rem", color: "var(--text-muted)", marginTop: "0.5rem" }}>
                      <span>Delivery Fee</span>
                      <span>$2.99</span>
                    </div>
                    <div className="flex-between" style={{ fontSize: "0.9rem", color: "var(--text-muted)" }}>
                      <span>Taxes & Charges</span>
                      <span>$1.50</span>
                    </div>
                    <div className="flex-between" style={{ fontSize: "1.05rem", color: "#fff", fontWeight: 700, borderTop: "1px dashed rgba(255,255,255,0.1)", paddingTop: "0.75rem", marginTop: "0.5rem" }}>
                      <span>Total Paid</span>
                      <span style={{ color: "var(--color-customer)" }}>${activeOrder.total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

              </div>
            )}
          </div>
        )}

      </main>

      {/* Cart Sliding Panel overlay */}
      {isCartOpen && (
        <div className="modal-overlay" onClick={() => setIsCartOpen(false)}>
          <div className="cart-panel" onClick={(e) => e.stopPropagation()}>
            <div className="cart-header">
              <h3>🛒 Order Cart ({cartCount})</h3>
              <button className="cart-close-btn" onClick={() => setIsCartOpen(false)}>✕</button>
            </div>

            {cart.length === 0 ? (
              <div className="text-center" style={{ padding: "4rem 1rem", color: "var(--text-muted)" }}>
                <p style={{ fontSize: "3rem", marginBottom: "1rem" }}>🛒</p>
                <p>Your cart is empty. Add delicious items from the restaurant menu!</p>
              </div>
            ) : (
              <div className="cart-items">
                {cart.map(item => (
                  <div key={item.id} className="cart-item">
                    <div className="cart-item-info">
                      <span className="cart-item-name">{item.name}</span>
                      <span className="cart-item-price">${item.price.toFixed(2)}</span>
                    </div>
                    
                    <div className="cart-item-qty">
                      <button className="qty-btn" onClick={() => handleUpdateQty(item.id, -1)}>-</button>
                      <span className="qty-val">{item.qty}</span>
                      <button className="qty-btn" onClick={() => handleUpdateQty(item.id, 1)}>+</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {cart.length > 0 && (
              <div className="cart-footer">
                <div className="cart-total-row" style={{ color: "var(--text-secondary)", fontSize: "0.95rem", fontWeight: 500 }}>
                  <span>Subtotal</span>
                  <span>${cartSubtotal.toFixed(2)}</span>
                </div>
                <div className="cart-total-row" style={{ color: "var(--text-muted)", fontSize: "0.9rem", fontWeight: 500 }}>
                  <span>Delivery & Taxes</span>
                  <span>$4.49</span>
                </div>
                <div className="cart-total-row">
                  <span>Grand Total</span>
                  <span style={{ color: "var(--color-customer)" }}>${(cartSubtotal + 4.49).toFixed(2)}</span>
                </div>
                
                <button className="cart-checkout-btn" onClick={handleCheckout}>
                  Confirm & Place Order
                </button>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
export default ChildPortal;
