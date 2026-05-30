# Project Overview
## Main Goal
The main goal of this project is to provide a decentralized supply chain tracking application built with an Ethereum/Hardhat blockchain backend and a React frontend. It allows for role-based access control, batch minting, shipment assembly, ownership transfer, global shipment tracking, and a real-time blockchain terminal.

## Capabilities & What is done
* **Role-Based Access Control (RBAC):** Strict permission system (Admin/Manufacturer, Distributor, Retailer, Auditor) to ensure only authorized wallet addresses can perform specific actions on the smart contract.
* **Batch Minting:** Manufacturers (Role 1) can create new product batches (Level 1 asset), logging their initial state (name, sku, quantity, manufacture/expiry dates) securely on the blockchain.
* **Shipment Assembly & Packing:** Manufacturers can create logistics shipments (Level 2 asset) containing multiple batches, logging transport mode, ETA, origin, destination, condition, and hybrid off-chain hashes (e.g., manifest hash for hierarchy, compliance document hash).
* **Ownership Transfer & Auto-Status Updates:** Shipments can be transferred sequentially between supply chain entities (Manufacturer -> Distributor -> Retailer or Auditors for inspection). The smart contract records the transfer along with updated status, condition, and compliance hashes.
* **Global Shipment Tracking:** A public-facing tracking portal allows anyone to search for a shipment using its ID to view its real-time status, current owner, condition, estimated ETA, nested batches, and a complete chronological history of handlers, status changes, and timestamps.
* **Live Inventory Dashboard:** Logged-in users can view a list of assets currently under their ownership via the MyInventory component. Manufacturers also see an inventory of unpacked batches ready for shipment.
* **Real-time Blockchain Terminal:** A UI overlay displaying active blockchain logs and transactions for better user feedback.

## Database Structure (Smart Contract)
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

## Complete Project Structure & File Definitions

### Directory: `./`
Root directory containing the entire project, including backend smart contracts and frontend application.
* **`.gitignore`**: Specifies intentionally untracked files to ignore in Git.
* **`README.md`**: General project overview and setup instructions.
* **`hardhat.config.ts`**: Configuration file for Hardhat (network settings, Solidity compiler version, plugins).
* **`package-lock.json`**: Lock file for root dependencies.
* **`package.json`**: Root Node.js dependencies (Hardhat, TypeScript, etc.) and project metadata.
* **`prompt.md`**: This file, containing detailed project specifications and prompt instructions.
* **`test_query.cjs`**: Script to test querying the smart contract.
* **`tsconfig.json`**: TypeScript compiler configuration for root scripts and Hardhat setup.
* **`update_abi.cjs`**: Script to update the ABI in the frontend.

### Directory: `./contracts/`
Contains the core Solidity smart contracts.
* **`SupplyChain.sol`**: The master smart contract. Handles all backend logic: RBAC, batch creation, shipment creation and packing, sequential ownership transfers with condition and compliance hash tracking, and appending historical logs for shipments.

### Directory: `./frontend/`
The React.js frontend application.
* **`.gitignore`**: Specifies intentionally untracked files to ignore in Git.
* **`README.md`**: General project overview and setup instructions.
* **`package-lock.json`**: Lock file for frontend dependencies.
* **`package.json`**: Frontend dependencies (ethers, react-router-dom, react-hot-toast, react-icons, gsap, @gsap/react).

### Directory: `./frontend/public/`
Static assets for the web server.
* **`favicon.ico`**: The website favicon.
* **`index.html`**: The root HTML template for the React application.
* **`logo192.png`**: PWA app icon in 192x192 size.
* **`logo512.png`**: PWA app icon in 512x512 size.
* **`manifest.json`**: Web app manifest for PWA functionality.
* **`robots.txt`**: Instructions for web crawlers.

### Directory: `./frontend/src/`
Main React source code.
* **`App.js`**: Root React component. Initializes Web3, manages account/role state persistence across reloads, defines react-router-dom routes, and wraps the app with context providers/toasters.
* **`App.test.js`**: Sample tests for App.js.
* **`contract.js`**: Exports the CONTRACT_ADDRESS and ABI necessary for ethers.js to communicate with the deployed SupplyChain.sol.
* **`index.css`**: Global CSS resets and base styles.
* **`index.js`**: Mounts App.js to the root DOM node.
* **`logo.svg`**: Default React logo.
* **`reportWebVitals.js`**: Utility for measuring React performance.
* **`setupTests.js`**: Configuration for testing environment (Jest).

