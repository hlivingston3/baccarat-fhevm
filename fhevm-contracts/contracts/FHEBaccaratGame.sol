// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import { FHE, euint32, externalEuint32 } from "@fhevm/solidity/lib/FHE.sol";
import { SepoliaConfig } from "@fhevm/solidity/config/ZamaConfig.sol";

/**
 * @title FHEBaccaratGame
 * @dev A decentralized Baccarat game contract with FHEVM privacy features
 */
contract FHEBaccaratGame is Ownable, ReentrancyGuard, Pausable, SepoliaConfig {
    
    // Bet types
    enum BetType { PLAYER, BANKER, TIE }
    
    // Game result
    enum Winner { PLAYER, BANKER, TIE }
    
    // Payout multipliers (in basis points, 10000 = 100%)
    uint256 public constant PLAYER_PAYOUT = 20000;  // 2x (1:1)
    uint256 public constant BANKER_PAYOUT = 19500;  // 1.95x (0.95:1)
    uint256 public constant TIE_PAYOUT = 90000;     // 9x (8:1)
    uint256 public constant BASIS_POINTS = 10000;
    
    // Betting limits
    uint256 public minBet = 0.001 ether;
    uint256 public maxBet = 0.05 ether;
    
    // Game state
    struct Game {
        address player;
        uint256 betAmount;
        BetType betType;
        uint8[] playerCards;
        uint8[] bankerCards;
        uint8 playerScore;
        uint8 bankerScore;
        Winner winner;
        uint256 payout;
        uint256 timestamp;
        bool completed;
    }
    
    // FHEVM Encrypted Storage
    mapping(address => euint32) public encryptedPlayerWinnings;
    mapping(address => euint32) public encryptedGameResults;
    euint32 private encryptedHouseBalance;
    
    // Traditional Storage (for compatibility)
    mapping(address => Game[]) public playerGames;
    mapping(address => uint256) public playerWinnings;
    uint256 public totalGamesPlayed;
    uint256 public houseBalance;
    
    // Events
    event GameStarted(
        address indexed player,
        uint256 gameId,
        uint256 betAmount,
        BetType betType
    );
    
    event CardsDealt(
        address indexed player,
        uint256 gameId,
        uint8[] playerCards,
        uint8[] bankerCards
    );
    
    event GameResult(
        address indexed player,
        uint256 gameId,
        uint8 playerScore,
        uint8 bankerScore,
        Winner winner,
        uint256 payout
    );
    
    event EncryptedGameStarted(
        address indexed player,
        uint256 gameId,
        BetType betType
    );
    
    event EncryptedGameResult(
        address indexed player,
        uint256 gameId,
        Winner winner
    );
    
    event Withdrawal(address indexed owner, uint256 amount);
    event Deposit(address indexed sender, uint256 amount);
    event PlayerWithdrawal(address indexed player, uint256 amount);
    
    constructor() Ownable(msg.sender) {
        houseBalance = 0;
    }
    
    /**
     * @dev Allow contract to receive ETH
     */
    receive() external payable {
        houseBalance += msg.value;
        emit Deposit(msg.sender, msg.value);
    }
    
    /**
     * @dev Place a traditional bet and play the game
     * @param _betType Type of bet (PLAYER, BANKER, or TIE)
     */
    function placeBet(BetType _betType) external payable nonReentrant whenNotPaused {
        require(msg.value >= minBet, "Bet amount too low");
        require(msg.value <= maxBet, "Bet amount too high");
        
        // Create new game
        uint256 gameId = playerGames[msg.sender].length;
        
        Game storage game = playerGames[msg.sender].push();
        game.player = msg.sender;
        game.betAmount = msg.value;
        game.betType = _betType;
        game.timestamp = block.timestamp;
        game.completed = false;
        
        emit GameStarted(msg.sender, gameId, msg.value, _betType);
        
        // Play the game
        _playGame(msg.sender, gameId);
    }
    
    /**
     * @dev Place an encrypted bet using FHEVM
     * @param _betType Type of bet (PLAYER, BANKER, or TIE)
     * @param encryptedBetAmount Encrypted bet amount
     * @param inputProof Zero-knowledge proof for the encrypted input
     */
    function placeEncryptedBet(
        BetType _betType,
        externalEuint32 encryptedBetAmount,
        bytes calldata inputProof
    ) external nonReentrant whenNotPaused {
        // Convert external encrypted input to internal encrypted type
        euint32 betAmount = FHE.fromExternal(encryptedBetAmount, inputProof);
        
        // Create new game
        uint256 gameId = playerGames[msg.sender].length;
        
        Game storage game = playerGames[msg.sender].push();
        game.player = msg.sender;
        game.betAmount = 0; // Will be handled by encrypted operations
        game.betType = _betType;
        game.timestamp = block.timestamp;
        game.completed = false;
        
        emit EncryptedGameStarted(msg.sender, gameId, _betType);
        
        // Play the encrypted game
        _playEncryptedGame(msg.sender, gameId, betAmount);
    }
    
    /**
     * @dev Internal function to play the traditional game
     */
    function _playGame(address player, uint256 gameId) internal {
        Game storage game = playerGames[player][gameId];
        
        // Deal initial cards (2 for player, 2 for banker)
        game.playerCards = new uint8[](2);
        game.bankerCards = new uint8[](2);
        
        // Generate pseudo-random cards
        game.playerCards[0] = _generateCard(gameId, 0);
        game.bankerCards[0] = _generateCard(gameId, 1);
        game.playerCards[1] = _generateCard(gameId, 2);
        game.bankerCards[1] = _generateCard(gameId, 3);
        
        // Calculate initial scores
        uint8 playerScore = _calculateScore(game.playerCards);
        uint8 bankerScore = _calculateScore(game.bankerCards);
        
        // Third card rules
        if (playerScore < 8 && bankerScore < 8) {
            // Player draws on 0-5
            if (playerScore <= 5) {
                uint8 playerThirdCard = _generateCard(gameId, 4);
                game.playerCards = _addCard(game.playerCards, playerThirdCard);
                playerScore = _calculateScore(game.playerCards);
                
                // Banker drawing rules based on player's third card
                if (_bankerShouldDraw(bankerScore, playerThirdCard)) {
                    uint8 bankerThirdCard = _generateCard(gameId, 5);
                    game.bankerCards = _addCard(game.bankerCards, bankerThirdCard);
                    bankerScore = _calculateScore(game.bankerCards);
                }
            } else if (bankerScore <= 5) {
                // Banker draws if player didn't draw
                uint8 bankerThirdCard = _generateCard(gameId, 5);
                game.bankerCards = _addCard(game.bankerCards, bankerThirdCard);
                bankerScore = _calculateScore(game.bankerCards);
            }
        }
        
        game.playerScore = playerScore;
        game.bankerScore = bankerScore;
        
        emit CardsDealt(player, gameId, game.playerCards, game.bankerCards);
        
        // Determine winner and payout
        _finalizeGame(player, gameId);
    }
    
    /**
     * @dev Internal function to play the encrypted game
     */
    function _playEncryptedGame(address player, uint256 gameId, euint32 betAmount) internal {
        // For encrypted games, we'll use simplified logic
        // In a full implementation, you'd need encrypted card generation and scoring
        
        // Generate encrypted game result (simplified for demo)
        // Note: In a real implementation, you would generate encrypted random values
        euint32 encryptedResult = FHE.asEuint32(0); // Simplified for demo
        
        // Store encrypted result
        encryptedGameResults[player] = encryptedResult;
        
        // Update encrypted player winnings (simplified)
        encryptedPlayerWinnings[player] = FHE.add(encryptedPlayerWinnings[player], betAmount);
        
        // Grant FHE permissions for decryption
        FHE.allowThis(encryptedPlayerWinnings[player]);
        FHE.allow(encryptedPlayerWinnings[player], player);
        FHE.allowThis(encryptedGameResults[player]);
        FHE.allow(encryptedGameResults[player], player);
        
        emit EncryptedGameResult(player, gameId, Winner.PLAYER); // Simplified
    }
    
    /**
     * @dev Finalize the game and handle payouts
     */
    function _finalizeGame(address player, uint256 gameId) internal {
        Game storage game = playerGames[player][gameId];
        
        // Determine winner
        if (game.playerScore > game.bankerScore) {
            game.winner = Winner.PLAYER;
        } else if (game.bankerScore > game.playerScore) {
            game.winner = Winner.BANKER;
        } else {
            game.winner = Winner.TIE;
        }
        
        // Calculate potential payout (for display only)
        uint256 payout = 0;
        if (
            (game.betType == BetType.PLAYER && game.winner == Winner.PLAYER) ||
            (game.betType == BetType.BANKER && game.winner == Winner.BANKER) ||
            (game.betType == BetType.TIE && game.winner == Winner.TIE)
        ) {
            payout = calculatePayout(game.betAmount, game.betType);
            game.payout = payout;
            
            // Keep winnings in contract (no transfer)
            playerWinnings[player] += payout;
        }
        
        // All bets go to house balance
        houseBalance += game.betAmount;
        
        game.completed = true;
        totalGamesPlayed++;
        
        emit GameResult(
            player,
            gameId,
            game.playerScore,
            game.bankerScore,
            game.winner,
            payout
        );
    }
    
    /**
     * @dev Calculate score for a hand of cards
     */
    function _calculateScore(uint8[] memory cards) internal pure returns (uint8) {
        uint256 total = 0;
        for (uint256 i = 0; i < cards.length; i++) {
            total += cards[i];
        }
        return uint8(total % 10);
    }
    
    /**
     * @dev Generate a pseudo-random card value (1-9, 0 for 10/J/Q/K)
     */
    function _generateCard(uint256 gameId, uint256 cardIndex) internal view returns (uint8) {
        uint256 random = uint256(
            keccak256(
                abi.encodePacked(
                    block.timestamp,
                    block.prevrandao,
                    msg.sender,
                    gameId,
                    cardIndex
                )
            )
        );
        uint8 cardValue = uint8((random % 13) + 1);
        // Cards 10, J, Q, K have value 0 in Baccarat
        if (cardValue >= 10) {
            return 0;
        }
        return cardValue;
    }
    
    /**
     * @dev Determine if banker should draw third card
     */
    function _bankerShouldDraw(uint8 bankerScore, uint8 playerThirdCard) internal pure returns (bool) {
        if (bankerScore <= 2) return true;
        if (bankerScore == 3) return playerThirdCard != 8;
        if (bankerScore == 4) return playerThirdCard >= 2 && playerThirdCard <= 7;
        if (bankerScore == 5) return playerThirdCard >= 4 && playerThirdCard <= 7;
        if (bankerScore == 6) return playerThirdCard >= 6 && playerThirdCard <= 7;
        return false;
    }
    
    /**
     * @dev Add a card to the cards array
     */
    function _addCard(uint8[] memory cards, uint8 newCard) internal pure returns (uint8[] memory) {
        uint8[] memory newCards = new uint8[](cards.length + 1);
        for (uint256 i = 0; i < cards.length; i++) {
            newCards[i] = cards[i];
        }
        newCards[cards.length] = newCard;
        return newCards;
    }
    
    /**
     * @dev Calculate payout based on bet type
     */
    function calculatePayout(uint256 betAmount, BetType betType) public pure returns (uint256) {
        if (betType == BetType.PLAYER) {
            return (betAmount * PLAYER_PAYOUT) / BASIS_POINTS;
        } else if (betType == BetType.BANKER) {
            return (betAmount * BANKER_PAYOUT) / BASIS_POINTS;
        } else {
            return (betAmount * TIE_PAYOUT) / BASIS_POINTS;
        }
    }
    
    /**
     * @dev Get player's game history
     */
    function getPlayerGames(address player) external view returns (Game[] memory) {
        return playerGames[player];
    }
    
    /**
     * @dev Get specific game details
     */
    function getGame(address player, uint256 gameId) external view returns (Game memory) {
        require(gameId < playerGames[player].length, "Game does not exist");
        return playerGames[player][gameId];
    }
    
    /**
     * @dev Get total number of games for a player
     */
    function getPlayerGameCount(address player) external view returns (uint256) {
        return playerGames[player].length;
    }
    
    /**
     * @dev Owner can withdraw house balance
     */
    function withdraw(uint256 amount) external onlyOwner {
        require(amount <= houseBalance, "Insufficient house balance");
        houseBalance -= amount;
        
        (bool success, ) = payable(owner()).call{value: amount}("");
        require(success, "Withdrawal failed");
        
        emit Withdrawal(owner(), amount);
    }
    
    /**
     * @dev Players can withdraw their winnings
     */
    function withdrawWinnings() external nonReentrant {
        uint256 winnings = playerWinnings[msg.sender];
        require(winnings > 0, "No winnings to withdraw");
        require(address(this).balance >= winnings, "Insufficient contract balance");
        
        playerWinnings[msg.sender] = 0;
        
        (bool success, ) = payable(msg.sender).call{value: winnings}("");
        require(success, "Withdrawal failed");
        
        emit PlayerWithdrawal(msg.sender, winnings);
    }
    
    /**
     * @dev Get player's available winnings
     */
    function getPlayerWinnings(address player) external view returns (uint256) {
        return playerWinnings[player];
    }
    
    /**
     * @dev Owner can update betting limits
     */
    function setBettingLimits(uint256 _minBet, uint256 _maxBet) external onlyOwner {
        require(_minBet < _maxBet, "Invalid limits");
        minBet = _minBet;
        maxBet = _maxBet;
    }
    
    /**
     * @dev Pause the contract
     */
    function pause() external onlyOwner {
        _pause();
    }
    
    /**
     * @dev Unpause the contract
     */
    function unpause() external onlyOwner {
        _unpause();
    }
    
    /**
     * @dev Get contract balance
     */
    function getContractBalance() external view returns (uint256) {
        return address(this).balance;
    }
}
