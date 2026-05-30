import React, { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import toast from "react-hot-toast";
import { 
  FaCheckCircle, FaExclamationTriangle, FaTimesCircle, FaClock, 
  FaClipboardCheck, FaSearch, FaCubes, FaUserTie, FaLink 
} from "react-icons/fa";
import { CONTRACT_ADDRESS, ABI } from "../contract";
import "../styles/app.css";

const STATUSES = [
  "Created", "Packed", "Picked Up", "In Transit", "Delayed", 
  "Held For Inspection", "Delivered", "Returned", "Lost", "Damaged"
];
const CONDITIONS = ["Excellent", "Good", "Fair", "Damaged"];
const VERIFICATION_STATUSES = ["Pending", "Verified", "Rejected", "Suspicious"];

function AuditorDashboard() {
  const [shipments, setShipments] = useState([]);
  const [stats, setStats] = useState({ pending: 0, verified: 0, rejected: 0, suspicious: 0 });
  const [selectedShipment, setSelectedShipment] = useState(null);
  
  // Modal Form State
  const [evidenceHash, setEvidenceHash] = useState("");
  const [notes, setNotes] = useState("");
  const [verifyStatus, setVerifyStatus] = useState("1"); // Default to Verified (1)
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchShipments = useCallback(async () => {
    try {
      if (!window.ethereum) return;
      const provider = new ethers.BrowserProvider(window.ethereum);
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);

      const count = await contract.shipmentCount();
      let fetchedShipments = [];
      let pending = 0, verified = 0, rejected = 0, suspicious = 0;

      for (let i = 1; i <= count; i++) {
        const s = await contract.shipments(i);
        if (s.exists) {
          const vStatusNum = Number(await contract.shipmentVerificationStatus(i));
          
          if (vStatusNum === 0) pending++;
          if (vStatusNum === 1) verified++;
          if (vStatusNum === 2) rejected++;
          if (vStatusNum === 3) suspicious++;

          fetchedShipments.push({
            id: s.id.toString(),
            origin: s.origin,
            destination: s.destination,
            currentOwner: s.currentOwner,
            status: STATUSES[Number(s.status)],
            condition: CONDITIONS[Number(s.condition)],
            verificationStatus: VERIFICATION_STATUSES[vStatusNum],
            vStatusNum: vStatusNum
          });
        }
      }

      setShipments(fetchedShipments.reverse()); // Newest first
      setStats({ pending, verified, rejected, suspicious });
    } catch (err) {
      console.error("Error fetching shipments:", err);
    }
  }, []);

  useEffect(() => {
    fetchShipments();
  }, [fetchShipments]);

  const openReviewModal = async (shipment) => {
    // Fetch deeper details for the modal
    const provider = new ethers.BrowserProvider(window.ethereum);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);
    
    const nestedBatches = await contract.getShipmentBatches(shipment.id);
    const filter = contract.filters.ShipmentUpdate(shipment.id);
    const eventLogs = await contract.queryFilter(filter);
    const audits = await contract.getShipmentAudits(shipment.id);

    setSelectedShipment({
      ...shipment,
      batches: nestedBatches.map(b => ({
        id: b.id.toString(),
        name: b.name,
        sku: b.sku,
        qty: b.quantity.toString()
      })),
      history: eventLogs.map(log => {
        const args = log.args;
        return {
          handler: args.handler,
          action: STATUSES[Number(args.status)],
          condition: CONDITIONS[Number(args.condition)],
          notes: args.notes,
          timestamp: new Date(Number(args.timestamp) * 1000).toLocaleString()
        };
      }),
      audits: audits.map(a => ({
        auditor: a.auditor,
        status: VERIFICATION_STATUSES[Number(a.status)],
        evidence: a.evidenceHash,
        notes: a.notes,
        timestamp: new Date(Number(a.timestamp) * 1000).toLocaleString()
      }))
    });

    setEvidenceHash("");
    setNotes("");
    setVerifyStatus("1"); // Verified
  };

  const submitAudit = async () => {
    if (!selectedShipment || !evidenceHash || !notes) {
      toast.error("Evidence Hash and Notes are required");
      return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading("Submitting Verification to Blockchain...");

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

      const tx = await contract.auditShipment(
        selectedShipment.id,
        verifyStatus,
        evidenceHash,
        notes
      );
      
      await tx.wait();
      toast.success("Shipment Audited Successfully!", { id: toastId });
      
      setSelectedShipment(null); // Close modal
      fetchShipments(); // Refresh queue
    } catch (err) {
      console.error(err);
      toast.error("Failed to submit audit", { id: toastId });
    }
    setIsSubmitting(false);
  };

  const getStatusColor = (status) => {
    switch(status) {
      case "Verified": return "#22c55e";
      case "Rejected": return "#ef4444";
      case "Suspicious": return "#f59e0b";
      default: return "#64748b"; // Pending
    }
  };

  return (
    <div className="page-container">
      <h1 className="page-title"><FaClipboardCheck /> Auditor Command Center</h1>

      {/* Analytics Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "20px", marginBottom: "30px" }}>
        <div style={{ background: "rgba(15, 23, 42, 0.8)", padding: "20px", borderRadius: "12px", border: "1px solid #334155", textAlign: "center" }}>
          <FaClock style={{ fontSize: "2rem", color: "#94a3b8", marginBottom: "10px" }} />
          <h3>{stats.pending}</h3>
          <p style={{ color: "#64748b" }}>Pending Audits</p>
        </div>
        <div style={{ background: "rgba(34, 197, 94, 0.1)", padding: "20px", borderRadius: "12px", border: "1px solid rgba(34, 197, 94, 0.3)", textAlign: "center" }}>
          <FaCheckCircle style={{ fontSize: "2rem", color: "#22c55e", marginBottom: "10px" }} />
          <h3>{stats.verified}</h3>
          <p style={{ color: "#22c55e" }}>Verified</p>
        </div>
        <div style={{ background: "rgba(239, 68, 68, 0.1)", padding: "20px", borderRadius: "12px", border: "1px solid rgba(239, 68, 68, 0.3)", textAlign: "center" }}>
          <FaTimesCircle style={{ fontSize: "2rem", color: "#ef4444", marginBottom: "10px" }} />
          <h3>{stats.rejected}</h3>
          <p style={{ color: "#ef4444" }}>Rejected</p>
        </div>
        <div style={{ background: "rgba(245, 158, 11, 0.1)", padding: "20px", borderRadius: "12px", border: "1px solid rgba(245, 158, 11, 0.3)", textAlign: "center" }}>
          <FaExclamationTriangle style={{ fontSize: "2rem", color: "#f59e0b", marginBottom: "10px" }} />
          <h3>{stats.suspicious}</h3>
          <p style={{ color: "#f59e0b" }}>Suspicious Alerts</p>
        </div>
      </div>

      {/* Verification Queue */}
      <h2 style={{ borderBottom: "1px solid #334155", paddingBottom: "10px", marginBottom: "20px" }}>Verification Queue</h2>
      
      <div style={{ background: "rgba(0,0,0,0.3)", borderRadius: "12px", border: "1px solid #334155", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "rgba(15, 23, 42, 0.9)", textAlign: "left" }}>
              <th style={{ padding: "15px", color: "#94a3b8" }}>Shipment ID</th>
              <th style={{ padding: "15px", color: "#94a3b8" }}>Current Owner</th>
              <th style={{ padding: "15px", color: "#94a3b8" }}>Logistics Status</th>
              <th style={{ padding: "15px", color: "#94a3b8" }}>Condition</th>
              <th style={{ padding: "15px", color: "#94a3b8" }}>Audit Status</th>
              <th style={{ padding: "15px", color: "#94a3b8" }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {shipments.map(s => (
              <tr key={s.id} style={{ borderTop: "1px solid #334155" }}>
                <td style={{ padding: "15px", fontWeight: "bold" }}>#{s.id}</td>
                <td style={{ padding: "15px", fontFamily: "monospace", color: "#38bdf8" }}>{s.currentOwner.substring(0,6)}...{s.currentOwner.substring(38)}</td>
                <td style={{ padding: "15px" }}>{s.status}</td>
                <td style={{ padding: "15px", color: s.condition === "Damaged" ? "#ef4444" : "#cbd5e1" }}>{s.condition}</td>
                <td style={{ padding: "15px", fontWeight: "bold", color: getStatusColor(s.verificationStatus) }}>
                  {s.verificationStatus}
                </td>
                <td style={{ padding: "15px" }}>
                  <button onClick={() => openReviewModal(s)} style={{ padding: "8px 16px", background: "#3b82f6", color: "white", border: "none", borderRadius: "6px", cursor: "pointer" }}>
                    <FaSearch /> Review
                  </button>
                </td>
              </tr>
            ))}
            {shipments.length === 0 && (
              <tr>
                <td colSpan="6" style={{ padding: "30px", textAlign: "center", color: "#64748b" }}>No shipments in queue.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Review Modal */}
      {selectedShipment && (
        <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", background: "rgba(0,0,0,0.8)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 100 }}>
          <div style={{ background: "#0f172a", width: "90%", maxWidth: "1000px", maxHeight: "90vh", borderRadius: "12px", border: "1px solid #3b82f6", display: "flex", flexDirection: "column", overflow: "hidden" }}>
            
            <div style={{ padding: "20px", borderBottom: "1px solid #334155", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#1e293b" }}>
              <h2 style={{ margin: 0 }}>Review Shipment #{selectedShipment.id}</h2>
              <button 
                onClick={() => setSelectedShipment(null)} 
                style={{ 
                  background: "transparent", border: "none", color: "#ef4444", 
                  fontSize: "1.8rem", cursor: "pointer", padding: 0, 
                  lineHeight: "1", display: "flex", alignItems: "center", justifyContent: "center",
                  width: "40px", height: "40px", marginTop: "0" // Override global button styles
                }}
              >
                &times;
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: "20px", overflowY: "auto", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
              
              {/* Left Column: Details & Timeline */}
              <div>
                <div style={{ background: "rgba(255,255,255,0.05)", padding: "15px", borderRadius: "8px", marginBottom: "20px" }}>
                  <h3 style={{ marginTop: 0, color: "#38bdf8" }}><FaCubes /> Shipment Contents ({selectedShipment.batches.length} Batches)</h3>
                  {selectedShipment.batches.map(b => (
                    <div key={b.id} style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #334155", padding: "5px 0" }}>
                      <span>{b.name} (SKU: {b.sku})</span>
                      <span>Qty: {b.qty}</span>
                    </div>
                  ))}
                </div>

                <div style={{ background: "rgba(255,255,255,0.05)", padding: "15px", borderRadius: "8px" }}>
                  <h3 style={{ marginTop: 0, color: "#38bdf8" }}><FaUserTie /> Chain of Custody</h3>
                  <div className="timeline" style={{ marginTop: "15px", padding: 0 }}>
                    {selectedShipment.history.map((event, idx) => (
                      <div key={idx} className="timeline-item" style={{ paddingLeft: "30px", paddingBottom: "15px" }}>
                        <div className="timeline-dot" style={{ left: 0 }}></div>
                        <div className="timeline-content" style={{ background: "rgba(0,0,0,0.4)" }}>
                          <h4 style={{ margin: "0 0 5px 0" }}>{event.action}</h4>
                          <p style={{ margin: 0, fontSize: "0.85rem", color: "#94a3b8", fontFamily: "monospace" }}>{event.handler}</p>
                          <div style={{ fontSize: "0.8rem", color: event.condition === "Damaged" ? "#fca5a5" : "#a7f3d0", marginTop: "5px" }}>
                            Condition: {event.condition}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Audit Panel */}
              <div>
                <div style={{ background: "rgba(59, 130, 246, 0.1)", border: "1px solid #3b82f6", padding: "20px", borderRadius: "8px" }}>
                  <h3 style={{ marginTop: 0, color: "#60a5fa" }}>Execute Verification</h3>
                  
                  <div style={{ marginBottom: "15px" }}>
                    <label style={{ display: "block", marginBottom: "8px", color: "#cbd5e1" }}>Evidence Hash / Document URL <FaLink/></label>
                    <input 
                      type="text" 
                      placeholder="IPFS CID or Document Link"
                      value={evidenceHash}
                      onChange={(e) => setEvidenceHash(e.target.value)}
                      style={{ width: "100%", padding: "12px", borderRadius: "6px", background: "#0f172a", border: "1px solid #3b82f6", color: "white", boxSizing: "border-box" }}
                    />
                  </div>

                  <div style={{ marginBottom: "15px" }}>
                    <label style={{ display: "block", marginBottom: "8px", color: "#cbd5e1" }}>Audit Findings / Notes</label>
                    <textarea 
                      rows="4"
                      placeholder="Describe the condition, compliance issues, or fraud flags..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      style={{ width: "100%", padding: "12px", borderRadius: "6px", background: "#0f172a", border: "1px solid #3b82f6", color: "white", boxSizing: "border-box" }}
                    />
                  </div>

                  <div style={{ marginBottom: "20px" }}>
                    <label style={{ display: "block", marginBottom: "8px", color: "#cbd5e1" }}>Final Verdict</label>
                    <select 
                      value={verifyStatus}
                      onChange={(e) => setVerifyStatus(e.target.value)}
                      style={{ width: "100%", padding: "12px", borderRadius: "6px", background: "#0f172a", border: "1px solid #3b82f6", color: "white", boxSizing: "border-box" }}
                    >
                      <option value="1">✅ Verify & Approve</option>
                      <option value="2">❌ Reject (Non-Compliant)</option>
                      <option value="3">⚠️ Flag Suspicious (Fraud Risk)</option>
                    </select>
                  </div>

                  <button 
                    onClick={submitAudit} 
                    disabled={isSubmitting}
                    style={{ width: "100%", padding: "15px", background: verifyStatus === "1" ? "#22c55e" : verifyStatus === "2" ? "#ef4444" : "#f59e0b", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "bold", fontSize: "1.1rem" }}
                  >
                    {isSubmitting ? "Submitting to Blockchain..." : "SUBMIT AUDIT TO CHAIN"}
                  </button>
                </div>
                
                {/* Past Audits Section */}
                {selectedShipment.audits.length > 0 && (
                  <div style={{ marginTop: "20px", background: "rgba(255,255,255,0.05)", padding: "15px", borderRadius: "8px" }}>
                    <h3 style={{ marginTop: 0, color: "#94a3b8" }}>Previous Audit Logs</h3>
                    <div style={{ maxHeight: "200px", overflowY: "auto" }}>
                      {selectedShipment.audits.map((a, idx) => (
                        <div key={idx} style={{ padding: "10px", borderBottom: "1px solid #334155", fontSize: "0.85rem" }}>
                          <strong style={{ color: getStatusColor(a.status) }}>{a.status}</strong> - {a.timestamp}
                          <div style={{ color: "#94a3b8", fontFamily: "monospace", marginTop: "4px" }}>By: {a.auditor.substring(0,8)}...</div>
                          <div style={{ marginTop: "4px", fontStyle: "italic", color: "#cbd5e1" }}>"{a.notes}"</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default AuditorDashboard;
