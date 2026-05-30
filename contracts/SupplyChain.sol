// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract SupplyChain {

    address public admin;
    bool public paused;

    enum Role { None, Manufacturer, Distributor, Retailer, Auditor }
    
    // Expanded logistics statuses
    enum Status { 
        Created, Packed, PickedUp, InTransit, Delayed, 
        HeldForInspection, Delivered, Returned, Lost, Damaged 
    }
    
    enum Condition { Excellent, Good, Fair, Damaged }

    enum VerificationStatus { Pending, Verified, Rejected, Suspicious }

    // MODULE A: Facility
    struct Facility {
        uint256 id;
        string name;
        string geoCoords;
        address owner;
        string facilityType;
        bool isActive;
    }

    // MODULE B: Advanced Asset Granularity
    struct Batch {
        uint256 id;
        string batchNumber;
        string lotNumber;
        string supplierReference;
        string name;
        string sku;
        uint256 quantity;
        uint256 manufactureDate;
        uint256 expiryDate;
        bool isPacked;
        bool exists;
    }

    // Level 2: The Logistics Container
    struct Shipment {
        uint256 id;
        uint256[] batchIds;
        string origin;
        string destination;
        uint256[] waypointFacilityIds; // Multi-hop routing
        string transportMode; 
        uint256 etaTimestamp;
        
        string hierarchyManifestHash; 
        string complianceDocsHash;    

        address currentOwner;
        Status status;
        Condition condition;
        string conditionNotes;
        bool exists;
    }

    struct VerificationRecord {
        address auditor;
        VerificationStatus status;
        string evidenceHash;
        string notes;
        uint256 timestamp;
    }

    // MODULE D: Event-First Scaling
    event ShipmentUpdate(uint256 indexed shipmentId, address indexed handler, Role role, Status status, Condition condition, string notes, uint256 timestamp);
    event ShipmentAudited(uint256 indexed shipmentId, address indexed auditor, VerificationStatus status);

    uint256 public batchCount;
    uint256 public shipmentCount;
    uint256 public facilityCount;

    mapping(uint256 => Batch) public batches;
    mapping(uint256 => Shipment) public shipments;
    mapping(uint256 => Facility) public facilities;
    
    mapping(address => Role) public roles;
    mapping(uint256 => VerificationStatus) public shipmentVerificationStatus;
    mapping(uint256 => VerificationRecord[]) private shipmentAudits;

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }

    modifier onlyRole(Role _role) {
        require(roles[msg.sender] == _role, "Unauthorized role");
        _;
    }

    modifier whenNotPaused() {
        require(!paused, "Contract is paused");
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
        admin = msg.sender;
        roles[msg.sender] = Role.Manufacturer;
        paused = false;
    }

    // ---------------- MODULE C: SECURITY & RBAC ----------------

    function pause() external onlyAdmin {
        paused = true;
    }

    function unpause() external onlyAdmin {
        paused = false;
    }

    function assignRole(address user, Role role) external onlyAdmin {
        roles[user] = role;
    }

    function revokeRole(address user) external onlyAdmin {
        roles[user] = Role.None;
    }

    function transferAdmin(address newAdmin) external onlyAdmin {
        require(newAdmin != address(0), "Invalid admin address");
        admin = newAdmin;
    }

    // ---------------- MODULE A: FACILITIES ----------------

    function registerFacility(string memory name, string memory geoCoords, string memory facilityType) external whenNotPaused {
        facilityCount++;
        facilities[facilityCount] = Facility({
            id: facilityCount,
            name: name,
            geoCoords: geoCoords,
            owner: msg.sender,
            facilityType: facilityType,
            isActive: true
        });
    }

    // ---------------- CORE ASSET CREATION ----------------

    function createBatch(
        string memory batchNumber,
        string memory lotNumber,
        string memory supplierReference,
        string memory name, 
        string memory sku, 
        uint256 quantity,
        uint256 manufactureDate,
        uint256 expiryDate
    )
        external
        onlyRole(Role.Manufacturer)
        whenNotPaused
        returns (uint256)
    {
        batchCount++;
        batches[batchCount] = Batch({
            id: batchCount,
            batchNumber: batchNumber,
            lotNumber: lotNumber,
            supplierReference: supplierReference,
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
        uint256[] memory waypointFacilityIds,
        string memory transportMode,
        uint256 etaTimestamp,
        string memory hierarchyManifestHash,
        string memory complianceDocsHash,
        Condition initialCondition,
        string memory initialNotes
    )
        external
        onlyRole(Role.Manufacturer)
        whenNotPaused
    {
        for(uint i = 0; i < batchIds.length; i++) {
            require(batches[batchIds[i]].exists, "Invalid Batch ID");
            require(!batches[batchIds[i]].isPacked, "Batch already packed");
            batches[batchIds[i]].isPacked = true;
        }

        shipmentCount++;

        shipments[shipmentCount] = Shipment({
            id: shipmentCount,
            batchIds: batchIds,
            origin: origin,
            destination: destination,
            waypointFacilityIds: waypointFacilityIds,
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

        shipmentVerificationStatus[shipmentCount] = VerificationStatus.Pending;

        // MODULE D: Emit event instead of storing history array
        emit ShipmentUpdate(shipmentCount, msg.sender, Role.Manufacturer, Status.Packed, initialCondition, initialNotes, block.timestamp);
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
        whenNotPaused
    {
        // Enforce hard lock if shipment is suspicious or rejected
        require(
            shipmentVerificationStatus[shipmentId] != VerificationStatus.Suspicious &&
            shipmentVerificationStatus[shipmentId] != VerificationStatus.Rejected,
            "Shipment is locked due to Auditor flag"
        );

        Role senderRole = roles[msg.sender];
        Role receiverRole = roles[to];

        require(
            (senderRole == Role.Manufacturer && receiverRole == Role.Distributor) ||
            (senderRole == Role.Distributor && receiverRole == Role.Retailer) ||
            (receiverRole == Role.Auditor), // Auditors can take custody for inspection
            "Invalid supply chain route"
        );

        shipments[shipmentId].currentOwner = to;
        shipments[shipmentId].status = newStatus;
        shipments[shipmentId].condition = currentCondition;
        shipments[shipmentId].conditionNotes = currentNotes;
        
        if (bytes(updatedComplianceHash).length > 0) {
            shipments[shipmentId].complianceDocsHash = updatedComplianceHash;
        }

        // MODULE D: Emit event
        emit ShipmentUpdate(shipmentId, to, receiverRole, newStatus, currentCondition, currentNotes, block.timestamp);
    }

    // ---------------- AUDITOR VERIFICATION ----------------

    function auditShipment(
        uint256 shipmentId,
        VerificationStatus status,
        string memory evidenceHash,
        string memory notes
    ) external onlyRole(Role.Auditor) shipmentExists(shipmentId) whenNotPaused {
        shipmentVerificationStatus[shipmentId] = status;
        
        shipmentAudits[shipmentId].push(
            VerificationRecord({
                auditor: msg.sender,
                status: status,
                evidenceHash: evidenceHash,
                notes: notes,
                timestamp: block.timestamp
            })
        );
        
        emit ShipmentAudited(shipmentId, msg.sender, status);
    }

    // ---------------- VIEWS ----------------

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

    function getShipmentAudits(uint256 shipmentId)
        external
        view
        shipmentExists(shipmentId)
        returns (VerificationRecord[] memory)
    {
        return shipmentAudits[shipmentId];
    }
}