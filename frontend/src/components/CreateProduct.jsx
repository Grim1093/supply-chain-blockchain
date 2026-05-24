import { useState } from "react";
import { ethers } from "ethers";
import toast from "react-hot-toast";
import { FaBoxOpen, FaPlus, FaFingerprint, FaClipboardCheck } from "react-icons/fa"; 
import { CONTRACT_ADDRESS, ABI } from "../contract";
import { playSuccess, playError } from "../utils/audio";

function CreateProduct() {
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [quantity, setQuantity] = useState("");
  const [condition, setCondition] = useState("0"); // 0 = Excellent
  const [conditionNotes, setConditionNotes] = useState("");
  
  const [lastCreated, setLastCreated] = useState(null);
  const [isCreating, setIsCreating] = useState(false);

  async function create() {
    console.log("--- START: Create Batch Process ---");
    toast("Validating inputs...", { icon: "ℹ️" });

    if (!name.trim() || !sku.trim() || !quantity) {
      console.error("Step 1 Failed: Missing required fields");
      toast.error("Name, SKU, and Quantity are required.");
      return;
    }
    console.log("Step 1: Validation passed.", { name, sku, quantity, condition, conditionNotes });

    setIsCreating(true);
    const toastId = toast.loading("Connecting to blockchain...");

    try {
      console.log("Step 2: Initializing Provider...");
      const provider = new ethers.BrowserProvider(window.ethereum);
      
      const signer = await provider.getSigner();
      const userAddress = await signer.getAddress();
      console.log("Step 3: Signer obtained:", userAddress);

      const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
      console.log("Step 4: Contract initialized.");

      toast.loading("Awaiting wallet confirmation...", { id: toastId });
      console.log("Step 5: Sending createBatch transaction...");
      
      // Contract mapping: name, sku, quantity, condition Enum, conditionNotes
      const tx = await contract.createBatch(
        name, 
        sku, 
        Number(quantity), 
        Number(condition), 
        conditionNotes
      );
      
      console.log("Step 5 Success: Tx sent. Hash:", tx.hash);
      toast.loading(`Transaction sent! Waiting for block confirmation...`, { id: toastId });

      console.log("Step 6: Waiting for confirmation...");
      const receipt = await tx.wait(); 
      console.log("Step 6 Result: Transaction mined in block:", receipt.blockNumber);

      const id = await contract.batchCount();
      console.log("Step 7: Fetched new Batch ID:", id.toString());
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
      setName(""); setSku(""); setQuantity(""); setConditionNotes(""); setCondition("0");
      console.log("--- END: Success ---");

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

      <div style={{ 
        background: "rgba(15, 23, 42, 0.6)", 
        padding: "20px", 
        borderRadius: "12px", 
        border: "1px solid #334155" }}>
        <h4 style={{ color: "#94a3b8", marginTop: 0 }}>New Batch Run</h4>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <input
            placeholder="Batch Name (e.g. iPhone 15 Pro)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={isCreating}
            style={{ width: "100%", padding: "10px", borderRadius: "6px" }}
          />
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
          
          {/* 🔹 FIXED: Condition & Notes Layout using CSS Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "130px 1fr", gap: "10px", width: "100%" }}>
            <select 
                value={condition} 
                onChange={(e) => setCondition(e.target.value)}
                disabled={isCreating}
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
              placeholder="Condition Notes (Optional)"
              value={conditionNotes}
              onChange={(e) => setConditionNotes(e.target.value)}
              disabled={isCreating}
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

export default CreateProduct;