// Baccarat Game Logic Utilities

/**
 * Calculate the value of a card in Baccarat
 * @param {string} rank - The card rank (A, 2-9, 10, J, Q, K)
 * @returns {number} - The value of the card (0-9)
 */
export const getCardValue = (rank) => {
  if (rank === 'A') return 1;
  if (['J', 'Q', 'K'].includes(rank)) return 0;
  const numValue = parseInt(rank);
  return numValue === 10 ? 0 : numValue;
};

/**
 * Calculate the score of a hand
 * @param {Array} cards - Array of card objects with rank property
 * @returns {number} - The score (0-9)
 */
export const calculateHandScore = (cards) => {
  const total = cards.reduce((sum, card) => sum + getCardValue(card.rank), 0);
  return total % 10; // Only the last digit counts
};

/**
 * Determine if a third card should be dealt based on Baccarat rules
 * @param {number} playerScore - Player's two-card score
 * @param {number} bankerScore - Banker's two-card score
 * @param {object} playerThirdCard - Player's third card (if dealt)
 * @returns {object} - { playerDraws: boolean, bankerDraws: boolean }
 */
export const shouldDrawThirdCard = (playerScore, bankerScore, playerThirdCard = null) => {
  let playerDraws = false;
  let bankerDraws = false;

  // Natural win (8 or 9) - no third card
  if (playerScore >= 8 || bankerScore >= 8) {
    return { playerDraws: false, bankerDraws: false };
  }

  // Player draws on 0-5, stands on 6-7
  if (playerScore <= 5) {
    playerDraws = true;
  }

  // Banker drawing rules
  if (!playerDraws) {
    // If player didn't draw, banker draws on 0-5
    if (bankerScore <= 5) {
      bankerDraws = true;
    }
  } else if (playerThirdCard) {
    // Complex banker rules based on player's third card
    const playerThirdValue = getCardValue(playerThirdCard.rank);
    
    if (bankerScore <= 2) {
      bankerDraws = true;
    } else if (bankerScore === 3) {
      bankerDraws = playerThirdValue !== 8;
    } else if (bankerScore === 4) {
      bankerDraws = [2, 3, 4, 5, 6, 7].includes(playerThirdValue);
    } else if (bankerScore === 5) {
      bankerDraws = [4, 5, 6, 7].includes(playerThirdValue);
    } else if (bankerScore === 6) {
      bankerDraws = [6, 7].includes(playerThirdValue);
    }
  }

  return { playerDraws, bankerDraws };
};

/**
 * Determine the winner of the game
 * @param {number} playerScore - Final player score
 * @param {number} bankerScore - Final banker score
 * @returns {string} - 'player', 'banker', or 'tie'
 */
export const determineWinner = (playerScore, bankerScore) => {
  if (playerScore > bankerScore) return 'player';
  if (bankerScore > playerScore) return 'banker';
  return 'tie';
};

/**
 * Calculate payout based on bet type and amount
 * @param {string} betType - 'player', 'banker', or 'tie'
 * @param {number} betAmount - Amount bet in ETH
 * @param {string} winner - The winner of the round
 * @returns {number} - Payout amount in ETH
 */
export const calculatePayout = (betType, betAmount, winner) => {
  if (betType !== winner) return 0;
  
  switch (betType) {
    case 'player':
      return betAmount * 2; // 1:1 payout
    case 'banker':
      return betAmount * 1.95; // 0.95:1 payout (5% commission)
    case 'tie':
      return betAmount * 9; // 8:1 payout
    default:
      return 0;
  }
};

/**
 * Generate a random card (for simulation purposes)
 * @returns {object} - Card object with rank and suit
 */
export const generateRandomCard = () => {
  const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const suits = ['♠', '♥', '♦', '♣'];
  
  const rank = ranks[Math.floor(Math.random() * ranks.length)];
  const suit = suits[Math.floor(Math.random() * suits.length)];
  
  return { rank, suit };
};

/**
 * Format ETH amount for display
 * @param {number} amount - Amount in ETH
 * @returns {string} - Formatted string
 */
export const formatETH = (amount) => {
  return `${parseFloat(amount).toFixed(4)} ETH`;
};

/**
 * Shorten an Ethereum address for display
 * @param {string} address - Full Ethereum address
 * @returns {string} - Shortened address
 */
export const shortenAddress = (address) => {
  if (!address) return '';
  return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
};
