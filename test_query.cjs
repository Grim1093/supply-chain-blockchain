const { ethers } = require("ethers");
const fs = require("fs");

async function main() {
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  const code = await provider.getCode("0x5FbDB2315678afecb367f032d93F642f64180aa3");
  console.log("Code length:", code.length);

  const artifact = JSON.parse(fs.readFileSync('ignition/deployments/chain-31337/artifacts/SupplyChainModule#SupplyChain.json', 'utf8'));
  const contract = new ethers.Contract("0x5FbDB2315678afecb367f032d93F642f64180aa3", artifact.abi, provider);

  const count = await contract.shipmentCount();
  console.log("Shipment Count:", count.toString());
  
  if (count > 0) {
      try {
          const batches = await contract.getShipmentBatches(1);
          console.log("Batches:", batches);
      } catch (e) {
          console.log("Error:", e.message);
      }
  }
}
main();
