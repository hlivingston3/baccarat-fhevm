import { ethers } from "hardhat";

async function main() {
  console.log("Deploying FHEBaccaratGame to Sepolia...");

  const FHEBaccaratGame = await ethers.getContractFactory("FHEBaccaratGame");
  const fheBaccarat = await FHEBaccaratGame.deploy();
  await fheBaccarat.waitForDeployment();

  const address = await fheBaccarat.getAddress();
  console.log(`FHEBaccaratGame deployed to: ${address}`);

  console.log("Deployment complete!");
  console.log(`Contract Address: ${address}`);
  console.log("Copy this address to your frontend configuration.");
  console.log("You can fund the contract later by sending ETH to this address.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
