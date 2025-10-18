import { HardhatRuntimeEnvironment } from "hardhat/types";
import { DeployFunction } from "hardhat-deploy/types";

const deployFHEBaccarat: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  console.log("Deploying FHEBaccaratGame...");

  const fheBaccarat = await deploy("FHEBaccaratGame", {
    from: deployer,
    args: [],
    log: true,
    waitConfirmations: 1,
  });

  console.log(`FHEBaccaratGame deployed to: ${fheBaccarat.address}`);

  // Fund the contract with some ETH for house balance
  const [deployerSigner] = await hre.ethers.getSigners();
  const fundTx = await deployerSigner.sendTransaction({
    to: fheBaccarat.address,
    value: hre.ethers.parseEther("0.1"), // Fund with 0.1 ETH
  });
  await fundTx.wait();
  console.log(`Funded contract with 0.1 ETH. Transaction: ${fundTx.hash}`);

  return true;
};

deployFHEBaccarat.tags = ["FHEBaccaratGame"];

export default deployFHEBaccarat;
