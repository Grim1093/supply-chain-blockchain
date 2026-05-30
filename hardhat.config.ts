import "@nomicfoundation/hardhat-ignition";
import "@nomicfoundation/hardhat-ethers";
import { defineConfig } from "hardhat/config";
import * as dotenv from "dotenv";
import HardhatIgnitionEthersPlugin from "@nomicfoundation/hardhat-ignition-ethers";

// 🔹 Load environment variables from .env file
dotenv.config();

export default defineConfig({
  plugins: [HardhatIgnitionEthersPlugin],
  solidity: {
    version: "0.8.28",
  },
  networks: {
    // 1. Localhost (Keep this for local testing)
    localhost: {
      type: "http",
      url: "http://127.0.0.1:8545",
    },
    // 2. Sepolia (The Public Testnet)
    sepolia: {
      type: "http",
      chainType: "l1",
      url:"https://eth-sepolia.g.alchemy.com/v2/spHgiw_YXR73bjB3ogwgN" , // Reads from .env
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [], // Reads from .env
  },
  
}
}
);