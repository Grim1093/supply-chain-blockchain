# Supply Chain Blockchain Project Prompt

## **🎯 Main Goal**

The primary objective of this project is to build a decentralized, transparent, and secure supply chain tracking application using blockchain technology (Ethereum/Hardhat) and a React frontend. It ensures the traceability of products from the manufacturer to the retailer, preventing counterfeiting, automating status updates, and strictly enforcing role-based access control.

## **✨ Capabilities & Features**

* **Role-Based Access Control (RBAC):** Strict permission system (Admin/Manufacturer, Distributor, Retailer, Auditor) to ensure only authorized wallet addresses can perform specific actions on the smart contract.
* **Batch Minting:** Manufacturers (Role 1) can create new product batches (Level 1 asset), logging their initial state (name, sku, quantity, manufacture/expiry dates) securely on the blockchain.
* **Shipment Assembly & Packing:** Manufacturers can create logistics shipments (Level 2 asset) containing multiple batches, logging transport mode, ETA, origin, destination, condition, and hybrid off-chain hashes (e.g., manifest hash for hierarchy, compliance document hash).
* **Ownership Transfer & Auto-Status Updates:** Shipments can be transferred sequentially between supply chain entities (Manufacturer -> Distributor -> Retailer or Auditors for inspection). The smart contract records the transfer along with updated status, condition, and compliance hashes.
* **Global Shipment Tracking:** A public-facing tracking portal allows anyone to search for a shipment using its ID to view its real-time status, current owner, condition, estimated ETA, nested batches, and a complete chronological history of handlers, status changes, and timestamps.
* **Live Inventory Dashboard:** Logged-in users can view a list of assets currently under their ownership via the MyInventory component. Manufacturers also see an inventory of unpacked batches ready for shipment.
* **Real-time Blockchain Terminal:** A UI overlay displaying active blockchain logs and transactions for better user feedback.

## **🗄️ Database Structure (Smart Contract)**

The Ethereum blockchain acts as the immutable database. State is managed in `contracts/SupplyChain.sol` via the following structures:

**Enums:**

* `Role`: None (0), Manufacturer (1), Distributor (2), Retailer (3), Auditor (4).
* `Status`: Created (0), Packed (1), PickedUp (2), InTransit (3), Delayed (4), HeldForInspection (5), Delivered (6), Returned (7), Lost (8), Damaged (9).
* `Condition`: Excellent (0), Good (1), Fair (2), Damaged (3).

**Structs:**

* `Batch`:
  * `id` (uint256): Unique identifier.
  * `name` (string): Product name.
  * `sku` (string): Product SKU.
  * `quantity` (uint256): Quantity in the batch.
  * `manufactureDate` (uint256): Timestamp of manufacture.
  * `expiryDate` (uint256): Timestamp of expiry.
  * `isPacked` (bool): Flag checking if batch is packed into a shipment.
  * `exists` (bool): Validation flag.

* `Shipment`:
  * `id` (uint256): Unique identifier.
  * `batchIds` (uint256[]): Array of batch IDs packed in the shipment.
  * `origin` (string): Origin location.
  * `destination` (string): Destination location.
  * `transportMode` (string): "Air", "Sea", "Ground", etc.
  * `etaTimestamp` (uint256): Expected Time of Arrival timestamp.
  * `hierarchyManifestHash` (string): IPFS CID for nested structural data.
  * `complianceDocsHash` (string): IPFS CID for related documents.
  * `currentOwner` (address): Wallet address of the current holder.
  * `status` (Status): Current state.
  * `condition` (Condition): Current condition.
  * `conditionNotes` (string): Notes about the condition.
  * `exists` (bool): Validation flag.

* `History`:
  * `handler` (address): Wallet address that handled the shipment.
  * `role` (Role): Role of the handler.
  * `status` (Status): Status at the time of handling.
  * `condition` (Condition): Condition of the shipment at the time of handling.
  * `conditionNotes` (string): Notes about the condition.
  * `timestamp` (uint256): Block timestamp.

**Mappings (Tables):**

* `batches`: `mapping(uint256 => Batch)` - Retrieves a batch by ID.
* `shipments`: `mapping(uint256 => Shipment)` - Retrieves a shipment by ID.
* `shipmentHistory`: `mapping(uint256 => History[])` - Retrieves the lifecycle timeline by shipment ID.
* `roles`: `mapping(address => Role)` - Defines permissions for specific wallet addresses.

## **📂 Complete Project Structure & File Definitions**

### **Root Directory**

* **`.gitignore`**: Specifies intentionally untracked files to ignore in Git.
* **`README.md`**: General project overview and setup instructions.
* **`hardhat.config.ts`**: Configuration file for Hardhat (network settings, Solidity compiler version, plugins).
* **`package.json`**, **`package-lock.json`**: Root Node.js dependencies (Hardhat, TypeScript, etc.) and project metadata.
* **`prompt.md`**: This file, containing detailed project specifications and prompt instructions.
* **`tsconfig.json`**: TypeScript compiler configuration for root scripts and Hardhat setup.
* **`contracts/`**: Contains the core Solidity smart contracts.
  * `SupplyChain.sol`: The master smart contract. Handles all backend logic: RBAC, batch creation, shipment creation and packing, sequential ownership transfers with condition and compliance hash tracking, and appending historical logs for shipments.
