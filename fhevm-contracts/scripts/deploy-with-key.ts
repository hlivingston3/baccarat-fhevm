import { ethers } from "hardhat";

async function main() {
  console.log("Deploying FHEBaccaratGame to Sepolia with private key...");

  // Use the provided private key
  const privateKey = "0x020a24f938c06cafed65ac3b4a7d6711d99464d64048fa229ed363c6fc4da35d";
  const wallet = new ethers.Wallet(privateKey, ethers.provider);
  
  console.log(`Using wallet: ${wallet.address}`);
  
  // Check balance
  const balance = await ethers.provider.getBalance(wallet.address);
  console.log(`Balance: ${ethers.formatEther(balance)} ETH`);

  const FHEBaccaratGame = await ethers.getContractFactory("FHEBaccaratGame");
  const fheBaccarat = await FHEBaccaratGame.connect(wallet).deploy();
  await fheBaccarat.waitForDeployment();

  const address = await fheBaccarat.getAddress();
  console.log(`FHEBaccaratGame deployed to: ${address}`);

  console.log("Deployment complete!");
  console.log(`Contract Address: ${address}`);
  console.log("Copy this address to your frontend configuration.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
