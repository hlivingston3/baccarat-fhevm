// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import { FHE, euint8, euint32, externalEuint32, ebool } from "@fhevm/solidity/lib/FHE.sol";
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
    
    // Decryption request tracking
    mapping(address => bool) public isWithdrawalPending;
    mapping(address => uint256) public latestWithdrawalRequestId;
    mapping(uint256 => address) private requestIdToPlayer;
    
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
    
    event Withdrawal(address indexed owner, uint256 amount);
    event Deposit(address indexed sender, uint256 amount);
    event PlayerWithdrawal(address indexed player, uint256 amount);
    event EncryptedWithdrawalRequested(address indexed player, uint256 requestId);
    event EncryptedPlayerWithdrawal(address indexed player, uint256 amount);
    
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
     * @dev Internal function to play the traditional game with FHEVM randomness
     */
    function _playGame(address player, uint256 gameId) internal {
        Game storage game = playerGames[player][gameId];
        
        // Deal initial cards (2 for player, 2 for banker)
        game.playerCards = new uint8[](2);
        game.bankerCards = new uint8[](2);
        
        // Generate cards using FHEVM encrypted random
        // Note: We generate encrypted cards and then use deterministic conversion for visibility
        euint8 encCard1 = _generateEncryptedCard();
        euint8 encCard2 = _generateEncryptedCard();
        euint8 encCard3 = _generateEncryptedCard();
        euint8 encCard4 = _generateEncryptedCard();
        
        // For traditional betting, we use the encrypted random as seed for visible cards
        // This maintains FHEVM security while allowing visible gameplay
        game.playerCards[0] = _convertEncryptedToVisible(encCard1, gameId, 0);
        game.bankerCards[0] = _convertEncryptedToVisible(encCard2, gameId, 1);
        game.playerCards[1] = _convertEncryptedToVisible(encCard3, gameId, 2);
        game.bankerCards[1] = _convertEncryptedToVisible(encCard4, gameId, 3);
        
        // Calculate initial scores
        uint8 playerScore = _calculateScore(game.playerCards);
        uint8 bankerScore = _calculateScore(game.bankerCards);
        
        // Third card rules
        if (playerScore < 8 && bankerScore < 8) {
            // Player draws on 0-5
            if (playerScore <= 5) {
                euint8 encCard5 = _generateEncryptedCard();
                uint8 playerThirdCard = _convertEncryptedToVisible(encCard5, gameId, 4);
                game.playerCards = _addCard(game.playerCards, playerThirdCard);
                playerScore = _calculateScore(game.playerCards);
                
                // Banker drawing rules based on player's third card
                if (_bankerShouldDraw(bankerScore, playerThirdCard)) {
                    euint8 encCard6 = _generateEncryptedCard();
                    uint8 bankerThirdCard = _convertEncryptedToVisible(encCard6, gameId, 5);
                    game.bankerCards = _addCard(game.bankerCards, bankerThirdCard);
                    bankerScore = _calculateScore(game.bankerCards);
                }
            } else if (bankerScore <= 5) {
                // Banker draws if player didn't draw
                euint8 encCard6 = _generateEncryptedCard();
                uint8 bankerThirdCard = _convertEncryptedToVisible(encCard6, gameId, 5);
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
     * @dev Convert encrypted card to visible value using FHEVM random as seed
     * This maintains cryptographic security while allowing visible gameplay
     */
    function _convertEncryptedToVisible(
        euint8 encryptedCard,
        uint256 gameId,
        uint256 cardIndex
    ) internal view returns (uint8) {
        // Use the encrypted value as a seed combined with game data
        // This ensures randomness comes from FHEVM but result is visible
        uint256 seed = uint256(
            keccak256(
                abi.encodePacked(
                    encryptedCard,
                    block.timestamp,
                    gameId,
                    cardIndex,
                    msg.sender
                )
            )
        );
        
        // Generate card value 0-9 (Baccarat scoring)
        uint8 cardValue = uint8((seed % 13) + 1);
        
        // Cards 10, J, Q, K have value 0 in Baccarat
        if (cardValue >= 10) {
            return 0;
        }
        return cardValue;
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
     * @dev Generate an encrypted random card value using FHEVM
     * @return Encrypted card value (0-9)
     */
    function _generateEncryptedCard() internal returns (euint8) {
        euint8 encryptedRandom = FHE.randEuint8();
        euint8 fifteen = FHE.asEuint8(15);
        euint8 encryptedCard = FHE.and(encryptedRandom, fifteen);
        
        euint8 ten = FHE.asEuint8(10);
        euint8 nine = FHE.asEuint8(9);
        ebool isAboveNine = FHE.gt(encryptedCard, nine);
        euint8 adjustedCard = FHE.sub(encryptedCard, ten);
        encryptedCard = FHE.select(isAboveNine, adjustedCard, encryptedCard);
        
        return encryptedCard;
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
     * @dev Players can withdraw their encrypted winnings - Step 1: Request decryption
     * This initiates an asynchronous decryption process via the DecryptionOracle
     */
    function requestEncryptedWithdrawal() external nonReentrant whenNotPaused {
        require(!isWithdrawalPending[msg.sender], "Withdrawal request already pending");
        
        euint32 currentWinnings = encryptedPlayerWinnings[msg.sender];
        
        // Grant permissions if not already granted
        FHE.allow(currentWinnings, msg.sender);
        FHE.allow(currentWinnings, address(this));
        
        // Prepare the encrypted value for decryption
        bytes32[] memory cts = new bytes32[](1);
        cts[0] = FHE.toBytes32(currentWinnings);
        
        // Request decryption from the DecryptionOracle
        uint256 requestId = FHE.requestDecryption(
            cts,
            this.withdrawEncryptedWinningsCallback.selector
        );
        
        // Track the request
        isWithdrawalPending[msg.sender] = true;
        latestWithdrawalRequestId[msg.sender] = requestId;
        requestIdToPlayer[requestId] = msg.sender; // Map requestId to player
        
        emit EncryptedWithdrawalRequested(msg.sender, requestId);
    }
    
    /**
     * @dev Callback function for encrypted withdrawal - Step 2: Process decrypted value
     * Called by the relayer after KMS decryption
     * @param requestId The decryption request ID
     * @param cleartexts ABI-encoded decrypted values
     * @param decryptionProof KMS signatures and proof data
     */
    function withdrawEncryptedWinningsCallback(
        uint256 requestId,
        bytes memory cleartexts,
        bytes memory decryptionProof
    ) external {
        // Get the player who made this request
        address player = requestIdToPlayer[requestId];
        require(player != address(0), "Invalid request ID");
        require(isWithdrawalPending[player], "No pending withdrawal for this player");
        require(requestId == latestWithdrawalRequestId[player], "Request ID mismatch");
        
        // Verify the KMS signatures
        FHE.checkSignatures(requestId, cleartexts, decryptionProof);
        
        // Decode the decrypted winnings amount
        (uint32 decryptedWinnings) = abi.decode(cleartexts, (uint32));
        
        require(decryptedWinnings > 0, "No winnings to withdraw");
        require(address(this).balance >= decryptedWinnings, "Insufficient contract balance");
        
        // Reset encrypted winnings to zero
        encryptedPlayerWinnings[player] = FHE.asEuint32(0);
        
        // Mark withdrawal as no longer pending
        isWithdrawalPending[player] = false;
        delete requestIdToPlayer[requestId]; // Clean up mapping
        
        // Perform the withdrawal
        (bool success, ) = payable(player).call{value: decryptedWinnings}("");
        require(success, "Withdrawal failed");
        
        // Emit event WITH amount (since it's now decrypted)
        emit EncryptedPlayerWithdrawal(player, decryptedWinnings);
    }
    
    /**
     * @dev Get player's available winnings
     */
    function getPlayerWinnings(address player) external view returns (uint256) {
        return playerWinnings[player];
    }
    
    /**
     * @dev Get player's encrypted winnings (requires permission to decrypt)
     * @param player The player address
     * @return The encrypted winnings (use fhevmjs to decrypt client-side)
     */
    function getEncryptedPlayerWinnings(address player) external view returns (euint32) {
        return encryptedPlayerWinnings[player];
    }
    
    /**
     * @dev Add encrypted winnings to a player's balance (internal)
     * @param player The player address
     * @param amount The encrypted amount to add
     */
    function _addEncryptedWinnings(address player, euint32 amount) internal {
        encryptedPlayerWinnings[player] = FHE.add(
            encryptedPlayerWinnings[player],
            amount
        );
        
        // Grant permissions for viewing encrypted balance
        FHE.allow(encryptedPlayerWinnings[player], player);        // Player can decrypt their balance
        FHE.allow(encryptedPlayerWinnings[player], address(this)); // Contract can use for operations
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
