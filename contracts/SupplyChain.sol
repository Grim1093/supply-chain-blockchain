// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract SupplyChain {

    enum Role { None, Manufacturer, Distributor, Retailer, Auditor }
    
    // Expanded logistics statuses
    enum Status { 
        Created, Packed, PickedUp, InTransit, Delayed, 
        HeldForInspection, Delivered, Returned, Lost, Damaged 
    }
    
    enum Condition { Excellent, Good, Fair, Damaged }

    // Level 1: The Manufactured Goods
    struct Batch {
        uint256 id;
        string name;
        string sku;
        uint256 quantity;
        uint256 manufactureDate;
        uint256 expiryDate;
        bool isPacked;
        bool exists;
    }

    // Level 2: The Logistics Container (Holds Batches)
    struct Shipment {
        uint256 id;
        uint256[] batchIds; // Relational link to Batches
        string origin;
        string destination;
        string transportMode; // e.g., "Air", "Sea", "Ground"
        uint256 etaTimestamp;
        
        // The Hybrid Moat: Hashes proving the off-chain data hasn't been tampered with
        string hierarchyManifestHash; // IPFS CID pointing to the Pallet -> Carton -> Unit JSON
        string complianceDocsHash;    // IPFS CID for temperature logs, invoices, customs docs

        address currentOwner;
        Status status;
        Condition condition;
        string conditionNotes;
        bool exists;
    }

    struct History {
        address handler;
        Role role;
        Status status;
        Condition condition;
        string conditionNotes;
        uint256 timestamp;
    }

    uint256 public batchCount;
    uint256 public shipmentCount;

    mapping(uint256 => Batch) public batches;
    mapping(uint256 => Shipment) public shipments;
    mapping(uint256 => History[]) private shipmentHistory;
    mapping(address => Role) public roles;

    modifier onlyRole(Role _role) {
        require(roles[msg.sender] == _role, "Unauthorized role");
        _;
    }

    modifier shipmentExists(uint256 shipmentId) {
        require(shipments[shipmentId].exists, "Shipment does not exist");
        _;
    }

    modifier onlyShipmentOwner(uint256 shipmentId) {
        require(
            shipments[shipmentId].currentOwner == msg.sender,
            "Not shipment owner"
        );
        _;
    }

    constructor() {
        roles[msg.sender] = Role.Manufacturer;
    }

    // ---------------- ROLE MANAGEMENT ----------------

    function assignRole(address user, Role role) external {
        // In Phase 2, this will become multi-sig. Keeping it simple for the data model upgrade.
        roles[user] = role;
    }

    // ---------------- CORE ASSET CREATION ----------------

    function createBatch(
        string memory name, 
        string memory sku, 
        uint256 quantity,
        uint256 manufactureDate,
        uint256 expiryDate
    )
        external
        onlyRole(Role.Manufacturer)
        returns (uint256)
    {
        batchCount++;
        batches[batchCount] = Batch({
            id: batchCount,
            name: name,
            sku: sku,
            quantity: quantity,
            manufactureDate: manufactureDate,
            expiryDate: expiryDate,
            isPacked: false,
            exists: true
        });
        
        return batchCount;
    }

    function createShipment(
        uint256[] memory batchIds,
        string memory origin,
        string memory destination,
        string memory transportMode,
        uint256 etaTimestamp,
        string memory hierarchyManifestHash,
        string memory complianceDocsHash,
        Condition initialCondition,
        string memory initialNotes
    )
        external
        onlyRole(Role.Manufacturer)
    {
        // Verify all batches exist and are not already packed before packing them
        for(uint i = 0; i < batchIds.length; i++) {
            require(batches[batchIds[i]].exists, "Invalid Batch ID included");
            require(!batches[batchIds[i]].isPacked, "Batch is already packed in another shipment");
            batches[batchIds[i]].isPacked = true;
        }

        shipmentCount++;

        shipments[shipmentCount] = Shipment({
            id: shipmentCount,
            batchIds: batchIds,
            origin: origin,
            destination: destination,
            transportMode: transportMode,
            etaTimestamp: etaTimestamp,
            hierarchyManifestHash: hierarchyManifestHash,
            complianceDocsHash: complianceDocsHash,
            currentOwner: msg.sender,
            status: Status.Packed,
            condition: initialCondition,
            conditionNotes: initialNotes,
            exists: true
        });

        shipmentHistory[shipmentCount].push(
            History({
                handler: msg.sender,
                role: Role.Manufacturer,
                status: Status.Packed,
                condition: initialCondition,
                conditionNotes: initialNotes,
                timestamp: block.timestamp
            })
        );
    }

    // ---------------- SHIPMENT TRANSFER & STATUS UPDATES ----------------

    function transferShipment(
        uint256 shipmentId,
        address to,
        Status newStatus,
        Condition currentCondition,
        string memory currentNotes,
        string memory updatedComplianceHash
    )
        external
        shipmentExists(shipmentId)
        onlyShipmentOwner(shipmentId)
    {
        Role senderRole = roles[msg.sender];
        Role receiverRole = roles[to];

        require(
            (senderRole == Role.Manufacturer && receiverRole == Role.Distributor) ||
            (senderRole == Role.Distributor && receiverRole == Role.Retailer) ||
            (receiverRole == Role.Auditor), // Auditors can take custody for inspection
            "Invalid supply chain route"
        );

        // Update Shipment State
        shipments[shipmentId].currentOwner = to;
        shipments[shipmentId].status = newStatus;
        shipments[shipmentId].condition = currentCondition;
        shipments[shipmentId].conditionNotes = currentNotes;
        
        // Allow updating documents (e.g., adding a border customs clearance hash)
        if (bytes(updatedComplianceHash).length > 0) {
            shipments[shipmentId].complianceDocsHash = updatedComplianceHash;
        }

        shipmentHistory[shipmentId].push(
            History({
                handler: to,
                role: receiverRole,
                status: newStatus,
                condition: currentCondition,
                conditionNotes: currentNotes,
                timestamp: block.timestamp
            })
        );
    }

    // ---------------- VIEW HISTORY ----------------

    function getShipmentHistory(uint256 shipmentId)
        external
        view
        shipmentExists(shipmentId)
        returns (History[] memory)
    {
        return shipmentHistory[shipmentId];
    }

    function getShipmentBatches(uint256 shipmentId) 
        external 
        view 
        shipmentExists(shipmentId) 
        returns (Batch[] memory) 
    {
        uint256[] memory bIds = shipments[shipmentId].batchIds;
        Batch[] memory shipmentBatches = new Batch[](bIds.length);
        for(uint i = 0; i < bIds.length; i++) {
            shipmentBatches[i] = batches[bIds[i]];
        }
        return shipmentBatches;
    }
}