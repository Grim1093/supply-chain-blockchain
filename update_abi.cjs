const fs = require('fs');
const path = require('path');

const chainDir = 'ignition/deployments/chain-31337';
const deployedAddresses = JSON.parse(fs.readFileSync(path.join(chainDir, 'deployed_addresses.json'), 'utf8'));

const scAddress = deployedAddresses['SupplyChainModule#SupplyChain'];
const gwAddress = deployedAddresses['SupplyChainModule#GovernanceWallet'];

const scArtifact = JSON.parse(fs.readFileSync(path.join(chainDir, 'artifacts/SupplyChainModule#SupplyChain.json'), 'utf8'));
const gwArtifact = JSON.parse(fs.readFileSync(path.join(chainDir, 'artifacts/SupplyChainModule#GovernanceWallet.json'), 'utf8'));

const content = `export const CONTRACT_ADDRESS = "${scAddress}";
export const ABI = ${JSON.stringify(scArtifact.abi, null, 2)};

export const GOVERNANCE_ADDRESS = "${gwAddress}";
export const GOVERNANCE_ABI = ${JSON.stringify(gwArtifact.abi, null, 2)};
`;

fs.writeFileSync('frontend/src/contract.js', content);
