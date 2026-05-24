import { ethers } from "hardhat";

async function main() {
  console.log("Deploying SupplyChain contract to Sepolia...");

  // 1. Get the contract factory
  const SupplyChain = await ethers.getContractFactory("SupplyChain");

  // 2. Trigger the deployment
  const supplyChain = await SupplyChain.deploy();

  // 3. Wait for it to finish (this takes time on Sepolia!)
  await supplyChain.waitForDeployment();

  console.log("✅ Contract Deployed!");
  console.log(`👉 CONTRACT ADDRESS: ${await supplyChain.getAddress()}`);
  console.log("   (Save this address for your frontend!)");
}

// Handle errors
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});