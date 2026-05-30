import test from 'node:test';
import assert from 'node:assert/strict';
import { ethers } from "ethers";
import fs from "fs";

test("Supply Chain Protocol: End-to-End Test Suite", async (t) => {
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  
  const owner1 = new ethers.Wallet("0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80", provider);
  const owner2 = new ethers.Wallet("0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d", provider);
  const owner3 = new ethers.Wallet("0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a", provider);
  const manufacturer = new ethers.Wallet("0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6", provider);
  const distributor = new ethers.Wallet("0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a", provider);
  const retailer = new ethers.Wallet("0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba", provider);
  const auditor = new ethers.Wallet("0x92db14e403b83dfe3df233f83dfa3a0d7096f21ca9b0d6d6b8d88b2b4ec1564e", provider);
  const outsider = new ethers.Wallet("0x4bbbf85ce3377467afe5d46f804f221813b2bb87f24d81f60f1fcdbf7cbf4356", provider);

  const Roles = { None: 0, Manufacturer: 1, Distributor: 2, Retailer: 3, Auditor: 4 };
  const Status = { Created: 0, Packed: 1, PickedUp: 2, InTransit: 3, Delayed: 4, HeldForInspection: 5, Delivered: 6, Returned: 7, Lost: 8, Damaged: 9 };
  const Condition = { Excellent: 0, Good: 1, Fair: 2, Damaged: 3 };
  const VerifStatus = { Pending: 0, Verified: 1, Rejected: 2, Suspicious: 3 };
  const ProposalType = { AssignRole: 0, RevokeRole: 1, Pause: 2, Unpause: 3, AddOwner: 4, RemoveOwner: 5 };

  let supplyChain, governanceWallet;

  await t.test("0. Setup (Deploy Contracts)", async () => {
    const scArtifact = JSON.parse(fs.readFileSync('artifacts/contracts/SupplyChain.sol/SupplyChain.json', 'utf8'));
    const gwArtifact = JSON.parse(fs.readFileSync('artifacts/contracts/GovernanceWallet.sol/GovernanceWallet.json', 'utf8'));

    const scFactory = new ethers.ContractFactory(scArtifact.abi, scArtifact.bytecode, owner1);
    supplyChain = await scFactory.deploy();
    await supplyChain.waitForDeployment();

    const gwFactory = new ethers.ContractFactory(gwArtifact.abi, gwArtifact.bytecode, owner1);
    const owners = [owner1.address, owner2.address, owner3.address];
    governanceWallet = await gwFactory.deploy(owners, 2, await supplyChain.getAddress());
    await governanceWallet.waitForDeployment();

    const tx = await supplyChain.connect(owner1).transferAdmin(await governanceWallet.getAddress());
    await tx.wait();

    console.log("Expected Admin:", await governanceWallet.getAddress());
    console.log("Actual Admin:", await supplyChain.admin());
  });

  await t.test("1. Governance & Multi-Sig Integration", async () => {
    assert.equal(await governanceWallet.requiredApprovals(), 2n);
    assert.equal(await governanceWallet.isOwner(owner1.address), true);
    assert.equal(await governanceWallet.isOwner(outsider.address), false);

    // Assign Manufacturer
    let tx = await governanceWallet.connect(owner1).submitProposal(ProposalType.AssignRole, manufacturer.address, Roles.Manufacturer);
    await tx.wait();
    let propId = await governanceWallet.proposalCount();
    tx = await governanceWallet.connect(owner2).approveProposal(propId);
    await tx.wait();
    
    let p = await governanceWallet.proposals(propId);
    assert.equal(p.executed, true);
    assert.equal(await supplyChain.roles(manufacturer.address), BigInt(Roles.Manufacturer));

    // Assign Distributor
    tx = await governanceWallet.connect(owner1).submitProposal(ProposalType.AssignRole, distributor.address, Roles.Distributor);
    await tx.wait();
    tx = await governanceWallet.connect(owner3).approveProposal(await governanceWallet.proposalCount());
    await tx.wait();
    
    // Assign Retailer
    tx = await governanceWallet.connect(owner2).submitProposal(ProposalType.AssignRole, retailer.address, Roles.Retailer);
    await tx.wait();
    tx = await governanceWallet.connect(owner1).approveProposal(await governanceWallet.proposalCount());
    await tx.wait();

    // Assign Auditor
    tx = await governanceWallet.connect(owner3).submitProposal(ProposalType.AssignRole, auditor.address, Roles.Auditor);
    await tx.wait();
    tx = await governanceWallet.connect(owner2).approveProposal(await governanceWallet.proposalCount());
    await tx.wait();

    assert.equal(await supplyChain.roles(distributor.address), BigInt(Roles.Distributor));
    assert.equal(await supplyChain.roles(retailer.address), BigInt(Roles.Retailer));
    assert.equal(await supplyChain.roles(auditor.address), BigInt(Roles.Auditor));

    // Negative Test: Prevent single owner execution
    tx = await governanceWallet.connect(owner1).submitProposal(ProposalType.Pause, ethers.ZeroAddress, 0);
    await tx.wait();
    propId = await governanceWallet.proposalCount();
    p = await governanceWallet.proposals(propId);
    assert.equal(p.executed, false);
    assert.equal(await supplyChain.paused(), false);
  });

  await t.test("2. Facilities & Infrastructure", async () => {
    const tx = await supplyChain.connect(manufacturer).registerFacility("Origin Factory", "40.7128,-74.0060", "Factory");
    await tx.wait();
    const fac = await supplyChain.facilities(1);
    assert.equal(fac.name, "Origin Factory");
    assert.equal(fac.owner, manufacturer.address);
  });

  await t.test("3. Asset Granularity (Batches)", async () => {
    const tx = await supplyChain.connect(manufacturer).createBatch("B-100", "L-20", "SUP-XYZ", "iPhone 16", "IPH-16", 500, 1700000000, 1800000000);
    await tx.wait();
    const batch = await supplyChain.batches(1);
    assert.equal(batch.batchNumber, "B-100");
    assert.equal(batch.sku, "IPH-16");
    assert.equal(batch.isPacked, false);

    try {
      await supplyChain.connect(distributor).createBatch("B-101", "L-21", "SUP-XYZ", "iPad", "IPD-10", 100, 1700000000, 1800000000);
      assert.fail("Should have reverted");
    } catch (error) {
      assert.ok(error.message.includes("revert"));
    }
  });

  await t.test("4. Logistics (Shipment Creation)", async () => {
    const tx = await supplyChain.connect(manufacturer).createShipment(
      [1], "Origin Factory", "NYC Hub", [1], "Truck", 1750000000, "hash1", "hash2", Condition.Excellent, "Packed safely"
    );
    await tx.wait();
    
    const shipment = await supplyChain.shipments(1);
    assert.equal(shipment.currentOwner, manufacturer.address);
    assert.equal(shipment.status, BigInt(Status.Packed));

    const batch = await supplyChain.batches(1);
    assert.equal(batch.isPacked, true);

    try {
      await supplyChain.connect(manufacturer).createShipment(
        [1], "Origin Factory", "NYC Hub", [1], "Truck", 1750000000, "hash1", "hash2", Condition.Excellent, "Packing again"
      );
      assert.fail("Should have reverted");
    } catch (error) {
      assert.ok(error.message.includes("revert"));
    }
  });

  await t.test("5. Custody Transfers & Supply Chain Hops", async () => {
    const tx = await supplyChain.connect(manufacturer).transferShipment(
      1, distributor.address, Status.InTransit, Condition.Excellent, "Handed over to carrier", "hash3"
    );
    await tx.wait();
    
    const shipment = await supplyChain.shipments(1);
    assert.equal(shipment.currentOwner, distributor.address);
    assert.equal(shipment.status, BigInt(Status.InTransit));

    try {
      await supplyChain.connect(distributor).transferShipment(
        1, outsider.address, Status.Delivered, Condition.Good, "Skipping chain", "hash4"
      );
      assert.fail("Should have reverted");
    } catch (error) {
      assert.ok(error.message.includes("revert"));
    }
  });

  await t.test("6. Security Hard Locks & Auditing", async () => {
    const tx = await supplyChain.connect(auditor).auditShipment(1, VerifStatus.Suspicious, "audit-hash", "Found tampering");
    await tx.wait();
    
    assert.equal(await supplyChain.shipmentVerificationStatus(1), BigInt(VerifStatus.Suspicious));

    try {
      await supplyChain.connect(distributor).transferShipment(
        1, retailer.address, Status.Delivered, Condition.Good, "Trying to deliver anyway", "hash5"
      );
      assert.fail("Should have reverted");
    } catch (error) {
      assert.ok(error.message.includes("revert"));
    }
  });
});
