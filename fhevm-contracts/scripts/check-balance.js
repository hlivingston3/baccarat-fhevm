const { ethers } = require("hardhat");

async function main() {
  const provider = ethers.provider;
  const privateKey = "0x020a24f938c06cafed65ac3b4a7d6711d99464d64048fa229ed363c6fc4da35d";
  const wallet = new ethers.Wallet(privateKey, provider);
  
  console.log("Wallet Address:", wallet.address);
  
  const balance = await provider.getBalance(wallet.address);
  console.log("Balance:", ethers.formatEther(balance), "ETH");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
