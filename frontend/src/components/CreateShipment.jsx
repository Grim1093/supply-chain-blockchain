import { useState } from "react";
import { ethers } from "ethers";
import toast from "react-hot-toast";
import { FaTruckLoading, FaPlus, FaLink, FaClipboardCheck, FaMapMarkerAlt } from "react-icons/fa"; 
import { CONTRACT_ADDRESS, ABI } from "../contract";
import { playSuccess, playError } from "../utils/audio";

function CreateShipment({ onSuccess }) {
  const [batchIds, setBatchIds] = useState("");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [transportMode, setTransportMode] = useState("Ground");
  const [etaDate, setEtaDate] = useState("");
  const [manifestHash, setManifestHash] = useState("");
  const [complianceHash, setComplianceHash] = useState("");
  const [condition, setCondition] = useState("0");
  const [conditionNotes, setConditionNotes] = useState("");
  
  const [lastCreated, setLastCreated] = useState(null);
  const [isCreating, setIsCreating] = useState(false);

  async function create() {
    console.log("--- START: Pack Shipment Process ---");
    toast("Validating shipment parameters...", { icon: "ℹ️" });

    if (!batchIds || !origin || !destination || !etaDate || !manifestHash) {
      toast.error("Required fields missing (Batches, Origin, Dest, ETA, Manifest)");
      return;
    }

    // Convert comma-separated string to array of numbers
    const batchArray = batchIds.split(',').map(id => Number(id.trim())).filter(id => !isNaN(id) && id > 0);
    
    if (batchArray.length === 0) {
      toast.error("Please provide valid Batch IDs (e.g., 1, 2, 3)");
      return;
    }

    const etaTimestamp = Math.floor(new Date(etaDate).getTime() / 1000);

    setIsCreating(true);
    const toastId = toast.loading("Connecting to blockchain...");

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

      toast.loading("Awaiting wallet confirmation...", { id: toastId });
      
      const tx = await contract.createShipment(
        batchArray,
        origin,
        destination,
        [], // waypointFacilityIds (empty for now)
        transportMode,
        etaTimestamp,
        manifestHash,
        complianceHash,
        Number(condition),
        conditionNotes
      );
      
      toast.loading(`Transaction sent! Waiting for confirmation...`, { id: toastId });
      await tx.wait(); 

      const id = await contract.shipmentCount();
      playSuccess(); 
      toast.success(`Shipment Packed! ID: ${id.toString()}`, { id: toastId });

      setLastCreated({ id: id.toString(), hash: tx.hash, destination });

      // Reset form
      setBatchIds(""); setOrigin(""); setDestination(""); setEtaDate(""); 
      setManifestHash(""); setComplianceHash(""); setConditionNotes("");
      
      if (onSuccess) onSuccess();
      
    } catch (err) {
      console.error(err);
      playError();
      toast.error("Transaction failed. Check console (ensure Batches exist).", { id: toastId });
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <div style={{ marginTop: "20px" }}>
      <div className="section-header" style={{ marginBottom: "20px", color: "#a855f7" }}>
         <FaTruckLoading /> Assembly & Packing
      </div>

      <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "20px", borderRadius: "12px", border: "1px solid #334155" }}>
        <h4 style={{ color: "#94a3b8", marginTop: 0 }}>Create Logistics Shipment</h4>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <input
            placeholder="Batch IDs to Include (e.g. 1, 2, 3)"
            value={batchIds}
            onChange={(e) => setBatchIds(e.target.value)}
            disabled={isCreating}
            style={{ width: "100%", padding: "10px", borderRadius: "6px" }}
          />
          
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", width: "100%" }}>
            <div style={{ position: 'relative' }}>
               <FaMapMarkerAlt style={{ position: 'absolute', top: '12px', left: '12px', color: '#64748b' }} />
               <input
                 placeholder="Origin (e.g. Shenzhen)"
                 value={origin}
                 onChange={(e) => setOrigin(e.target.value)}
                 disabled={isCreating}
                 style={{ paddingLeft: '36px', paddingRight: '10px', paddingTop: '10px', paddingBottom: '10px', borderRadius: "6px", width: "100%", border: "1px solid #334155", background: "#1e293b", color: "#fff", boxSizing: "border-box" }}
               />
            </div>
            <div style={{ position: 'relative' }}>
               <FaMapMarkerAlt style={{ position: 'absolute', top: '12px', left: '12px', color: '#64748b' }} />
               <input
                 placeholder="Destination (e.g. LA Port)"
                 value={destination}
                 onChange={(e) => setDestination(e.target.value)}
                 disabled={isCreating}
                 style={{ paddingLeft: '36px', paddingRight: '10px', paddingTop: '10px', paddingBottom: '10px', borderRadius: "6px", width: "100%", border: "1px solid #334155", background: "#1e293b", color: "#fff", boxSizing: "border-box" }}
               />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", width: "100%" }}>
            <select 
                value={transportMode} 
                onChange={(e) => setTransportMode(e.target.value)}
                disabled={isCreating}
                style={{ padding: "10px", borderRadius: "6px", background: "#1e293b", color: "#fff", border: "1px solid #475569" }}
            >
                <option value="Ground">Ground</option>
                <option value="Air">Air</option>
                <option value="Sea">Sea</option>
                <option value="Rail">Rail</option>
            </select>
            <div>
               <input
                type="date"
                title="Estimated Time of Arrival"
                value={etaDate}
                onChange={(e) => setEtaDate(e.target.value)}
                disabled={isCreating}
                style={{ padding: "10px", borderRadius: "6px", width: "100%", border: "1px solid #334155", background: "#1e293b", color: "#fff", boxSizing: "border-box" }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", width: "100%" }}>
             <div style={{ position: 'relative' }}>
               <FaLink style={{ position: 'absolute', top: '12px', left: '12px', color: '#64748b' }} />
               <input
                 placeholder="Hierarchy JSON Hash (IPFS CID)"
                 value={manifestHash}
                 onChange={(e) => setManifestHash(e.target.value)}
                 disabled={isCreating}
                 style={{ paddingLeft: '36px', paddingRight: '10px', paddingTop: '10px', paddingBottom: '10px', borderRadius: "6px", width: "100%", border: "1px solid #334155", background: "#1e293b", color: "#fff", boxSizing: "border-box" }}
               />
            </div>
             <div style={{ position: 'relative' }}>
               <FaLink style={{ position: 'absolute', top: '12px', left: '12px', color: '#64748b' }} />
               <input
                 placeholder="Compliance Docs Hash (Optional)"
                 value={complianceHash}
                 onChange={(e) => setComplianceHash(e.target.value)}
                 disabled={isCreating}
                 style={{ paddingLeft: '36px', paddingRight: '10px', paddingTop: '10px', paddingBottom: '10px', borderRadius: "6px", width: "100%", border: "1px solid #334155", background: "#1e293b", color: "#fff", boxSizing: "border-box" }}
               />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "130px 1fr", gap: "10px", width: "100%" }}>
            <select 
                value={condition} 
                onChange={(e) => setCondition(e.target.value)}
                disabled={isCreating}
                style={{ padding: "10px", borderRadius: "6px", background: "#1e293b", color: "#fff", border: "1px solid #475569", width: "100%" }}
            >
                <option value="0">Excellent</option>
                <option value="1">Good</option>
                <option value="2">Fair</option>
                <option value="3">Damaged</option>
            </select>
            <input
              placeholder="Initial Condition Notes"
              value={conditionNotes}
              onChange={(e) => setConditionNotes(e.target.value)}
              disabled={isCreating}
              style={{ padding: "10px", borderRadius: "6px", width: "100%", border: "1px solid #334155", background: "#1e293b", color: "#fff", boxSizing: "border-box" }}
            />
          </div>

          <button 
            onClick={create} 
            disabled={isCreating}
            style={{ marginTop: "10px", padding: "12px", background: isCreating ? "#475569" : "#a855f7", borderRadius: "6px", color: "white", cursor: "pointer" }}
          >
            {isCreating ? "Writing to Chain..." : <><FaPlus style={{ marginRight: "8px"}}/> Pack Shipment</>}
          </button>
        </div>
      </div>

      {lastCreated && (
        <div style={{ marginTop: "20px", animation: "fadeIn 0.5s ease-out" }}>
          <div style={{ background: "linear-gradient(145deg, #4c1d95 0%, #3b0764 100%)", border: "1px solid #a855f7", borderRadius: "12px", padding: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <span style={{ color: "#d8b4fe", fontSize: "0.9rem", textTransform: "uppercase" }}><FaClipboardCheck /> Shipment ID</span>
              <span style={{ background: "rgba(0,0,0,0.3)", padding: "4px 8px", borderRadius: "4px", color: "#fff", fontFamily: "monospace" }}>#{lastCreated.id}</span>
            </div>
            <div style={{ fontSize: "0.9rem", color: "#e9d5ff", marginBottom: "8px" }}>
              Bound for: {lastCreated.destination}
            </div>
            <div style={{ fontSize: "0.8rem", color: "#c084fc", wordBreak: "break-all" }}>
              Tx: {lastCreated.hash.slice(0, 20)}...
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CreateShipment;