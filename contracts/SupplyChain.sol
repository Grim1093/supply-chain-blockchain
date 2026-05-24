// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract SupplyChain {

    enum Role { None, Manufacturer, Distributor, Retailer }
    enum Status { Created, InTransit, Delivered }
    enum Condition { Excellent, Good, Fair, Damaged }

    struct Batch {
        uint256 id;
        string name;
        string sku;
        uint256 quantity;
        Condition condition;
        string conditionNotes;
        address currentOwner;
        Status status;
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

    mapping(uint256 => Batch) public batches;
    mapping(uint256 => History[]) private batchHistory;
    mapping(address => Role) public roles;

    modifier onlyRole(Role _role) {
        require(roles[msg.sender] == _role, "Unauthorized role");
        _;
    }

    modifier batchExists(uint256 batchId) {
        require(batches[batchId].exists, "Batch does not exist");
        _;
    }

    modifier onlyOwner(uint256 batchId) {
        require(
            batches[batchId].currentOwner == msg.sender,
            "Not batch owner"
        );
        _;
    }

    constructor() {
        roles[msg.sender] = Role.Manufacturer;
    }

    // ---------------- ROLE MANAGEMENT ----------------

    function assignRole(address user, Role role) external {
        roles[user] = role;
    }

    // ---------------- BATCH CREATION ----------------

    function createBatch(
        string memory name, 
        string memory sku, 
        uint256 quantity, 
        Condition condition,
        string memory conditionNotes
    )
        external
        onlyRole(Role.Manufacturer)
    {
        batchCount++;

        batches[batchCount] = Batch({
            id: batchCount,
            name: name,
            sku: sku,
            quantity: quantity,
            condition: condition,
            conditionNotes: conditionNotes,
            currentOwner: msg.sender,
            status: Status.Created,
            exists: true
        });

        batchHistory[batchCount].push(
            History({
                handler: msg.sender,
                role: Role.Manufacturer,
                status: Status.Created,
                condition: condition,
                conditionNotes: conditionNotes,
                timestamp: block.timestamp
            })
        );
    }

    // ---------------- BATCH TRANSFER ----------------

    function transferBatch(
        uint256 batchId,
        address to,
        Condition currentCondition,
        string memory currentNotes
    )
        external
        batchExists(batchId)
        onlyOwner(batchId)
    {
        Role senderRole = roles[msg.sender];
        Role receiverRole = roles[to];

        require(
            (senderRole == Role.Manufacturer && receiverRole == Role.Distributor) ||
            (senderRole == Role.Distributor && receiverRole == Role.Retailer),
            "Invalid supply chain transfer"
        );

        batches[batchId].currentOwner = to;
        batches[batchId].condition = currentCondition; 
        batches[batchId].conditionNotes = currentNotes; 

        Status newStatus = Status.InTransit; 
        if (receiverRole == Role.Retailer) {
            newStatus = Status.Delivered; 
        }

        batches[batchId].status = newStatus;

        batchHistory[batchId].push(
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

    // ---------------- VIEW BATCH HISTORY ----------------

    function getBatchHistory(uint256 batchId)
        external
        view
        batchExists(batchId)
        returns (History[] memory)
    {
        return batchHistory[batchId];
    }
}