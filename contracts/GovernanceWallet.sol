// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./SupplyChain.sol";

contract GovernanceWallet {
    address[] public owners;
    mapping(address => bool) public isOwner;
    uint256 public requiredApprovals;
    SupplyChain public supplyChain;

    enum ProposalType { AssignRole, RevokeRole, Pause, Unpause, AddOwner, RemoveOwner }

    struct Proposal {
        uint256 id;
        address proposer;
        ProposalType proposalType;
        address targetAddress;
        SupplyChain.Role targetRole; // Used only for AssignRole
        uint256 expiry;
        uint256 approvals;
        bool executed;
    }

    uint256 public proposalCount;
    mapping(uint256 => Proposal) public proposals;
    mapping(uint256 => mapping(address => bool)) public hasApproved;

    event ProposalCreated(uint256 indexed id, address indexed proposer, ProposalType pType, address targetAddress);
    event ProposalApproved(uint256 indexed id, address indexed owner, uint256 approvals);
    event ProposalExecuted(uint256 indexed id);

    modifier onlyOwner() {
        require(isOwner[msg.sender], "Not an owner");
        _;
    }

    modifier onlyWallet() {
        require(msg.sender == address(this), "Only Wallet can call this");
        _;
    }

    constructor(address[] memory _owners, uint256 _requiredApprovals, address _supplyChainAddress) {
        require(_owners.length > 0, "Owners required");
        require(_requiredApprovals > 0 && _requiredApprovals <= _owners.length, "Invalid required approvals");
        
        for (uint i = 0; i < _owners.length; i++) {
            address owner = _owners[i];
            require(owner != address(0), "Invalid owner");
            require(!isOwner[owner], "Duplicate owner");
            
            isOwner[owner] = true;
            owners.push(owner);
        }
        
        requiredApprovals = _requiredApprovals;
        supplyChain = SupplyChain(_supplyChainAddress);
    }

    function submitProposal(
        ProposalType pType,
        address targetAddress,
        SupplyChain.Role targetRole
    ) external onlyOwner returns (uint256) {
        proposalCount++;
        uint256 pId = proposalCount;
        
        proposals[pId] = Proposal({
            id: pId,
            proposer: msg.sender,
            proposalType: pType,
            targetAddress: targetAddress,
            targetRole: targetRole,
            expiry: block.timestamp + 7 days,
            approvals: 0,
            executed: false
        });
        
        emit ProposalCreated(pId, msg.sender, pType, targetAddress);
        
        // Auto-approve by submitter
        approveProposal(pId);
        
        return pId;
    }

    function approveProposal(uint256 pId) public onlyOwner {
        Proposal storage p = proposals[pId];
        require(p.id == pId, "Proposal does not exist");
        require(!p.executed, "Already executed");
        require(block.timestamp <= p.expiry, "Proposal expired");
        require(!hasApproved[pId][msg.sender], "Already approved");

        hasApproved[pId][msg.sender] = true;
        p.approvals += 1;

        emit ProposalApproved(pId, msg.sender, p.approvals);

        if (p.approvals >= requiredApprovals) {
            executeProposal(pId);
        }
    }

    function executeProposal(uint256 pId) internal {
        Proposal storage p = proposals[pId];
        require(!p.executed, "Already executed");
        require(p.approvals >= requiredApprovals, "Not enough approvals");
        
        p.executed = true;

        if (p.proposalType == ProposalType.AssignRole) {
            supplyChain.assignRole(p.targetAddress, p.targetRole);
        } else if (p.proposalType == ProposalType.RevokeRole) {
            supplyChain.revokeRole(p.targetAddress);
        } else if (p.proposalType == ProposalType.Pause) {
            supplyChain.pause();
        } else if (p.proposalType == ProposalType.Unpause) {
            supplyChain.unpause();
        } else if (p.proposalType == ProposalType.AddOwner) {
            _addOwner(p.targetAddress);
        } else if (p.proposalType == ProposalType.RemoveOwner) {
            _removeOwner(p.targetAddress);
        }

        emit ProposalExecuted(pId);
    }

    function _addOwner(address newOwner) internal {
        require(newOwner != address(0), "Invalid owner");
        require(!isOwner[newOwner], "Already owner");
        isOwner[newOwner] = true;
        owners.push(newOwner);
    }

    function _removeOwner(address owner) internal {
        require(isOwner[owner], "Not an owner");
        isOwner[owner] = false;
        
        for (uint i = 0; i < owners.length; i++) {
            if (owners[i] == owner) {
                owners[i] = owners[owners.length - 1];
                owners.pop();
                break;
            }
        }
        
        if (requiredApprovals > owners.length) {
            requiredApprovals = owners.length;
        }
    }

    function getOwners() external view returns (address[] memory) {
        return owners;
    }
}
