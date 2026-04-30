const fs = require('fs');
const path = require('path');
const hre = require("hardhat");

async function main() {
  console.log("Deploying RWA Tokenization contracts...\n");

  const [deployer] = await hre.ethers.getSigners();
  console.log(`Deploying contracts with account: ${deployer.address}\n`);

  // Get account balance
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`Account balance: ${hre.ethers.formatEther(balance)} ETH\n`);

  // Deploy MockETH
  console.log("1. Deploying MockETH...");
  const MockETH = await hre.ethers.getContractFactory("MockETH");
  const mockETH = await MockETH.deploy();
  await mockETH.waitForDeployment();
  const mockETHAddress = await mockETH.getAddress();
  console.log(`✓ MockETH deployed at: ${mockETHAddress}\n`);

  // Deploy RWAToken
  console.log("2. Deploying RWAToken...");
  const RWAToken = await hre.ethers.getContractFactory("RWAToken");
  const rwaToken = await RWAToken.deploy("RWA Token", "RWA");
  await rwaToken.waitForDeployment();
  const rwaTokenAddress = await rwaToken.getAddress();
  console.log(`✓ RWAToken deployed at: ${rwaTokenAddress}\n`);

  // Deploy Treasury
  console.log("3. Deploying Treasury...");
  const Treasury = await hre.ethers.getContractFactory("Treasury");
  const treasury = await Treasury.deploy(rwaTokenAddress, mockETHAddress);
  await treasury.waitForDeployment();
  const treasuryAddress = await treasury.getAddress();
  console.log(`✓ Treasury deployed at: ${treasuryAddress}\n`);

  // Setup permissions
  console.log("4. Setting up permissions...");
  let tx = await rwaToken.setTreasury(treasuryAddress);
  await tx.wait();
  console.log(`✓ Treasury set as RWAToken minter\n`);

  // Mint mock tokens to deployer for testing
  console.log("5. Minting test tokens...");
  const testAmount = hre.ethers.parseEther("1000");
  tx = await mockETH.mint(deployer.address, testAmount);
  await tx.wait();
  console.log(`✓ Minted 1000 MockETH to deployer\n`);

  // Save deployment info
  const deploymentInfo = {
    network: hre.network.name,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      MockETH: mockETHAddress,
      RWAToken: rwaTokenAddress,
      Treasury: treasuryAddress,
    },
  };

  const deploymentPath = path.join(__dirname, '../deployments.json');
  fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
  console.log("Deployment info saved to deployments.json\n");

  // Update backend .env
  const envContent = `RPC_URL=${
    hre.network.config.url || 'http://127.0.0.1:8545'
  }
RWA_TOKEN_ADDRESS=${rwaTokenAddress}
TREASURY_ADDRESS=${treasuryAddress}
PORT=3000
`;
  
  const backendEnvPath = path.join(__dirname, '../backend/.env');
  fs.writeFileSync(backendEnvPath, envContent);
  console.log("Backend .env updated\n");

  // Print summary
  console.log("========================================");
  console.log("Deployment Complete!");
  console.log("========================================");
  console.log(`Network: ${hre.network.name}`);
  console.log(`Deployer: ${deployer.address}`);
  console.log(`MockETH: ${mockETHAddress}`);
  console.log(`RWAToken: ${rwaTokenAddress}`);
  console.log(`Treasury: ${treasuryAddress}`);
  console.log("========================================\n");

  console.log("Next steps:");
  console.log("1. Run backend: npm run backend:dev");
  console.log("2. Test API endpoints at http://localhost:3000");
  console.log("\nExample API calls:");
  console.log(`  curl http://localhost:3000/token/info`);
  console.log(`  curl http://localhost:3000/treasury/info`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
