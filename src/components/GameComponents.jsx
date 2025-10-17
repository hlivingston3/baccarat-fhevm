import React from 'react';

/**
 * Card component - Displays a playing card
 */
export const Card = ({ rank, suit }) => {
  const suitColor = (suit === '♥' || suit === '♦') ? 'red' : 'black';
  return (
    <div className="card is-dealt">
      <div className={`card-corner text-left ${suitColor}`}>
        <div className="text-xl">{rank}</div>
        <div>{suit}</div>
      </div>
      <div className={`card-center ${suitColor}`}>{suit}</div>
      <div className={`card-corner text-left ${suitColor} transform rotate-180`}>
        <div className="text-xl">{rank}</div>
        <div>{suit}</div>
      </div>
    </div>
  );
};

/**
 * Chip component - Displays a betting chip
 */
export const Chip = ({ value, color, isSelected, onClick }) => (
  <div 
    className={`chip ${color} ${isSelected ? 'selected' : ''}`}
    data-value={value}
    onClick={() => onClick(value)}
  >
    <span>{value}</span>
  </div>
);

/**
 * PlacedChip component - Displays chips placed on betting areas
 */
export const PlacedChip = ({ value, index }) => {
  const chipColorMap = {
    0.001: 'bg-blue-600',
    0.005: 'bg-red-600',
    0.01: 'bg-green-600',
    0.025: 'bg-gray-800',
    0.05: 'bg-purple-600',
  };
  
  return (
    <div
      className={`placed-chip ${chipColorMap[value]}`}
      style={{ transform: `translateY(${index * -6}px)`, zIndex: index }}
    >
      <span>{value}</span>
    </div>
  );
};

/**
 * TutorialModal component - Displays game instructions
 */
export const TutorialModal = ({ onClose }) => (
  <div className="modal-backdrop">
    <div className="modal-content">
      <button onClick={onClose} className="modal-close-btn">&times;</button>
      <h2 className="text-3xl font-bold mb-4 text-yellow-300">How to Play Baccarat</h2>
      
      <div className="space-y-4 text-left">
        <div>
          <h3 className="text-xl font-semibold mb-1 text-white">Objective</h3>
          <p className="text-slate-200">
            The goal is to bet on which hand will have a total score closest to 9: 
            the Player&apos;s hand, the Banker&apos;s hand, or a Tie.
          </p>
        </div>

        <div>
          <h3 className="text-xl font-semibold mb-1 text-white">Card Values</h3>
          <ul className="list-disc list-inside text-slate-200">
            <li><strong>Ace:</strong> 1 point</li>
            <li><strong>Cards 2-9:</strong> Face value (e.g., a 7 is worth 7 points)</li>
            <li><strong>10, Jack, Queen, King:</strong> 0 points</li>
          </ul>
        </div>

        <div>
          <h3 className="text-xl font-semibold mb-1 text-white">Scoring</h3>
          <p className="text-slate-200">
            Hand scores are calculated by adding the card values. If the total is 10 or more, 
            only the last digit counts. For example, a hand with a 7 and an 8 (total 15) has a score of 5.
          </p>
        </div>

        <div>
          <h3 className="text-xl font-semibold mb-1 text-white">Betting Options</h3>
          <ul className="list-disc list-inside text-slate-200">
            <li><strong>Player:</strong> Pays 1 to 1.</li>
            <li><strong>Banker:</strong> Pays 0.95 to 1 (a 5% commission is taken).</li>
            <li><strong>Tie:</strong> Pays 8 to 1.</li>
          </ul>
        </div>
      </div>
    </div>
  </div>
);

/**
 * GameStatus component - Displays current game status message
 */
export const GameStatus = ({ message }) => (
  <div className="game-status w-full max-w-lg">
    {message}
  </div>
);

/**
 * BettingArea component - Clickable area for placing bets
 */
export const BettingArea = ({ title, payout, chips, onBet }) => (
  <div onClick={onBet} className="betting-area rounded-xl p-4 text-center h-32 lg:h-40 flex flex-col justify-between">
    <h3 className="text-xl lg:text-3xl font-semibold">{title}</h3>
    <div className="placed-chips-container">
      {chips.map((chipValue, i) => (
        <PlacedChip key={i} value={chipValue} index={i} />
      ))}
    </div>
    <p className="text-sm lg:text-base font-medium opacity-70">{payout}</p>
  </div>
);
