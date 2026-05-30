import { useState } from "react";
import { ethers } from "ethers";
import toast from "react-hot-toast";
import { FaBoxOpen, FaPlus, FaFingerprint, FaClipboardCheck } from "react-icons/fa"; 
import { CONTRACT_ADDRESS, ABI } from "../contract";
import { playSuccess, playError } from "../utils/audio";

function CreateBatch({ onSuccess }) {
  const [batchNumber, setBatchNumber] = useState("");
  const [lotNumber, setLotNumber] = useState("");
  const [supplierRef, setSupplierRef] = useState("");
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [quantity, setQuantity] = useState("");
  const [mfgDate, setMfgDate] = useState("");
  const [expDate, setExpDate] = useState("");
  
  const [lastCreated, setLastCreated] = useState(null);
  const [isCreating, setIsCreating] = useState(false);

  async function create() {
    console.log("--- START: Create Batch Process ---");
    toast("Validating inputs...", { icon: "ℹ️" });

    if (!name.trim() || !sku.trim() || !quantity || !mfgDate || !expDate || !batchNumber || !lotNumber) {
      console.error("Step 1 Failed: Missing required fields");
      toast.error("All core fields (Batch #, Lot #, Dates, etc) are required.");
      return;
    }

    // Convert HTML dates to Unix Timestamps for Solidity
    const mfgTimestamp = Math.floor(new Date(mfgDate).getTime() / 1000);
    const expTimestamp = Math.floor(new Date(expDate).getTime() / 1000);

    console.log("Step 1: Validation passed.", { name, sku, quantity, mfgTimestamp, expTimestamp });

    setIsCreating(true);
    const toastId = toast.loading("Connecting to blockchain...");

    try {
      console.log("Step 2: Initializing Provider...");
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

      toast.loading("Awaiting wallet confirmation...", { id: toastId });
      console.log("Step 3: Sending createBatch transaction...");
      
      // New Contract mapping: batchNumber, lotNumber, supplierReference, name, sku, quantity, mfgDate, expDate
      const tx = await contract.createBatch(
        batchNumber,
        lotNumber,
        supplierRef || "N/A",
        name, 
        sku, 
        Number(quantity), 
        mfgTimestamp,
        expTimestamp
      );
      
      console.log("Step 4 Success: Tx sent. Hash:", tx.hash);
      toast.loading(`Transaction sent! Waiting for block confirmation...`, { id: toastId });

      const receipt = await tx.wait(); 
      console.log("Step 5 Result: Transaction mined in block:", receipt.blockNumber);

      const id = await contract.batchCount();
      playSuccess(); 
      
      toast.success(`Batch Minted! ID: ${id.toString()}`, { id: toastId });

      setLastCreated({
        id: id.toString(),
        name: name,
        sku: sku,
        quantity: quantity,
        hash: tx.hash
      });

      // Reset form
      setBatchNumber(""); setLotNumber(""); setSupplierRef("");
      setName(""); setSku(""); setQuantity(""); setMfgDate(""); setExpDate("");
      console.log("--- END: Success ---");

      if (onSuccess) onSuccess();

    } catch (err) {
      console.error("--- FAILURE POINT ---");
      console.error(err);
      playError();
      toast.error("Transaction failed. Check console.", { id: toastId });
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <div>
      <div className="section-header" style={{ marginBottom: "20px" }}>
         <FaBoxOpen /> Manufacturer Console
      </div>

      <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "20px", borderRadius: "12px", border: "1px solid #334155" }}>
        <h4 style={{ color: "#94a3b8", marginTop: 0 }}>New Batch Run</h4>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: "flex", gap: "10px" }}>
            <input
              placeholder="Internal Batch # (e.g. B-001)"
              value={batchNumber}
              onChange={(e) => setBatchNumber(e.target.value)}
              disabled={isCreating}
              style={{ flex: 1, padding: "10px", borderRadius: "6px" }}
            />
            <input
              placeholder="Lot # (e.g. L-2023-A)"
              value={lotNumber}
              onChange={(e) => setLotNumber(e.target.value)}
              disabled={isCreating}
              style={{ flex: 1, padding: "10px", borderRadius: "6px" }}
            />
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <input
              placeholder="Supplier Ref (Optional)"
              value={supplierRef}
              onChange={(e) => setSupplierRef(e.target.value)}
              disabled={isCreating}
              style={{ flex: 1, padding: "10px", borderRadius: "6px" }}
            />
            <input
              placeholder="Product Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isCreating}
              style={{ flex: 2, padding: "10px", borderRadius: "6px" }}
            />
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <input
              placeholder="SKU"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              disabled={isCreating}
              style={{ flex: 1, padding: "10px", borderRadius: "6px" }}
            />
             <input
              type="number"
              placeholder="Quantity"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              disabled={isCreating}
              style={{ flex: 1, padding: "10px", borderRadius: "6px" }}
            />
          </div>
          
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", width: "100%" }}>
            <div>
              <label style={{ fontSize: "0.8rem", color: "#94a3b8", marginBottom: "4px", display: "block" }}>Manufacture Date</label>
              <input
                type="date"
                value={mfgDate}
                onChange={(e) => setMfgDate(e.target.value)}
                disabled={isCreating}
                style={{ padding: "10px", borderRadius: "6px", width: "100%", border: "1px solid #334155", background: "#1e293b", color: "#fff", boxSizing: "border-box" }}
              />
            </div>
            <div>
               <label style={{ fontSize: "0.8rem", color: "#94a3b8", marginBottom: "4px", display: "block" }}>Expiry Date</label>
               <input
                type="date"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                disabled={isCreating}
                style={{ padding: "10px", borderRadius: "6px", width: "100%", border: "1px solid #334155", background: "#1e293b", color: "#fff", boxSizing: "border-box" }}
              />
            </div>
          </div>

          <button 
            onClick={create} 
            disabled={isCreating}
            style={{ marginTop: "10px", padding: "12px", background: isCreating ? "#475569" : "#2563eb", borderRadius: "6px", color: "white", cursor: "pointer" }}
          >
            {isCreating ? "Minting Batch..." : <><FaPlus style={{ marginRight: "8px"}}/> Create Batch</>}
          </button>
        </div>
      </div>

      {lastCreated && (
        <div style={{ marginTop: "20px", animation: "fadeIn 0.5s ease-out" }}>
          <div className="section-header" style={{ color: "#22c55e", fontSize: "0.9rem" }}>
            <FaClipboardCheck /> Recent Output
          </div>
          
          <div style={{ background: "linear-gradient(145deg, #064e3b 0%, #065f46 100%)", border: "1px solid #10b981", borderRadius: "12px", padding: "16px", position: "relative", overflow: "hidden" }}>
            <FaFingerprint style={{ position: "absolute", right: "-10px", bottom: "-20px", fontSize: "100px", opacity: "0.1", color: "#fff" }} />
            
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <span style={{ color: "#a7f3d0", fontSize: "0.9rem", textTransform: "uppercase", letterSpacing: "1px" }}>Batch ID</span>
              <span style={{ background: "rgba(0,0,0,0.3)", padding: "4px 8px", borderRadius: "4px", color: "#fff", fontFamily: "monospace" }}>#{lastCreated.id}</span>
            </div>
            
            <div style={{ fontSize: "1.5rem", fontWeight: "700", color: "#fff", marginBottom: "4px" }}>
              {lastCreated.name}
            </div>
            <div style={{ fontSize: "0.9rem", color: "#d1fae5", marginBottom: "8px" }}>
              SKU: {lastCreated.sku} | Qty: {lastCreated.quantity}
            </div>

            <div style={{ fontSize: "0.8rem", color: "#6ee7b7", wordBreak: "break-all" }}>
              Tx: {lastCreated.hash.slice(0, 20)}...
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CreateBatch;