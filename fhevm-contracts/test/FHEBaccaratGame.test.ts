import { expect } from "chai";
import { ethers } from "hardhat";
import { FHEBaccaratGame } from "../typechain-types";

describe("FHEBaccaratGame", function () {
  let fheBaccarat: FHEBaccaratGame;
  let owner: any;
  let player1: any;
  let player2: any;

  beforeEach(async function () {
    [owner, player1, player2] = await ethers.getSigners();

    const FHEBaccaratGame = await ethers.getContractFactory("FHEBaccaratGame");
    fheBaccarat = await FHEBaccaratGame.deploy();
    await fheBaccarat.waitForDeployment();

    // Fund the contract
    await owner.sendTransaction({
      to: await fheBaccarat.getAddress(),
      value: ethers.parseEther("1.0")
    });
  });

  describe("Deployment", function () {
    it("Should set the correct owner", async function () {
      expect(await fheBaccarat.owner()).to.equal(owner.address);
    });

    it("Should have correct initial betting limits", async function () {
      expect(await fheBaccarat.minBet()).to.equal(ethers.parseEther("0.001"));
      expect(await fheBaccarat.maxBet()).to.equal(ethers.parseEther("0.05"));
    });

    it("Should have contract balance", async function () {
      const balance = await ethers.provider.getBalance(await fheBaccarat.getAddress());
      expect(balance).to.equal(ethers.parseEther("1.0"));
    });
  });

  describe("Traditional Betting", function () {
    it("Should allow placing a bet on PLAYER", async function () {
      const betAmount = ethers.parseEther("0.01");
      
      await expect(
        fheBaccarat.connect(player1).placeBet(0, { value: betAmount })
      ).to.emit(fheBaccarat, "GameStarted");
    });

    it("Should allow placing a bet on BANKER", async function () {
      const betAmount = ethers.parseEther("0.01");
      
      await expect(
        fheBaccarat.connect(player1).placeBet(1, { value: betAmount })
      ).to.emit(fheBaccarat, "GameStarted");
    });

    it("Should allow placing a bet on TIE", async function () {
      const betAmount = ethers.parseEther("0.01");
      
      await expect(
        fheBaccarat.connect(player1).placeBet(2, { value: betAmount })
      ).to.emit(fheBaccarat, "GameStarted");
    });

    it("Should reject bets below minimum", async function () {
      const betAmount = ethers.parseEther("0.0005");
      
      await expect(
        fheBaccarat.connect(player1).placeBet(0, { value: betAmount })
      ).to.be.revertedWith("Bet amount too low");
    });

    it("Should reject bets above maximum", async function () {
      const betAmount = ethers.parseEther("0.1");
      
      await expect(
        fheBaccarat.connect(player1).placeBet(0, { value: betAmount })
      ).to.be.revertedWith("Bet amount too high");
    });
  });

  describe("Game Flow", function () {
    it("Should complete a full game and emit all events", async function () {
      const betAmount = ethers.parseEther("0.01");
      
      const tx = await fheBaccarat.connect(player1).placeBet(0, { value: betAmount });
      const receipt = await tx.wait();

      // Check that game was created
      const gameCount = await fheBaccarat.getPlayerGameCount(player1.address);
      expect(gameCount).to.equal(1);

      // Check game details
      const game = await fheBaccarat.getGame(player1.address, 0);
      expect(game.player).to.equal(player1.address);
      expect(game.betAmount).to.equal(betAmount);
      expect(game.completed).to.be.true;
      expect(game.playerCards.length).to.be.greaterThan(1);
      expect(game.bankerCards.length).to.be.greaterThan(1);
    });

    it("Should track multiple games for a player", async function () {
      const betAmount = ethers.parseEther("0.01");
      
      await fheBaccarat.connect(player1).placeBet(0, { value: betAmount });
      await fheBaccarat.connect(player1).placeBet(1, { value: betAmount });
      await fheBaccarat.connect(player1).placeBet(2, { value: betAmount });

      const gameCount = await fheBaccarat.getPlayerGameCount(player1.address);
      expect(gameCount).to.equal(3);
    });

    it("Should calculate scores correctly", async function () {
      const betAmount = ethers.parseEther("0.01");
      
      await fheBaccarat.connect(player1).placeBet(0, { value: betAmount });
      
      const game = await fheBaccarat.getGame(player1.address, 0);
      
      // Scores should be between 0-9
      expect(game.playerScore).to.be.lessThan(10);
      expect(game.bankerScore).to.be.lessThan(10);
    });
  });

  describe("Payouts", function () {
    it("Should calculate correct payout for PLAYER bet", async function () {
      const betAmount = ethers.parseEther("0.01");
      const expectedPayout = ethers.parseEther("0.02"); // 2x
      
      const payout = await fheBaccarat.calculatePayout(betAmount, 0);
      expect(payout).to.equal(expectedPayout);
    });

    it("Should calculate correct payout for BANKER bet", async function () {
      const betAmount = ethers.parseEther("0.01");
      const expectedPayout = ethers.parseEther("0.0195"); // 1.95x
      
      const payout = await fheBaccarat.calculatePayout(betAmount, 1);
      expect(payout).to.equal(expectedPayout);
    });

    it("Should calculate correct payout for TIE bet", async function () {
      const betAmount = ethers.parseEther("0.01");
      const expectedPayout = ethers.parseEther("0.09"); // 9x
      
      const payout = await fheBaccarat.calculatePayout(betAmount, 2);
      expect(payout).to.equal(expectedPayout);
    });
  });

  describe("Owner Functions", function () {
    it("Should allow owner to update betting limits", async function () {
      await fheBaccarat.setBettingLimits(
        ethers.parseEther("0.005"),
        ethers.parseEther("0.1")
      );

      expect(await fheBaccarat.minBet()).to.equal(ethers.parseEther("0.005"));
      expect(await fheBaccarat.maxBet()).to.equal(ethers.parseEther("0.1"));
    });

    it("Should not allow non-owner to update betting limits", async function () {
      await expect(
        fheBaccarat.connect(player1).setBettingLimits(
          ethers.parseEther("0.005"),
          ethers.parseEther("0.1")
        )
      ).to.be.reverted;
    });

    it("Should allow owner to pause contract", async function () {
      await fheBaccarat.pause();
      
      await expect(
        fheBaccarat.connect(player1).placeBet(0, { value: ethers.parseEther("0.01") })
      ).to.be.reverted;
    });

    it("Should allow owner to unpause contract", async function () {
      await fheBaccarat.pause();
      await fheBaccarat.unpause();
      
      await expect(
        fheBaccarat.connect(player1).placeBet(0, { value: ethers.parseEther("0.01") })
      ).to.not.be.reverted;
    });

    it("Should allow owner to withdraw house balance", async function () {
      // Play some games to build house balance
      await fheBaccarat.connect(player1).placeBet(0, { value: ethers.parseEther("0.01") });
      
      const houseBalance = await fheBaccarat.houseBalance();
      
      if (houseBalance > 0) {
        await fheBaccarat.withdraw(houseBalance);
        expect(await fheBaccarat.houseBalance()).to.equal(0);
      }
    });
  });

  describe("Game Statistics", function () {
    it("Should track total games played", async function () {
      const betAmount = ethers.parseEther("0.01");
      
      await fheBaccarat.connect(player1).placeBet(0, { value: betAmount });
      await fheBaccarat.connect(player1).placeBet(0, { value: betAmount });
      await fheBaccarat.connect(player2).placeBet(1, { value: betAmount });

      const totalGames = await fheBaccarat.totalGamesPlayed();
      expect(totalGames).to.equal(3);
    });

    it("Should get player game history", async function () {
      const betAmount = ethers.parseEther("0.01");
      
      await fheBaccarat.connect(player1).placeBet(0, { value: betAmount });
      await fheBaccarat.connect(player1).placeBet(1, { value: betAmount });

      const games = await fheBaccarat.getPlayerGames(player1.address);
      expect(games.length).to.equal(2);
    });
  });

  describe("FHEVM Features", function () {
    it("Should have encrypted storage mappings", async function () {
      // Test that encrypted mappings exist (they won't be directly accessible)
      // This is more of a compilation test
      expect(await fheBaccarat.getAddress()).to.be.properAddress;
    });

    it("Should support encrypted betting function signature", async function () {
      // Test that the encrypted betting function exists
      // Note: This would require FHEVM setup for full testing
      const contractInterface = fheBaccarat.interface;
      expect(contractInterface.getFunction("placeEncryptedBet")).to.not.be.undefined;
    });
  });
});
