import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom"; 
import { ethers } from "ethers";
import { FaSearch, FaBox, FaUserTie, FaClipboardList } from "react-icons/fa";
import { CONTRACT_ADDRESS, ABI } from "../contract";
import "../styles/app.css";

const CONDITIONS = ["Excellent", "Good", "Fair", "Damaged"];
const STATUSES = ["Created", "InTransit", "Delivered"];

function Tracking() {
  const [searchId, setSearchId] = useState("");
  const [batch, setBatch] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const [searchParams] = useSearchParams();

  useEffect(() => {
    console.log("🚀 TRACKING V3 (BATCH) LOADED");
  }, []);

  const handleTrack = useCallback(async (idToTrack) => {
    if (!idToTrack) return;
    
    console.log("🔎 Starting Search for Batch ID:", idToTrack);
    setLoading(true);
    setBatch(null);
    setHistory([]);

    try {
      if (!window.ethereum) {
        alert("MetaMask not found!");
        setLoading(false);
        return;
      }

      const provider = new ethers.BrowserProvider(window.ethereum);
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);

      console.log("Fetching batch details...");
      const b = await contract.batches(idToTrack);
      
      if (b.id.toString() === "0" || !b.exists) {
        console.warn("❌ Batch ID not found on chain.");
        alert("Batch ID not found!");
        setLoading(false);
        return;
      }

      setBatch({
        id: b.id.toString(),
        name: b.name,
        sku: b.sku,
        quantity: b.quantity.toString(),
        condition: CONDITIONS[Number(b.condition)],
        status: STATUSES[Number(b.status)],
        isDelivered: Number(b.status) === 2
      });

      console.log("Fetching batch history...");
      const rawHistory = await contract.getBatchHistory(idToTrack);
      
      const formattedHistory = rawHistory.map((h) => ({
        timestamp: new Date(Number(h.timestamp) * 1000).toLocaleString(),
        handler: h.handler,
        action: STATUSES[Number(h.status)],
        condition: CONDITIONS[Number(h.condition)],
        notes: h.conditionNotes
      }));

      setHistory(formattedHistory);
      console.log("✅ Data Loaded Successfully");

    } catch (err) {
      console.error("🚨 Tracking Error:", err);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const urlId = searchParams.get("id");
    if (urlId) {
      setSearchId(urlId); 
      handleTrack(urlId);
    }
  }, [searchParams, handleTrack]);

  return (
    <div className="page-container">
      <h1 className="page-title">Global Batch Tracking</h1>

      <div className="search-bar-container">
        <input 
          type="number" 
          placeholder="Enter Batch ID..." 
          value={searchId}
          onChange={(e) => setSearchId(e.target.value)}
          className="search-input"
        />
        <button className="cyber-btn" onClick={() => handleTrack(searchId)} disabled={loading}>
          {loading ? "Scanning..." : <><FaSearch /> Trace Batch</>}
        </button>
      </div>

      {batch && (
        <div className="tracking-results">
          {/* Batch Card */}
          <div className="product-card" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
               <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                 <div className="card-icon"><FaBox /></div>
                 <div>
                   <h3 style={{ margin: 0 }}>{batch.name}</h3>
                   <p style={{ margin: 0, color: "#94a3b8" }}>Batch #{batch.id}</p>
                 </div>
               </div>
               <div className={`status-badge ${batch.isDelivered ? "sold" : "active"}`}>
                 {batch.status.toUpperCase()}
               </div>
            </div>
            
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", marginTop: "10px", padding: "10px", background: "rgba(0,0,0,0.3)", borderRadius: "8px" }}>
              <div>
                <span style={{ fontSize: "0.8rem", color: "#64748b" }}>SKU</span>
                <div style={{ fontWeight: "bold" }}>{batch.sku}</div>
              </div>
              <div>
                <span style={{ fontSize: "0.8rem", color: "#64748b" }}>Qty</span>
                <div style={{ fontWeight: "bold" }}>{batch.quantity}</div>
              </div>
              <div>
                <span style={{ fontSize: "0.8rem", color: "#64748b" }}>Current Condition</span>
                <div style={{ fontWeight: "bold", color: batch.condition === "Damaged" ? "#ef4444" : "#22c55e" }}>
                  {batch.condition}
                </div>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="timeline">
            {history.map((event, index) => (
              <div key={index} className="timeline-item">
                <div className="timeline-dot"></div>
                <div className="timeline-content">
                  <h4>
                    {event.action === "Created" && "📦 Manufactured"}
                    {event.action === "InTransit" && "🚚 In Transit"}
                    {event.action === "Delivered" && "✅ Delivered"}
                  </h4>
                  <p><FaUserTie /> {event.handler}</p>
                  
                  <div style={{ marginTop: "8px", padding: "8px", background: "rgba(255,255,255,0.05)", borderRadius: "6px", fontSize: "0.85rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", color: event.condition === "Damaged" ? "#fca5a5" : "#a7f3d0" }}>
                      <FaClipboardList /> Condition Logged: <strong>{event.condition}</strong>
                    </div>
                    {event.notes && (
                      <div style={{ color: "#cbd5e1", marginTop: "4px", fontStyle: "italic" }}>
                        "{event.notes}"
                      </div>
                    )}
                  </div>

                  <span className="time-stamp">{event.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default Tracking;