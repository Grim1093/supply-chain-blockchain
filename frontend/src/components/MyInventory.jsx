import { useState, useEffect } from "react";
import { ethers } from "ethers";
import toast from "react-hot-toast";
import { 
  FaBox, FaSync, FaShippingFast, FaCheckCircle, 
  FaHashtag, FaTruckLoading, FaExclamationTriangle, FaMapMarkerAlt, FaCubes
} from "react-icons/fa";
import { CONTRACT_ADDRESS, ABI } from "../contract";

function MyInventory({ roleId, refreshTrigger }) {
  const [shipments, setShipments] = useState([]);
  const [unpackedBatches, setUnpackedBatches] = useState([]);
  const [loading, setLoading] = useState(false);

  async function fetchInventory() {
    console.log("--- START: Fetching Custody Inventory ---");
    setLoading(true);
    
    const toastId = "inventory-fetch"; 
    toast.loading("Scanning blockchain for your active shipments...", { id: toastId });
    
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const userAddress = await signer.getAddress();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);

      // 1. Fetch Shipments and their nested batches
      const count = await contract.shipmentCount();
      const myItems = [];

      for (let i = 1; i <= count; i++) {
        const s = await contract.shipments(i);
        
        if (s.currentOwner.toLowerCase() === userAddress.toLowerCase()) {
           const nestedBatches = await contract.getShipmentBatches(i);
           
           myItems.push({
             id: s.id.toString(),
             destination: s.destination,
             transportMode: s.transportMode,
             status: s.status.toString(),
             batches: nestedBatches.map(b => ({
               id: b.id.toString(),
               name: b.name,
               sku: b.sku,
               quantity: b.quantity.toString(),
               batchNumber: b.batchNumber,
               lotNumber: b.lotNumber
             }))
           });
        }
      }

      setShipments(myItems);

      // 2. Fetch Unpacked Batches (Manufacturer Only)
      if (roleId === 1) {
        const bCount = await contract.batchCount();
        const unpacked = [];
        for (let i = 1; i <= bCount; i++) {
           const b = await contract.batches(i);
           if (!b.isPacked) {
             unpacked.push({
               id: b.id.toString(),
               name: b.name,
               sku: b.sku,
               quantity: b.quantity.toString(),
               batchNumber: b.batchNumber,
               lotNumber: b.lotNumber
             });
           }
        }
        setUnpackedBatches(unpacked);
      }
      
      toast.success(`Inventory updated`, { id: toastId });

    } catch (err) {
      console.error(err);
      toast.error("Failed to load inventory", { id: toastId });
    } finally {
      setLoading(false);
    }
  }

  // Auto-load on mount and when refreshTrigger changes
  useEffect(() => {
    fetchInventory();
  }, [refreshTrigger]);

  const getStatusBadge = (status) => {
    switch(status) {
      case "0": return <span className="badge badge-created"><FaBox /> Created</span>;
      case "1": return <span className="badge badge-created"><FaBox /> Packed</span>;
      case "2": return <span className="badge badge-transit"><FaTruckLoading /> Picked Up</span>;
      case "3": return <span className="badge badge-transit"><FaShippingFast /> In Transit</span>;
      case "4": return <span className="badge" style={{background: "#b45309", color: "#fff"}}><FaExclamationTriangle /> Delayed</span>;
      case "5": return <span className="badge" style={{background: "#ca8a04", color: "#fff"}}><FaExclamationTriangle /> Inspection</span>;
      case "6": return <span className="badge badge-delivered"><FaCheckCircle /> Delivered</span>;
      case "7": return <span className="badge" style={{background: "#be123c", color: "#fff"}}>Returned</span>;
      case "8": return <span className="badge" style={{background: "#be123c", color: "#fff"}}>Lost</span>;
      case "9": return <span className="badge" style={{background: "#be123c", color: "#fff"}}>Damaged</span>;
      default: return <span className="badge">Unknown</span>;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* SECTION: Unpacked Batches (Only for Manufacturer) */}
      {roleId === 1 && (
        <div className="section section-card" style={{ marginTop: "24px" }}>
          <div className="section-header" style={{ justifyContent: "space-between" }}>
            <span><FaCubes /> Unpacked Batches (Warehouse)</span>
            <button 
              onClick={fetchInventory} 
              disabled={loading}
              style={{ width: "auto", padding: "8px 12px", fontSize: "0.8rem", marginTop: 0 }}
            >
              <FaSync className={loading ? "spin" : ""} /> Refresh
            </button>
          </div>
          <div className="inventory-grid">
            {unpackedBatches.length === 0 && !loading ? (
              <div style={{ textAlign: "center", padding: "20px", color: "#64748b" }}>
                No unpacked batches in inventory.
              </div>
            ) : (
              unpackedBatches.map((item) => (
                <div key={`batch-${item.id}`} className="inventory-item" style={{ display: "flex", flexDirection: "column", gap: "8px", borderLeft: "3px solid #38bdf8" }}>
                  <div className="item-header">
                    <span className="item-id"><FaHashtag /> {item.id} (Batch)</span>
                    <span className="badge badge-created"><FaBox /> Ready to Pack</span>
                  </div>
                  <div className="item-name" style={{ fontSize: "1rem", color: "#fff" }}>
                    {item.name}
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "#94a3b8" }}>
                    SKU: {item.sku} | Qty: {item.quantity}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SECTION: Active Shipments */}
      <div className="section section-card" style={{ marginTop: roleId === 1 ? "0" : "24px" }}>
        <div className="section-header" style={{ justifyContent: "space-between" }}>
          <span><FaTruckLoading /> Active Shipments in Custody</span>
          {roleId !== 1 && (
            <button 
              onClick={fetchInventory} 
              disabled={loading}
              style={{ width: "auto", padding: "8px 12px", fontSize: "0.8rem", marginTop: 0 }}
            >
              <FaSync className={loading ? "spin" : ""} /> Refresh
            </button>
          )}
        </div>

        <div className="inventory-grid">
          {shipments.length === 0 && !loading ? (
            <div style={{ textAlign: "center", padding: "20px", color: "#64748b" }}>
              No shipments currently in your custody.
            </div>
          ) : (
            shipments.map((item) => (
              <div key={`shipment-${item.id}`} className="inventory-item" style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <div className="item-header">
                  <span className="item-id"><FaHashtag /> {item.id} (Shipment)</span>
                  {getStatusBadge(item.status)}
                </div>
                <div className="item-name" style={{ fontSize: "1rem", color: "#fff" }}>
                  <FaMapMarkerAlt style={{ color: "#64748b", marginRight: "6px" }}/> 
                  Bound for {item.destination}
                </div>
                <div style={{ fontSize: "0.8rem", color: "#94a3b8" }}>
                  Via {item.transportMode}
                </div>
                
                {/* Nested Batches Display */}
                {item.batches && item.batches.length > 0 && (
                  <div style={{ marginTop: "10px", padding: "10px", background: "rgba(0,0,0,0.2)", borderRadius: "6px" }}>
                    <div style={{ fontSize: "0.8rem", color: "#38bdf8", marginBottom: "6px" }}>
                      <FaCubes /> Contains {item.batches.length} Batch(es):
                    </div>
                    {item.batches.map(b => (
                      <div key={b.id} style={{ fontSize: "0.8rem", color: "#cbd5e1", display: "flex", justifyContent: "space-between", padding: "4px 0", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                        <span>Batch #{b.id}: {b.name}</span>
                        <span>Qty: {b.quantity}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
}

export default MyInventory;