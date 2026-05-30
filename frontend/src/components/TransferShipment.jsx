import { useState } from "react";
import { ethers } from "ethers";
import toast from "react-hot-toast"; 
import { FaShippingFast, FaPaperPlane, FaReceipt, FaExchangeAlt, FaUserTag, FaFileContract } from "react-icons/fa";
import { CONTRACT_ADDRESS, ABI } from "../contract";
import { playSuccess, playError } from "../utils/audio";

function TransferShipment({ onSuccess }) {
  const [shipmentId, setShipmentId] = useState("");
  const [to, setTo] = useState("");
  
  // New Expanded Variables based on Hybrid Architecture
  const [status, setStatus] = useState("3"); // Default to 'InTransit' (Enum 3)
  const [condition, setCondition] = useState("0");
  const [conditionNotes, setConditionNotes] = useState("");
  const [complianceHash, setComplianceHash] = useState("");
  
  const [isTransferring, setIsTransferring] = useState(false);
  const [lastTransfer, setLastTransfer] = useState(null); 

  async function transfer() {
    console.log("--- START: Transfer Shipment Process ---");
    toast("Validating parameters...", { icon: "ℹ️" });

    if (!shipmentId || !to) {
      toast.error("Shipment ID and Receiver Address are required");
      return;
    }

    if (isNaN(shipmentId) || Number(shipmentId) <= 0) {
      toast.error("Shipment ID must be a valid number");
      return;
    }

    if (!ethers.isAddress(to)) {
      toast.error("Invalid receiver address");
      return;
    }

    setIsTransferring(true);
    const toastId = toast.loading("Connecting to Network...");

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const userAddress = await signer.getAddress();
      
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

      try {
        const shipment = await contract.shipments(shipmentId);
        if (shipment.currentOwner.toLowerCase() !== userAddress.toLowerCase()) {
          toast.error("You do not own this shipment!", { id: toastId });
          setIsTransferring(false);
          return;
        }
      } catch (e) {
        console.warn("Could not fetch shipment details prior to execution.");
      }

      toast.loading("Awaiting wallet confirmation...", { id: toastId });
      
      // New Contract Signature: shipmentId, to, newStatus, currentCondition, currentNotes, updatedComplianceHash
      const tx = await contract.transferShipment(
        shipmentId, 
        to, 
        Number(status),
        Number(condition), 
        conditionNotes,
        complianceHash // This is the IPFS hybrid moat feature
      );
      
      toast.loading("Transaction sent! Waiting for confirmation...", { id: toastId });
      await tx.wait(); 

      playSuccess();
      toast.success("Shipment Transferred Successfully!", { id: toastId });
      
      setLastTransfer({
        id: shipmentId,
        to: to,
        hash: tx.hash
      });

      // Reset form
      setShipmentId(""); setTo(""); setConditionNotes(""); setCondition("0"); setStatus("3"); setComplianceHash("");
      
      if (onSuccess) onSuccess();

    } catch (err) {
      console.error(err);
      playError();
      toast.error("Transfer failed. See console.", { id: toastId });
    } finally {
      setIsTransferring(false);
    }
  }

  return (
    <div>
      <div className="section-header action-header" style={{ marginBottom: "20px" }}>
         <FaShippingFast /> Logistics Hub
      </div>

      <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "20px", borderRadius: "12px", border: "1px solid #334155" }}>
        <h4 style={{ color: "#94a3b8", marginTop: 0 }}>Transfer Shipment</h4>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          
          <div className="input-group" style={{ marginBottom: 0 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <FaReceipt style={{ position: 'absolute', top: '12px', left: '12px', color: '#64748b' }} />
              <input
                placeholder="Shipment ID"
                value={shipmentId}
                onChange={(e) => setShipmentId(e.target.value)}
                disabled={isTransferring}
                style={{ paddingLeft: '36px', marginBottom: 0, width: "100%" }}
              />
            </div>
          </div>

          <div className="input-group" style={{ marginBottom: 0 }}>
             <div style={{ position: 'relative', flex: 1 }}>
              <FaUserTag style={{ position: 'absolute', top: '12px', left: '12px', color: '#64748b' }} />
              <input
                placeholder="Receiver Address (0x...)"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                disabled={isTransferring}
                style={{ paddingLeft: '36px', marginBottom: 0, width: "100%" }}
              />
            </div>
          </div>

          <h5 style={{ color: "#64748b", margin: "10px 0 0 0" }}>Update Logistics Status:</h5>
          <div style={{ display: "grid", gridTemplateColumns: "130px 1fr", gap: "10px", width: "100%" }}>
            <select 
                value={status} 
                onChange={(e) => setStatus(e.target.value)}
                disabled={isTransferring}
                style={{ padding: "10px", borderRadius: "6px", background: "#1e293b", color: "#fff", border: "1px solid #475569", width: "100%" }}
            >
                <option value="2">Picked Up</option>
                <option value="3">In Transit</option>
                <option value="4">Delayed</option>
                <option value="5">Inspection</option>
                <option value="6">Delivered</option>
                <option value="7">Returned</option>
                <option value="9">Damaged</option>
            </select>
            <div style={{ position: 'relative', flex: 1 }}>
              <FaFileContract style={{ position: 'absolute', top: '12px', left: '12px', color: '#64748b' }} />
              <input
                placeholder="New Compliance Hash (Optional)"
                value={complianceHash}
                onChange={(e) => setComplianceHash(e.target.value)}
                disabled={isTransferring}
                style={{ paddingLeft: '36px', paddingRight: '10px', paddingTop: '10px', paddingBottom: '10px', borderRadius: "6px", width: "100%", border: "1px solid #334155", background: "#1e293b", color: "#fff", boxSizing: "border-box" }}
              />
            </div>
          </div>

          <h5 style={{ color: "#64748b", margin: "10px 0 0 0" }}>Assess Condition Before Handoff:</h5>
          <div style={{ display: "grid", gridTemplateColumns: "130px 1fr", gap: "10px", width: "100%" }}>
            <select 
                value={condition} 
                onChange={(e) => setCondition(e.target.value)}
                disabled={isTransferring}
                style={{ padding: "10px", borderRadius: "6px", background: "#1e293b", color: "#fff", border: "1px solid #475569", width: "100%" }}
            >
                <option value="0">Excellent</option>
                <option value="1">Good</option>
                <option value="2">Fair</option>
                <option value="3">Damaged</option>
            </select>
            <input
              placeholder="Notes (e.g. Water damage on pallet)"
              value={conditionNotes}
              onChange={(e) => setConditionNotes(e.target.value)}
              disabled={isTransferring}
              style={{ padding: "10px", borderRadius: "6px", width: "100%", border: "1px solid #334155", background: "#1e293b", color: "#fff", boxSizing: "border-box" }}
            />
          </div>

          <button 
            onClick={transfer} 
            disabled={isTransferring}
            style={{ marginTop: '10px', background: isTransferring ? "#475569" : "#3b82f6", display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', padding: "12px", borderRadius: "6px", color: "white", cursor: "pointer" }}
          >
             {isTransferring ? "Processing..." : <><FaPaperPlane /> Transfer Shipment</>}
          </button>
        </div>
      </div>

      {lastTransfer && (
        <div style={{ marginTop: "20px", animation: "fadeIn 0.5s ease-out" }}>
          <div className="section-header" style={{ color: "#3b82f6", fontSize: "0.9rem" }}>
            <FaExchangeAlt /> Transfer Receipt
          </div>
          
          <div style={{ background: "linear-gradient(145deg, #1e3a8a 0%, #172554 100%)", border: "1px solid #3b82f6", borderRadius: "12px", padding: "16px", position: "relative", overflow: "hidden" }}>
             <FaShippingFast style={{ position: "absolute", right: "-10px", bottom: "-20px", fontSize: "100px", opacity: "0.1", color: "#fff" }} />

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <span style={{ color: "#93c5fd", fontSize: "0.9rem", textTransform: "uppercase" }}>Shipment ID</span>
              <span style={{ background: "rgba(0,0,0,0.3)", padding: "4px 8px", borderRadius: "4px", color: "#fff", fontFamily: "monospace" }}>#{lastTransfer.id}</span>
            </div>

            <div style={{ marginBottom: "8px" }}>
               <span style={{ color: "#93c5fd", fontSize: "0.8rem" }}>Sent To:</span><br/>
               <span style={{ color: "#fff", fontFamily: "monospace", wordBreak: "break-all", fontSize: "0.9rem" }}>{lastTransfer.to}</span>
            </div>

            <div style={{ fontSize: "0.8rem", color: "#60a5fa", wordBreak: "break-all" }}>
              Tx: {lastTransfer.hash.slice(0, 20)}...
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TransferShipment;