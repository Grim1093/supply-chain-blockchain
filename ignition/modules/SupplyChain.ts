import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const SupplyChainModule = buildModule("SupplyChainModule", (m) => {
  const supplyChain = m.contract("SupplyChain");
  
  const owners = [
    "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
    "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
    "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"
  ];
  const requiredApprovals = 2;

  const governanceWallet = m.contract("GovernanceWallet", [owners, requiredApprovals, supplyChain], {
    after: [supplyChain]
  });

  // Transfer admin to governance wallet
  m.call(supplyChain, "transferAdmin", [governanceWallet], {
    after: [governanceWallet]
  });

  return { supplyChain, governanceWallet };
});

export default SupplyChainModule;
