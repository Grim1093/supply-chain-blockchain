import { useState } from "react";
import { ethers } from "ethers";
import toast from "react-hot-toast"; 
import { FaShippingFast, FaPaperPlane, FaReceipt, FaExchangeAlt, FaUserTag } from "react-icons/fa";
import { CONTRACT_ADDRESS, ABI } from "../contract";
import { playSuccess, playError } from "../utils/audio";

function TransferProduct() {
  const [batchId, setBatchId] = useState("");
  const [to, setTo] = useState("");
  const [condition, setCondition] = useState("0");
  const [conditionNotes, setConditionNotes] = useState("");
  
  const [isTransferring, setIsTransferring] = useState(false);
  const [lastTransfer, setLastTransfer] = useState(null); 

  async function transfer() {
    console.log("--- START: Transfer Batch Process ---");
    toast("Validating parameters...", { icon: "ℹ️" });

    if (!batchId || !to) {
      console.error("Step 1 Failed: Missing fields.");
      toast.error("Batch ID and Receiver Address are required");
      return;
    }

    if (isNaN(batchId) || Number(batchId) <= 0) {
      toast.error("Batch ID must be a valid number");
      return;
    }

    if (!ethers.isAddress(to)) {
      toast.error("Invalid receiver address");
      return;
    }
    console.log("Step 1: Validation passed.", { batchId, to, condition, conditionNotes });

    setIsTransferring(true);
    const toastId = toast.loading("Connecting to Network...");

    try {
      console.log("Step 2: Initializing Provider...");
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const userAddress = await signer.getAddress();
      
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

      console.log("Step 3: Verifying ownership...");
      try {
        const batch = await contract.batches(batchId);
        if (batch.currentOwner.toLowerCase() !== userAddress.toLowerCase()) {
          console.warn("⚠️ FAILURE RISK: You are NOT the owner.");
          toast.error("You do not own this batch!", { id: toastId });
          setIsTransferring(false);
          return;
        }
      } catch (e) {
        console.warn("Step 3 Warning: Could not fetch batch details. Proceeding to tx...");
      }

      toast.loading("Awaiting wallet confirmation...", { id: toastId });
      console.log("Step 4: Sending transferBatch transaction...");
      const tx = await contract.transferBatch(batchId, to, Number(condition), conditionNotes);
      
      console.log("Step 4 Success: Transaction sent. Hash:", tx.hash);
      toast.loading("Transaction sent! Waiting for confirmation...", { id: toastId });

      console.log("Step 5: Waiting for confirmation...");
      await tx.wait(); 
      console.log("Step 5 Success: Transfer confirmed.");

      playSuccess();
      toast.success("Transfer Successful!", { id: toastId });
      
      setLastTransfer({
        id: batchId,
        to: to,
        hash: tx.hash
      });

      setBatchId(""); setTo(""); setConditionNotes(""); setCondition("0");
      console.log("--- END: Success ---");

    } catch (err) {
      console.error("--- FAILURE POINT ---");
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
        <h4 style={{ color: "#94a3b8", marginTop: 0 }}>Transfer Ownership</h4>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <FaReceipt style={{ position: 'absolute', top: '12px', left: '12px', color: '#64748b' }} />
              <input
                placeholder="Batch ID"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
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

          <h5 style={{ color: "#64748b", margin: "10px 0 0 0" }}>Assess Condition Before Handoff:</h5>
          {/* 🔹 FIXED: Condition & Notes Layout using CSS Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "130px 1fr", gap: "10px", width: "100%" }}>
            <select 
                value={condition} 
                onChange={(e) => setCondition(e.target.value)}
                disabled={isTransferring}
                style={{ 
                  padding: "10px", 
                  borderRadius: "6px", 
                  background: "#1e293b", 
                  color: "#fff", 
                  border: "1px solid #475569",
                  width: "100%"
                }}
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
              style={{ 
                padding: "10px", 
                borderRadius: "6px", 
                width: "100%",
                border: "1px solid #334155",
                background: "#1e293b",
                boxSizing: "border-box"
              }}
            />
          </div>

          <button 
            onClick={transfer} 
            disabled={isTransferring}
            style={{ marginTop: '10px', background: isTransferring ? "#475569" : "#3b82f6", display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', padding: "12px", borderRadius: "6px", color: "white", cursor: "pointer" }}
          >
             {isTransferring ? "Processing..." : <><FaPaperPlane /> Transfer Batch</>}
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
              <span style={{ color: "#93c5fd", fontSize: "0.9rem", textTransform: "uppercase" }}>Batch ID</span>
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

export default TransferProduct;