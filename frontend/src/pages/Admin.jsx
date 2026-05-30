import React, { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { FaUserShield, FaCheck, FaHistory, FaPlus, FaUsers } from "react-icons/fa";
import { GOVERNANCE_ADDRESS, GOVERNANCE_ABI } from "../contract";
import toast from "react-hot-toast";
import "../styles/app.css";

const PROPOSAL_TYPES = [
  "Assign Role", "Revoke Role", "Pause Contract", "Unpause Contract", "Add Owner", "Remove Owner"
];
const ROLES = ["None", "Manufacturer", "Distributor", "Retailer", "Auditor"];

const Admin = ({ account }) => {
  const [owners, setOwners] = useState([]);
  const [threshold, setThreshold] = useState(0);
  const [proposals, setProposals] = useState([]);
  
  // Form State
  const [newPropType, setNewPropType] = useState("0");
  const [targetAddr, setTargetAddr] = useState("");
  const [targetRole, setTargetRole] = useState("1");
  const [loading, setLoading] = useState(false);

  const fetchGovernanceData = useCallback(async () => {
    if (!window.ethereum || !account) return;
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const govContract = new ethers.Contract(GOVERNANCE_ADDRESS, GOVERNANCE_ABI, provider);

      const ownersList = await govContract.getOwners();
      setOwners(ownersList);
      
      const reqApp = await govContract.requiredApprovals();
      setThreshold(Number(reqApp));

      const count = await govContract.proposalCount();
      const props = [];
      for (let i = 1; i <= Number(count); i++) {
        const p = await govContract.proposals(i);
        const hasApp = await govContract.hasApproved(i, account);
        props.push({
          id: Number(p.id),
          proposer: p.proposer,
          type: Number(p.proposalType),
          target: p.targetAddress,
          role: Number(p.targetRole),
          expiry: Number(p.expiry) * 1000, // to JS ms
          approvals: Number(p.approvals),
          executed: p.executed,
          hasApproved: hasApp
        });
      }
      setProposals(props.reverse()); // Newest first
    } catch (err) {
      console.error(err);
    }
  }, [account]);

  useEffect(() => {
    fetchGovernanceData();
  }, [fetchGovernanceData]);

  const handleCreateProposal = async (e) => {
    e.preventDefault();
    setLoading(true);
    const toastId = toast.loading("Submitting Proposal...");
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const govContract = new ethers.Contract(GOVERNANCE_ADDRESS, GOVERNANCE_ABI, signer);

      let target = targetAddr;
      if (newPropType === "2" || newPropType === "3") {
         target = ethers.ZeroAddress; // Pause/Unpause don't need target
      } else {
         if(!ethers.isAddress(target)) throw new Error("Invalid Target Address");
      }

      const tx = await govContract.submitProposal(Number(newPropType), target, Number(targetRole));
      await tx.wait();
      
      toast.success("Proposal Submitted & Auto-Approved by you!", { id: toastId });
      setTargetAddr("");
      fetchGovernanceData();
    } catch (err) {
      console.error(err);
      toast.error(err.reason || "Failed to submit proposal", { id: toastId });
    }
    setLoading(false);
  };

  const handleApprove = async (id) => {
    const toastId = toast.loading(`Approving Proposal #${id}...`);
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const govContract = new ethers.Contract(GOVERNANCE_ADDRESS, GOVERNANCE_ABI, signer);

      const tx = await govContract.approveProposal(id);
      await tx.wait();

      toast.success(`Proposal #${id} Approved!`, { id: toastId });
      fetchGovernanceData();
    } catch (err) {
      console.error(err);
      toast.error(err.reason || "Approval failed", { id: toastId });
    }
  };

  const now = Date.now();
  const pendingProps = proposals.filter(p => !p.executed && p.expiry > now);
  const historyProps = proposals.filter(p => p.executed || p.expiry <= now);

  return (
    <div className="page-container">
      <div className="section-header admin-header" style={{marginBottom: '2rem'}}>
        <FaUserShield /> Multi-Sig Governance Dashboard
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
        
        {/* LEFT COLUMN */}
        <div style={{display: 'flex', flexDirection: 'column', gap: '2rem'}}>
          {/* Owners Card */}
          <div className="card border-admin">
            <h3 style={{display:'flex', alignItems:'center', gap:'10px', borderBottom:'1px solid #334155', paddingBottom:'10px'}}>
              <FaUsers /> Governance Owners ({threshold} / {owners.length} req.)
            </h3>
            <ul style={{listStyle:'none', padding:0, marginTop:'1rem', fontSize:'0.9rem', color:'#94a3b8'}}>
              {owners.map(o => (
                <li key={o} style={{padding:'5px 0', borderBottom:'1px solid #1e293b'}}>
                  {o.toLowerCase() === account?.toLowerCase() ? <strong style={{color:'#38bdf8'}}>{o} (You)</strong> : o}
                </li>
              ))}
            </ul>
          </div>

          {/* Create Proposal Card */}
          <div className="card border-admin">
            <h3 style={{display:'flex', alignItems:'center', gap:'10px', borderBottom:'1px solid #334155', paddingBottom:'10px'}}>
              <FaPlus /> New Proposal
            </h3>
            <form onSubmit={handleCreateProposal} style={{marginTop:'1rem', display:'flex', flexDirection:'column', gap:'1rem'}}>
              <div>
                <label>Action</label>
                <select className="form-input" value={newPropType} onChange={e => setNewPropType(e.target.value)}>
                  {PROPOSAL_TYPES.map((pt, i) => <option key={i} value={i}>{pt}</option>)}
                </select>
              </div>

              {(newPropType !== "2" && newPropType !== "3") && (
                <div>
                  <label>Target Address</label>
                  <input className="form-input" placeholder="0x..." value={targetAddr} onChange={e => setTargetAddr(e.target.value)} required />
                </div>
              )}

              {newPropType === "0" && (
                <div>
                  <label>Assign Role</label>
                  <select className="form-input" value={targetRole} onChange={e => setTargetRole(e.target.value)}>
                    {ROLES.map((r, i) => i !== 0 && <option key={i} value={i}>{r}</option>)}
                  </select>
                </div>
              )}

              <button type="submit" className="action-btn" disabled={loading} style={{background:'#ef4444', borderColor:'#ef4444'}}>
                Submit Proposal
              </button>
            </form>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div style={{display: 'flex', flexDirection: 'column', gap: '2rem'}}>
          {/* Active Proposals */}
          <div className="card border-admin">
            <h3 style={{display:'flex', alignItems:'center', gap:'10px', borderBottom:'1px solid #334155', paddingBottom:'10px'}}>
              Active Pending Proposals
            </h3>
            {pendingProps.length === 0 ? <p style={{color:'#64748b', marginTop:'1rem'}}>No pending proposals.</p> : (
              <div style={{display:'flex', flexDirection:'column', gap:'1rem', marginTop:'1rem'}}>
                {pendingProps.map(p => (
                  <div key={p.id} style={{background:'#0f172a', padding:'1rem', borderRadius:'8px', borderLeft:'4px solid #f59e0b'}}>
                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start'}}>
                      <div>
                        <strong style={{color:'#f8fafc', fontSize:'1.1rem'}}>#{p.id} {PROPOSAL_TYPES[p.type]}</strong>
                        <div style={{fontSize:'0.85rem', color:'#94a3b8', marginTop:'5px'}}>Target: {p.type === 2 || p.type === 3 ? "Contract (N/A)" : p.target}</div>
                        {p.type === 0 && <div style={{fontSize:'0.85rem', color:'#94a3b8'}}>Role: {ROLES[p.role]}</div>}
                        <div style={{fontSize:'0.85rem', color:'#94a3b8', marginTop:'5px'}}>Expires in: {Math.max(0, Math.floor((p.expiry - now)/(1000*60*60*24)))} days</div>
                      </div>
                      <div style={{textAlign:'right'}}>
                        <div style={{background:'#1e293b', padding:'5px 10px', borderRadius:'12px', fontSize:'0.8rem', color:'#f59e0b', fontWeight:'bold'}}>
                          {p.approvals} / {threshold} Approvals
                        </div>
                        {!p.hasApproved && (
                          <button onClick={() => handleApprove(p.id)} className="action-btn" style={{marginTop:'10px', padding:'5px 10px', fontSize:'0.85rem'}}>
                            <FaCheck /> Approve
                          </button>
                        )}
                        {p.hasApproved && (
                          <div style={{marginTop:'10px', fontSize:'0.85rem', color:'#10b981'}}><FaCheck /> You Approved</div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* History */}
          <div className="card border-admin">
            <h3 style={{display:'flex', alignItems:'center', gap:'10px', borderBottom:'1px solid #334155', paddingBottom:'10px'}}>
              <FaHistory /> Proposal History
            </h3>
            {historyProps.length === 0 ? <p style={{color:'#64748b', marginTop:'1rem'}}>No history.</p> : (
              <div style={{display:'flex', flexDirection:'column', gap:'1rem', marginTop:'1rem'}}>
                {historyProps.map(p => (
                  <div key={p.id} style={{background:'#0f172a', padding:'1rem', borderRadius:'8px', borderLeft:`4px solid ${p.executed ? '#10b981' : '#ef4444'}`}}>
                    <div style={{display:'flex', justifyContent:'space-between'}}>
                      <div>
                        <strong style={{color:'#f8fafc'}}>#{p.id} {PROPOSAL_TYPES[p.type]}</strong>
                        <div style={{fontSize:'0.85rem', color:'#94a3b8'}}>Target: {p.type === 2 || p.type === 3 ? "Contract" : p.target}</div>
                      </div>
                      <div style={{fontWeight:'bold', color: p.executed ? '#10b981' : '#ef4444'}}>
                        {p.executed ? "Executed" : "Expired"}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Admin;