### Directory: `./frontend/src/components/`
Reusable UI components.
* **`AssignRole.jsx`**: Admin tool to map wallet addresses to specific Roles on the blockchain.
* **`BlockchainTerminal.jsx`**: UI component overlaying real-time blockchain transaction logs, draggable and dockable.
* **`CreateBatch.jsx`**: Form allowing Role 1 (Manufacturer) to mint new standalone batches (Level 1).
* **`CreateShipment.jsx`**: Form allowing Role 1 (Manufacturer) to pack batches into a logistics shipment (Level 2), with origin, destination, ETA, hashes, and condition.
* **`MyInventory.jsx`**: Dashboard querying and displaying all shipments currently owned by the connected wallet, and unpacked batches for manufacturers.
* **`Navbar.jsx`**: Top navigation component; handles routing, displays wallet connection status, and dynamic links based on user role.
* **`ProductHistory.jsx`**: Displays the history timeline of a product. Supports querying by ID.
* **`ProtectedRoute.jsx`**: Security wrapper for React Router to block unauthorized roles from accessing specific views.
* **`Tracking.jsx`**: Public interface to query a shipment ID and view its status, condition, nested batches, and complete History timeline. Supports URL parameter querying (?id=X).
* **`TransferShipment.jsx`**: Form to execute transferShipment on the smart contract, moving ownership to the next entity and updating status, condition, notes, and compliance hashes.
* **`UserRole.jsx`**: Utility component to display the user role in the UI.
* **`WalletConnect.jsx`**: Handles MetaMask integration, standard Web3 authentication, and displaying the connected address.

### Directory: `./frontend/src/pages/`
Top-level route views.
* **`Admin.jsx`**: Secure view housing the AssignRole component for Role 1.
* **`AuditorDashboard.jsx`**: The main control hub. Adapts UI based on role (Manufacturer sees CreateBatch, CreateShipment, TransferShipment; other roles see TransferShipment). Includes MyInventory.
* **`Dashboard.jsx`**: The main control hub. Adapts UI based on role (Manufacturer sees CreateBatch, CreateShipment, TransferShipment; other roles see TransferShipment). Includes MyInventory.
* **`Home.jsx`**: Landing page for the application.
* **`Tracking.jsx`**: Route wrapper for the public Tracking component.

### Directory: `./frontend/src/styles/`
Custom CSS styling.
* **`app.css`**: Custom component styling, cyber-themed layouts, UI themes, animations, and global overrides.

### Directory: `./frontend/src/utils/`
Helper functions.
* **`audio.js`**: Exports functions playSuccess and playError to play sounds based on transaction outcomes.

### Directory: `./ignition/deployments/chain-31337/`
Auto-generated artifacts from local deployment on Hardhat network.
* **`deployed_addresses.json`**: Stores the local contract address deployed by Ignition.
* **`journal.jsonl`**: Hardhat Ignition deployment tracking file.

### Directory: `./ignition/deployments/chain-31337/artifacts/`
Auto-generated artifacts from local deployment on Hardhat network.
* **`SupplyChainModule#SupplyChain.json`**: Contains the compiled ABI and bytecode for the frontend to use.

### Directory: `./ignition/deployments/chain-31337/build-info/`
Auto-generated artifacts from local deployment on Hardhat network.
* **`solc-0_8_28-b02b6b6aa230138f4cc4b444c5072a469e4c160a.json`**: Hardhat Ignition deployment compiler metadata file.

### Directory: `./ignition/modules/`
Contains Ignition modules defining deployment tasks.
* **`SupplyChain.ts`**: Deployment script definition for SupplyChain.sol.

### Directory: `./scripts/`
Contains custom utility scripts.
* **`deploy.ts`**: Standard Hardhat deployment script to deploy the SupplyChain contract to a network (e.g., Sepolia) and log the address.

update prompt.md file in root folder containing everything, our main goal, complete project structure in detail including every file and folder (except node_modules), what is done in the project and what can it do, its capabilities and first read every file then define each file in detail about what it does and define each folder about what it does and database structure and in the end of the file copy this prompt and do not copy anything beyond this line