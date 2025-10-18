import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const deployedBaccarat = await deploy("FHEBaccaratGame", {
    from: deployer,
    log: true,
  });

  console.log(`FHEBaccaratGame contract: `, deployedBaccarat.address);
};
export default func;
func.id = "deploy_fheBaccarat";
func.tags = ["FHEBaccaratGame"];
