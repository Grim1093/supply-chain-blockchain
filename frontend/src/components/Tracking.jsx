import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom"; 
import { ethers } from "ethers";
import { FaSearch, FaBox, FaUserTie, FaClipboardList, FaTruckLoading, FaMapMarkerAlt, FaCubes, FaHashtag } from "react-icons/fa";
import { CONTRACT_ADDRESS, ABI } from "../contract";
import "../styles/app.css";

const CONDITIONS = ["Excellent", "Good", "Fair", "Damaged"];
const STATUSES = [
  "Created", "Packed", "Picked Up", "In Transit", "Delayed", 
  "Held For Inspection", "Delivered", "Returned", "Lost", "Damaged"
];
const VERIFICATION_STATUSES = ["Pending", "Verified", "Rejected", "Suspicious"];

function Tracking() {
  const [searchId, setSearchId] = useState("");
  const [shipment, setShipment] = useState(null);
  const [batches, setBatches] = useState([]);
  const [history, setHistory] = useState([]);
  const [audits, setAudits] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const [searchParams] = useSearchParams();

  useEffect(() => {
    console.log("🚀 TRACKING V4 (SHIPMENT) LOADED");
  }, []);

  const handleTrack = useCallback(async (idToTrack) => {
    if (!idToTrack) return;
    
    console.log("🔎 Starting Search for Shipment ID:", idToTrack);
    setLoading(true);
    setShipment(null);
    setBatches([]);
    setHistory([]);
    setAudits([]);

    try {
      if (!window.ethereum) {
        alert("MetaMask not found!");
        setLoading(false);
        return;
      }

      const provider = new ethers.BrowserProvider(window.ethereum);
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);

      console.log("Fetching shipment details...");
      const s = await contract.shipments(idToTrack);
      
      if (s.id.toString() === "0" || !s.exists) {
        console.warn("❌ Shipment ID not found on chain.");
        alert("Shipment ID not found!");
        setLoading(false);
        return;
      }

      const vStatusNum = Number(await contract.shipmentVerificationStatus(idToTrack));

      setShipment({
        id: s.id.toString(),
        origin: s.origin,
        destination: s.destination,
        transportMode: s.transportMode,
        eta: new Date(Number(s.etaTimestamp) * 1000).toLocaleString(),
        condition: CONDITIONS[Number(s.condition)],
        status: STATUSES[Number(s.status)],
        isDelivered: Number(s.status) === 6, // 6 is Delivered
        verificationStatus: VERIFICATION_STATUSES[vStatusNum],
        verificationColor: vStatusNum === 1 ? "#22c55e" : vStatusNum === 2 ? "#ef4444" : vStatusNum === 3 ? "#f59e0b" : "#64748b"
      });

      console.log("Fetching nested batches...");
      const nestedBatches = await contract.getShipmentBatches(idToTrack);
      setBatches(nestedBatches.map(b => ({
        id: b.id.toString(),
        name: b.name,
        sku: b.sku,
        quantity: b.quantity.toString()
      })));

      console.log("Fetching shipment history from events...");
      const filter = contract.filters.ShipmentUpdate(idToTrack);
      const eventLogs = await contract.queryFilter(filter);
      
      const formattedHistory = eventLogs.map((log) => {
        const args = log.args;
        return {
          timestamp: new Date(Number(args.timestamp) * 1000).toLocaleString(),
          handler: args.handler,
          action: STATUSES[Number(args.status)],
          condition: CONDITIONS[Number(args.condition)],
          notes: args.notes
        };
      });

      setHistory(formattedHistory);

      console.log("Fetching audit history...");
      const rawAudits = await contract.getShipmentAudits(idToTrack);
      setAudits(rawAudits.map(a => ({
        timestamp: new Date(Number(a.timestamp) * 1000).toLocaleString(),
        auditor: a.auditor,
        status: VERIFICATION_STATUSES[Number(a.status)],
        notes: a.notes
      })));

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
      <h1 className="page-title">Global Shipment Tracking</h1>

      <div className="search-bar-container">
        <input 
          type="number" 
          placeholder="Enter Shipment ID..." 
          value={searchId}
          onChange={(e) => setSearchId(e.target.value)}
          className="search-input"
        />
        <button className="cyber-btn" onClick={() => handleTrack(searchId)} disabled={loading}>
          {loading ? "Scanning..." : <><FaSearch /> Trace Shipment</>}
        </button>
      </div>

      {shipment && (
        <div className="tracking-results">
          {/* Shipment Card */}
          <div className="product-card" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
               <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                 <div className="card-icon"><FaTruckLoading /></div>
                 <div>
                   <h3 style={{ margin: 0 }}>Bound for {shipment.destination}</h3>
                   <p style={{ margin: 0, color: "#94a3b8" }}>Shipment #{shipment.id} | Origin: {shipment.origin}</p>
                 </div>
               </div>
               <div className={`status-badge ${shipment.isDelivered ? "sold" : "active"}`}>
                 {shipment.status.toUpperCase()}
               </div>
            </div>
            
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "10px", marginTop: "10px", padding: "10px", background: "rgba(0,0,0,0.3)", borderRadius: "8px" }}>
              <div>
                <span style={{ fontSize: "0.8rem", color: "#64748b" }}>Transport</span>
                <div style={{ fontWeight: "bold" }}>{shipment.transportMode}</div>
              </div>
              <div>
                <span style={{ fontSize: "0.8rem", color: "#64748b" }}>ETA</span>
                <div style={{ fontWeight: "bold" }}>{shipment.eta}</div>
              </div>
              <div>
                <span style={{ fontSize: "0.8rem", color: "#64748b" }}>Current Condition</span>
                <div style={{ fontWeight: "bold", color: shipment.condition === "Damaged" ? "#ef4444" : "#22c55e" }}>
                  {shipment.condition}
                </div>
              </div>
              <div>
                <span style={{ fontSize: "0.8rem", color: "#64748b" }}>Audit Status</span>
                <div style={{ fontWeight: "bold", color: shipment.verificationColor }}>
                  {shipment.verificationStatus}
                </div>
              </div>
            </div>

            {/* Nested Batches in Tracking */}
            {batches.length > 0 && (
              <div style={{ marginTop: "10px", padding: "15px", background: "rgba(15, 23, 42, 0.6)", borderRadius: "8px", border: "1px solid #334155" }}>
                <div style={{ fontSize: "0.9rem", color: "#38bdf8", marginBottom: "10px", display: "flex", alignItems: "center", gap: "6px" }}>
                  <FaCubes /> Contains {batches.length} Batch(es):
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {batches.map(b => (
                    <div key={b.id} style={{ fontSize: "0.85rem", color: "#cbd5e1", display: "flex", justifyContent: "space-between", padding: "6px", background: "rgba(0,0,0,0.4)", borderRadius: "4px" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: "6px" }}><FaHashtag style={{ color: "#64748b" }}/> Batch {b.id}: {b.name}</span>
                      <span>SKU: {b.sku} | Qty: {b.quantity}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

          {/* Timeline */}
          <div style={{ marginTop: "20px" }}>
            <h3>Logistics Timeline</h3>
            <div className="timeline">
              {history.map((event, index) => (
                <div key={index} className="timeline-item">
                  <div className="timeline-dot"></div>
                  <div className="timeline-content">
                    <h4>
                      {event.action}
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

          {/* Audits Timeline */}
          {audits.length > 0 && (
            <div style={{ marginTop: "20px" }}>
              <h3 style={{ color: "#38bdf8" }}>Audit & Compliance Reports</h3>
              <div className="timeline">
                {audits.map((audit, index) => (
                  <div key={index} className="timeline-item">
                    <div className="timeline-dot" style={{ background: audit.status === "Verified" ? "#22c55e" : audit.status === "Rejected" ? "#ef4444" : "#f59e0b" }}></div>
                    <div className="timeline-content" style={{ borderColor: audit.status === "Verified" ? "#22c55e" : audit.status === "Rejected" ? "#ef4444" : "#f59e0b" }}>
                      <h4 style={{ color: audit.status === "Verified" ? "#22c55e" : audit.status === "Rejected" ? "#ef4444" : "#f59e0b" }}>
                        {audit.status.toUpperCase()}
                      </h4>
                      <p><FaUserTie /> Auditor: {audit.auditor}</p>
                      
                      <div style={{ marginTop: "8px", padding: "8px", background: "rgba(255,255,255,0.05)", borderRadius: "6px", fontSize: "0.85rem" }}>
                        <div style={{ color: "#cbd5e1", fontStyle: "italic" }}>
                          "{audit.notes}"
                        </div>
                      </div>

                      <span className="time-stamp">{audit.timestamp}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Tracking;