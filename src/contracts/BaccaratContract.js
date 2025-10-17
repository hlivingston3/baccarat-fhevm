import { ethers } from 'ethers';
import { CONTRACT_CONFIG, CONTRACT_ABI } from '../config';

/**
 * BaccaratContract Class
 * Handles all interactions with the Baccarat smart contract
 */
class BaccaratContract {
  constructor(provider, signer) {
    this.provider = provider;
    this.signer = signer;
    this.contract = null;
    
    if (CONTRACT_CONFIG.CONTRACT_ADDRESS !== '0x0000000000000000000000000000000000000000') {
      this.contract = new ethers.Contract(
        CONTRACT_CONFIG.CONTRACT_ADDRESS,
        CONTRACT_ABI,
        signer
      );
    }
  }

  /**
   * Check if contract is initialized
   */
  isInitialized() {
    return this.contract !== null;
  }

  /**
   * Place a bet on the game
   * @param {string} betType - 'player', 'banker', or 'tie'
   * @param {string} amount - Bet amount in ETH
   * @returns {Promise<object>} - Transaction receipt
   */
  async placeBet(betType, amount) {
    if (!this.isInitialized()) {
      throw new Error('Contract not initialized. Please update CONTRACT_ADDRESS in config.js');
    }

    try {
      const betTypeIndex = { player: 0, banker: 1, tie: 2 }[betType];
      const betAmount = ethers.utils.parseEther(amount.toString());

      const tx = await this.contract.placeBet(betTypeIndex, {
        value: betAmount,
      });

      console.log('Transaction sent:', tx.hash);
      const receipt = await tx.wait();
      console.log('Transaction confirmed:', receipt);

      return receipt;
    } catch (error) {
      console.error('Failed to place bet:', error);
      throw error;
    }
  }

  /**
   * Get current game state
   * @returns {Promise<object>} - Game state
   */
  async getGameState() {
    if (!this.isInitialized()) {
      throw new Error('Contract not initialized');
    }

    try {
      const state = await this.contract.getGameState();
      return {
        isActive: state.isActive,
        playerScore: state.playerScore,
        bankerScore: state.bankerScore,
        winner: state.winner,
      };
    } catch (error) {
      console.error('Failed to get game state:', error);
      throw error;
    }
  }

  /**
   * Listen to GameStarted events
   * @param {function} callback - Callback function
   */
  onGameStarted(callback) {
    if (!this.isInitialized()) return;

    this.contract.on('GameStarted', (player, betAmount, betType, event) => {
      callback({
        player,
        betAmount: ethers.utils.formatEther(betAmount),
        betType,
        event,
      });
    });
  }

  /**
   * Listen to GameResult events
   * @param {function} callback - Callback function
   */
  onGameResult(callback) {
    if (!this.isInitialized()) return;

    this.contract.on('GameResult', (
      player,
      gameId,
      playerScore,
      bankerScore,
      winner,
      payout,
      event
    ) => {
      callback({
        player,
        gameId: gameId.toNumber ? gameId.toNumber() : gameId,
        playerScore: playerScore,
        bankerScore: bankerScore,
        winner: winner,
        payout: ethers.utils.formatEther(payout),
        event,
      });
    });
  }

  /**
   * Listen to CardDealt events
   * @param {function} callback - Callback function
   */
  onCardsDealt(callback) {
    if (!this.isInitialized()) return;

    this.contract.on('CardsDealt', (
      player,
      gameId,
      playerCards,
      bankerCards,
      event
    ) => {
      callback({
        player,
        gameId: gameId.toNumber ? gameId.toNumber() : gameId,
        playerCards,
        bankerCards,
        event,
      });
    });
  }

  /**
   * Remove all event listeners
   */
  removeAllListeners() {
    if (!this.isInitialized()) return;
    this.contract.removeAllListeners();
  }

  /**
   * Get contract balance (house bankroll)
   * @returns {Promise<string>} - Balance in ETH
   */
  async getContractBalance() {
    if (!this.isInitialized()) {
      throw new Error('Contract not initialized');
    }

    try {
      const balance = await this.provider.getBalance(CONTRACT_CONFIG.CONTRACT_ADDRESS);
      return ethers.utils.formatEther(balance);
    } catch (error) {
      console.error('Failed to get contract balance:', error);
      throw error;
    }
  }

  /**
   * Get minimum bet amount
   * @returns {Promise<string>} - Min bet in ETH
   */
  async getMinBet() {
    if (!this.isInitialized()) {
      throw new Error('Contract not initialized');
    }

    try {
      const minBet = await this.contract.minBet();
      return ethers.utils.formatEther(minBet);
    } catch (error) {
      console.error('Failed to get min bet:', error);
      throw error;
    }
  }

  /**
   * Get maximum bet amount
   * @returns {Promise<string>} - Max bet in ETH
   */
  async getMaxBet() {
    if (!this.isInitialized()) {
      throw new Error('Contract not initialized');
    }

    try {
      const maxBet = await this.contract.maxBet();
      return ethers.utils.formatEther(maxBet);
    } catch (error) {
      console.error('Failed to get max bet:', error);
      throw error;
    }
  }

  /**
   * Get player's game history
   * @param {string} playerAddress - Player's wallet address
   * @returns {Promise<Array>} - Array of game records
   */
  async getPlayerHistory(playerAddress) {
    if (!this.isInitialized()) {
      throw new Error('Contract not initialized');
    }

    try {
      const history = await this.contract.getPlayerHistory(playerAddress);
      return history.map(record => ({
        timestamp: new Date(record.timestamp.toNumber() * 1000),
        betAmount: ethers.utils.formatEther(record.betAmount),
        betType: record.betType,
        won: record.won,
        payout: ethers.utils.formatEther(record.payout),
      }));
    } catch (error) {
      console.error('Failed to get player history:', error);
      throw error;
    }
  }

  /**
   * Get player's available winnings
   * @param {string} playerAddress - Player's wallet address
   * @returns {Promise<string>} - Winnings in ETH
   */
  async getPlayerWinnings(playerAddress) {
    if (!this.isInitialized()) {
      throw new Error('Contract not initialized');
    }

    try {
      const winnings = await this.contract.getPlayerWinnings(playerAddress);
      return ethers.utils.formatEther(winnings);
    } catch (error) {
      console.error('Failed to get player winnings:', error);
      throw error;
    }
  }

  /**
   * Withdraw player winnings
   * @returns {Promise<object>} - Transaction receipt
   */
  async withdrawWinnings() {
    if (!this.isInitialized()) {
      throw new Error('Contract not initialized');
    }

    try {
      const tx = await this.contract.withdrawWinnings();
      console.log('Withdrawal transaction sent:', tx.hash);
      const receipt = await tx.wait();
      console.log('Withdrawal confirmed:', receipt);
      return receipt;
    } catch (error) {
      console.error('Failed to withdraw winnings:', error);
      throw error;
    }
  }
}

export default BaccaratContract;

/**
 * Example Usage:
 * 
 * import BaccaratContract from './contracts/BaccaratContract';
 * import { connectWallet } from './utils/wallet';
 * 
 * // Connect wallet
 * const { provider, signer } = await connectWallet();
 * 
 * // Initialize contract
 * const baccaratContract = new BaccaratContract(provider, signer);
 * 
 * // Place a bet
 * await baccaratContract.placeBet('player', 0.01);
 * 
 * // Listen to events
 * baccaratContract.onGameResult((result) => {
 *   console.log('Game result:', result);
 * });
 */
