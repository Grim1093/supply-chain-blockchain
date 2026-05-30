const fs = require('fs');
const artifact = JSON.parse(fs.readFileSync('ignition/deployments/chain-31337/artifacts/SupplyChainModule#SupplyChain.json', 'utf8'));
const address = '0x5FbDB2315678afecb367f032d93F642f64180aa3';
const content = `export const CONTRACT_ADDRESS = "${address}";\n\nexport const ABI = ${JSON.stringify(artifact.abi, null, 2)};\n`;
fs.writeFileSync('frontend/src/contract.js', content);