* **`frontend/`**: The React.js frontend application.
  * **`.gitignore`**: Git ignore rules specific to the frontend project.
  * **`README.md`**: Frontend-specific README.
  * **`package.json`**, **`package-lock.json`**: Frontend dependencies (ethers, react-router-dom, react-hot-toast, react-icons, gsap, @gsap/react).
  * **`public/`**: Static assets for the web server.
    * `favicon.ico`: The website favicon.
    * `logo192.png`, `logo512.png`: PWA app icons in different sizes.
    * `index.html`: The root HTML template for the React application.
    * `manifest.json`: Web app manifest for PWA functionality.
    * `robots.txt`: Instructions for web crawlers.
  * **`src/`**: Main React source code.
    * `App.js`: Root React component. Initializes Web3, manages account/role state persistence across reloads, defines `react-router-dom` routes, and wraps the app with context providers/toasters.
    * `App.test.js`: Sample tests for `App.js`.
    * `contract.js`: Exports the `CONTRACT_ADDRESS` and `ABI` necessary for `ethers.js` to communicate with the deployed `SupplyChain.sol`.
    * `index.css`: Global CSS resets and base styles.
    * `index.js`: Mounts `App.js` to the root DOM node.
    * `logo.svg`: Default React logo.
    * `reportWebVitals.js`: Utility for measuring React performance.
    * `setupTests.js`: Configuration for testing environment (Jest).
    * **`components/`**: Reusable UI components.
      * `AssignRole.jsx`: Admin tool to map wallet addresses to specific Roles on the blockchain.
      * `BlockchainTerminal.jsx`: UI component overlaying real-time blockchain transaction logs, draggable and dockable.
      * `CreateBatch.jsx`: Form allowing Role 1 (Manufacturer) to mint new standalone batches (Level 1).
      * `CreateShipment.jsx`: Form allowing Role 1 (Manufacturer) to pack batches into a logistics shipment (Level 2), with origin, destination, ETA, hashes, and condition.
      * `MyInventory.jsx`: Dashboard querying and displaying all shipments currently owned by the connected wallet, and unpacked batches for manufacturers.
      * `Navbar.jsx`: Top navigation component; handles routing, displays wallet connection status, and dynamic links based on user role.
      * `ProductHistory.jsx`: Displays the history timeline of a product. Supports querying by ID.
      * `ProtectedRoute.jsx`: Security wrapper for React Router to block unauthorized roles from accessing specific views.
      * `Tracking.jsx`: Public interface to query a shipment ID and view its status, condition, nested batches, and complete History timeline. Supports URL parameter querying (`?id=X`).
      * `TransferShipment.jsx`: Form to execute `transferShipment` on the smart contract, moving ownership to the next entity and updating status, condition, notes, and compliance hashes.
      * `UserRole.jsx`: Utility component to display the user role in the UI.
      * `WalletConnect.jsx`: Handles MetaMask integration, standard Web3 authentication, and displaying the connected address.
    * **`pages/`**: Top-level route views.
      * `Admin.jsx`: Secure view housing the `AssignRole` component for Role 1.
      * `Dashboard.jsx`: The main control hub. Adapts UI based on role (Manufacturer sees CreateBatch, CreateShipment, TransferShipment; other roles see TransferShipment). Includes `MyInventory`.
      * `Home.jsx`: Landing page for the application.
      * `Tracking.jsx`: Route wrapper for the public `Tracking` component.
    * **`styles/`**: Custom CSS styling.
      * `app.css`: Custom component styling, cyber-themed layouts, UI themes, animations, and global overrides.
    * **`utils/`**: Helper functions.
      * `audio.js`: Exports functions `playSuccess` and `playError` to play sounds based on transaction outcomes.
* **`ignition/`**: Hardhat Ignition configuration for declarative and structured deployments.
  * **`modules/`**:
    * `SupplyChain.ts`: Deployment script definition for `SupplyChain.sol`.
  * **`deployments/chain-31337/`**: Auto-generated artifacts from local deployment on Hardhat network.
    * `artifacts/SupplyChainModule#SupplyChain.json`: Contains the compiled ABI and bytecode for the frontend to use.
    * `deployed_addresses.json`: Stores the local contract address deployed by Ignition.
    * `journal.jsonl`, `build-info/`: Hardhat Ignition deployment tracking and compiler metadata files.
* **`scripts/`**: Contains custom utility scripts.
  * `deploy.ts`: Standard Hardhat deployment script to deploy the `SupplyChain` contract to a network (e.g., Sepolia) and log the address.

update prompt.md file in root folder containing everything, our main goal, complete project structure in detail including every file and folder (except node_modules), what is done in the project and what can it do, its capabilities and first read every file then define each file in detail about what it does and define each folder about what it does and database structure and in the end of the file copy this prompt and do not copy anything beyond this line
