import React from "react";

export function Lobby({ setPortal }) {
  const openInNewTab = (path) => {
    window.open(window.location.origin + path, "_blank");
  };

  return (
    <div className="lobby-container">
      <header style={{ marginBottom: "3rem" }}>
        <h1 className="lobby-logo">ANTIGRAVITY FOODS</h1>
        <p className="lobby-subtitle">
          An interactive multi-portal system showing live synchronization between a
          parent management portal and a child customer ordering portal.
        </p>
      </header>

      <div className="lobby-grid">
        {/* Parent Portal Card */}
        <div className="glass-card lobby-card parent">
          <div className="lobby-card-icon">🏢</div>
          <h2>Parent Portal</h2>
          <p>
            The backend control center. Consists of the <strong>Hotel Partner Dashboard</strong> (manage menu items, accept/prepare orders) and the <strong>Delivery Partner Dashboard</strong> (accept and complete deliveries).
          </p>
          <div style={{ display: "flex", gap: "1rem", width: "100%" }}>
            <button className="lobby-btn" onClick={() => setPortal("parent")}>
              Enter Portal
            </button>
            <button 
              className="btn btn-secondary" 
              onClick={() => openInNewTab("?portal=parent")}
              style={{ padding: "1rem", borderRadius: "12px", display: "flex", alignItems: "center" }}
              title="Open in new tab for side-by-side simulation"
            >
              ↗
            </button>
          </div>
        </div>

        {/* Child Portal Card */}
        <div className="glass-card lobby-card child">
          <div className="lobby-card-icon">🛵</div>
          <h2>Child Portal</h2>
          <p>
            The customer-facing application. Browse registered hotels, view dynamic menus, add food items to cart, place orders, and track deliveries with live status updates.
          </p>
          <div style={{ display: "flex", gap: "1rem", width: "100%" }}>
            <button className="lobby-btn" onClick={() => setPortal("child")}>
              Enter Portal
            </button>
            <button 
              className="btn btn-secondary" 
              onClick={() => openInNewTab("?portal=child")}
              style={{ padding: "1rem", borderRadius: "12px", display: "flex", alignItems: "center" }}
              title="Open in new tab for side-by-side simulation"
            >
              ↗
            </button>
          </div>
        </div>
      </div>

      <div className="glass-card" style={{ padding: "1.5rem 2rem", maxWidth: "800px", margin: "2rem auto 0 auto", textAlign: "left" }}>
        <h3 style={{ fontSize: "1.1rem", marginBottom: "0.5rem", color: "#fff", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          💡 Tip for Real-Time Simulation
        </h3>
        <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", lineHeight: "1.5" }}>
          For the best experience, open the <strong>Parent Portal</strong> and <strong>Child Portal</strong> in separate browser tabs side-by-side. 
          When you add menu items in the Hotel Portal, they immediately appear in the Child Portal. When you place an order, the Hotel Portal will alert you in real-time!
        </p>
      </div>
    </div>
  );
}
export default Lobby;
