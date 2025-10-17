"use client";

import React, { useState, useEffect } from 'react';
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import { useFHEVM } from '../hooks/useFHEVM';
import { useFHEBaccarat } from '../hooks/useFHEBaccarat';

// Card Component
const Card = ({ rank, suit }: { rank: string; suit: string }) => {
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

// Chip Component
const Chip = ({ value, color, isSelected, onClick }: { 
  value: number; 
  color: string; 
  isSelected: boolean; 
  onClick: (value: number) => void; 
}) => (
  <div 
    className={`chip ${color} ${isSelected ? 'selected' : ''}`}
    data-value={value}
    onClick={() => onClick(value)}
  >
    <span>{value}</span>
  </div>
);

// FHEVM Status Component
const FHEVMStatus = ({ isConnected, isInitialized }: { isConnected: boolean; isInitialized: boolean }) => (
  <div className="bg-slate-800 rounded-lg p-3 mb-4">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
        <span className="text-sm font-medium">
          FHEVM: {isConnected ? 'Connected' : 'Disconnected'}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <div className={`w-3 h-3 rounded-full ${isInitialized ? 'bg-green-500' : 'bg-yellow-500'}`}></div>
        <span className="text-sm font-medium">
          Status: {isInitialized ? 'Ready' : 'Initializing...'}
        </span>
      </div>
    </div>
  </div>
);

// Main FHEVM Baccarat Game Component
export default function FHEBaccaratGame() {
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  
  const { isFHEVMConnected, isFHEVMInitialized, initializeFHEVM } = useFHEVM();
  const { 
    placeBet, 
    placeEncryptedBet, 
    getPlayerWinnings, 
    getGameHistory,
    isTransactionPending 
  } = useFHEBaccarat();

  // Game state
  const [gameState, setGameState] = useState('betting'); // betting, dealing, result
  const [totalBet, setTotalBet] = useState(0);
  const [selectedChipValue, setSelectedChipValue] = useState(0.01);
  const [bets, setBets] = useState({ player: 0, banker: 0, tie: 0 });
  const [placedChips, setPlacedChips] = useState({ player: [], banker: [], tie: [] });
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);

  const [playerCards, setPlayerCards] = useState([]);
  const [bankerCards, setBankerCards] = useState([]);
  const [playerScore, setPlayerScore] = useState(0);
  const [bankerScore, setBankerScore] = useState(0);
  const [statusMessage, setStatusMessage] = useState('Welcome! Please connect your wallet.');
  const [txHash, setTxHash] = useState(null);
  const [playerWinnings, setPlayerWinnings] = useState(0);
  const [gameHistory, setGameHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [useEncryptedBetting, setUseEncryptedBetting] = useState(false);

  const MAX_BET = 0.05;

  // Initialize FHEVM on component mount
  useEffect(() => {
    if (isConnected && !isFHEVMInitialized) {
      initializeFHEVM();
    }
  }, [isConnected, isFHEVMInitialized, initializeFHEVM]);

  // Fetch player data when connected
  useEffect(() => {
    if (isConnected && address) {
      fetchPlayerData();
    }
  }, [isConnected, address]);

  const fetchPlayerData = async () => {
    try {
      const winnings = await getPlayerWinnings(address);
      setPlayerWinnings(parseFloat(winnings));
      
      const history = await getGameHistory(address);
      setGameHistory(history);
    } catch (error) {
      console.error('Failed to fetch player data:', error);
    }
  };

  const handleChipSelect = (value: number) => {
    setSelectedChipValue(value);
  };

  const handleBet = (betType: string) => {
    if (gameState !== 'betting' || !address) {
      if (!address) setStatusMessage("Please connect your wallet first.");
      return;
    }

    if (totalBet + selectedChipValue > MAX_BET + 0.00001) {
      setStatusMessage(`Max bet is ${MAX_BET.toFixed(2)} ETH!`);
      return;
    }

    // Check if betting on a different area - only one bet type allowed per game
    const hasOtherBets = (betType === 'player' && (bets.banker > 0 || bets.tie > 0)) ||
                        (betType === 'banker' && (bets.player > 0 || bets.tie > 0)) ||
                        (betType === 'tie' && (bets.player > 0 || bets.banker > 0));
    
    if (hasOtherBets) {
      setStatusMessage("You can only bet on ONE area per game! Clear and try again.");
      return;
    }

    setTotalBet(prev => prev + selectedChipValue);
    setBets(prev => ({ ...prev, [betType]: prev[betType] + selectedChipValue }));
    setPlacedChips(prev => ({ ...prev, [betType]: [...prev[betType], selectedChipValue] }));
    setStatusMessage(`Bet placed on ${betType.toUpperCase()}!`);
  };

  const handleClear = () => {
    if (gameState !== 'betting') return;
    setTotalBet(0);
    setBets({ player: 0, banker: 0, tie: 0 });
    setPlacedChips({ player: [], banker: [], tie: [] });
  };

  const handleDeal = async () => {
    if (totalBet > 0 && gameState === 'betting' && address) {
      setGameState('dealing');
      setStatusMessage('Sending transaction to blockchain...');
      
      setPlayerCards([]);
      setBankerCards([]);
      setPlayerScore(0);
      setBankerScore(0);
      
      try {
        // Determine bet type based on which has any bet
        let betType = 'player';
        let betAmount = 0;
        
        if (bets.player > 0) {
          betType = 'player';
          betAmount = bets.player;
        } else if (bets.banker > 0) {
          betType = 'banker';
          betAmount = bets.banker;
        } else if (bets.tie > 0) {
          betType = 'tie';
          betAmount = bets.tie;
        }

        console.log(`Placing bet: ${betAmount} ETH on ${betType}`);
        setStatusMessage(`Placing ${betAmount.toFixed(4)} ETH bet on ${betType.toUpperCase()}...`);

        let receipt;
        if (useEncryptedBetting && isFHEVMInitialized) {
          // Place encrypted bet using FHEVM
          receipt = await placeEncryptedBet(betType, betAmount.toString());
        } else {
          // Place traditional bet
          receipt = await placeBet(betType, betAmount.toString());
        }
        
        setTxHash(receipt.transactionHash);
        console.log('Transaction confirmed, receipt:', receipt);
        
        setStatusMessage('Game completed! Check your results.');
        
        // Update player data
        await fetchPlayerData();
        
        setTimeout(() => {
          setGameState('betting');
          setTotalBet(0);
          setBets({ player: 0, banker: 0, tie: 0 });
          setPlacedChips({ player: [], banker: [], tie: [] });
          setPlayerCards([]);
          setBankerCards([]);
          setTxHash(null);
          setStatusMessage('Place your next bet!');
        }, 5000);
        
      } catch (error) {
        console.error('Failed to place bet:', error);
        
        let errorMessage = 'Transaction failed!';
        if (error.code === 4001) {
          errorMessage = 'Transaction rejected by user.';
        } else if (error.message) {
          errorMessage = error.message.substring(0, 100);
        }
        
        setStatusMessage(errorMessage);
        setGameState('betting');
      }
    }
  };

  const formatETH = (amount: number) => `${parseFloat(amount.toString()).toFixed(4)} ETH`;
  const shortenAddress = (addr: string) => addr ? `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}` : '';

  return (
    <div className="bg-slate-900 text-white min-h-screen p-4 flex flex-col items-center justify-center">
      {/* FHEVM Status */}
      <FHEVMStatus 
        isConnected={isFHEVMConnected} 
        isInitialized={isFHEVMInitialized} 
      />
      
      <div className="w-full max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-4">
            <h1 className="text-5xl font-bold text-yellow-300" style={{textShadow: '3px 3px 5px rgba(0,0,0,0.7)'}}>
              FHEVM BACCARAT
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="bg-slate-800 rounded-lg p-3 flex items-center justify-center gap-4 text-center lg:text-left">
              <div>
                <span className="text-xs text-slate-400 block">Winnings</span>
                <span className="text-sm font-bold text-green-400">{address ? formatETH(playerWinnings) : '---'}</span>
              </div>
              <div className="border-l border-slate-600 h-8"></div>
              <div>
                <span className="text-xs text-slate-400 block">Total Bet</span>
                <span className="text-sm font-bold text-yellow-400">{formatETH(totalBet)}</span>
              </div>
            </div>
            
            {/* Encrypted Betting Toggle */}
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useEncryptedBetting}
                  onChange={(e) => setUseEncryptedBetting(e.target.checked)}
                  className="w-4 h-4"
                  disabled={!isFHEVMInitialized}
                />
                <span className="text-sm">Encrypted Betting</span>
              </label>
            </div>
            
            <button 
              onClick={() => setIsTutorialOpen(true)} 
              className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-3 rounded-lg flex items-center gap-2 transition-transform transform hover:scale-105"
            >
              <span className="text-sm">How to Play</span>
            </button>
            
            {address && (
              <button 
                onClick={() => setShowHistory(true)} 
                className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-3 rounded-lg flex items-center gap-2 transition-transform transform hover:scale-105"
              >
                <span className="text-sm">Statistics</span>
              </button>
            )}
            
            {address ? (
              <div className="bg-green-600 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2">
                <span>{shortenAddress(address)}</span>
                <button onClick={() => disconnect()} className="text-xs bg-red-600 hover:bg-red-700 px-2 py-1 rounded">
                  Disconnect
                </button>
              </div>
            ) : (
              <button 
                onClick={() => connect({ connector: connectors[0] })} 
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-transform transform hover:scale-105"
              >
                <span>Connect Wallet</span>
              </button>
            )}
          </div>
        </div>
        
        {/* Baccarat Table */}
        <div className="baccarat-table rounded-3xl w-full aspect-[16/9] p-6 lg:p-10 flex flex-col">
          {/* Banker Area */}
          <div className="flex-1 flex justify-center items-center">
            <div className="w-full flex items-center justify-around">
              <div className="w-1/3 text-center">
                <h2 className="text-2xl lg:text-4xl font-bold text-yellow-300 opacity-80" style={{textShadow: '2px 2px 4px rgba(0,0,0,0.7)'}}>BANKER</h2>
                <p className="text-4xl lg:text-6xl font-bold mt-2">{bankerScore}</p>
              </div>
              <div className="w-1/3 flex justify-center items-center space-x-2 lg:space-x-4 h-32">
                {bankerCards.map((card, i) => <Card key={i} {...card} />)}
              </div>
              <div className="w-1/3"></div>
            </div>
          </div>

          {/* Betting Areas & Status */}
          <div className="flex-1 flex flex-col justify-center items-center space-y-4">
            <div className="grid grid-cols-3 gap-4 lg:gap-8 w-full max-w-3xl">
              <div onClick={() => handleBet('player')} className="betting-area rounded-xl p-4 text-center h-32 lg:h-40 flex flex-col justify-between">
                <h3 className="text-xl lg:text-3xl font-semibold">PLAYER</h3>
                <div className="placed-chips-container">
                  {placedChips.player.map((chipValue, i) => (
                    <div key={i} className="placed-chip bg-blue-600" style={{ transform: `translateY(${i * -6}px)`, zIndex: i }}>
                      <span>{chipValue}</span>
                    </div>
                  ))}
                </div>
                <p className="text-sm lg:text-base font-medium opacity-70">Pays 1 to 1</p>
              </div>
              <div onClick={() => handleBet('tie')} className="betting-area rounded-xl p-4 text-center h-32 lg:h-40 flex flex-col justify-between">
                <h3 className="text-xl lg:text-3xl font-semibold">TIE</h3>
                <div className="placed-chips-container">
                  {placedChips.tie.map((chipValue, i) => (
                    <div key={i} className="placed-chip bg-green-600" style={{ transform: `translateY(${i * -6}px)`, zIndex: i }}>
                      <span>{chipValue}</span>
                    </div>
                  ))}
                </div>
                <p className="text-sm lg:text-base font-medium opacity-70">Pays 8 to 1</p>
              </div>
              <div onClick={() => handleBet('banker')} className="betting-area rounded-xl p-4 text-center h-32 lg:h-40 flex flex-col justify-between">
                <h3 className="text-xl lg:text-3xl font-semibold">BANKER</h3>
                <div className="placed-chips-container">
                  {placedChips.banker.map((chipValue, i) => (
                    <div key={i} className="placed-chip bg-red-600" style={{ transform: `translateY(${i * -6}px)`, zIndex: i }}>
                      <span>{chipValue}</span>
                    </div>
                  ))}
                </div>
                <p className="text-sm lg:text-base font-medium opacity-70">Pays 0.95 to 1</p>
              </div>
            </div>
            {statusMessage && (
              <div className="game-status w-full max-w-lg">
                {statusMessage}
              </div>
            )}
          </div>

          {/* Player Area */}
          <div className="flex-1 flex justify-center items-center">
            <div className="w-full flex items-center justify-around">
              <div className="w-1/3 text-center">
                <h2 className="text-2xl lg:text-4xl font-bold text-yellow-300 opacity-80" style={{textShadow: '2px 2px 4px rgba(0,0,0,0.7)'}}>PLAYER</h2>
                <p className="text-4xl lg:text-6xl font-bold mt-2">{playerScore}</p>
              </div>
              <div className="w-1/3 flex justify-center items-center space-x-2 lg:space-x-4 h-32">
                {playerCards.map((card, i) => <Card key={i} {...card} />)}
              </div>
              <div className="w-1/3"></div>
            </div>
          </div>
        </div>

        {/* Player Controls */}
        <div className="mt-6 flex flex-col lg:flex-row items-center justify-center gap-6">
          <div className="flex items-center justify-center gap-2 lg:gap-4">
            <Chip value={0.001} color="bg-blue-600" isSelected={selectedChipValue === 0.001} onClick={handleChipSelect} />
            <Chip value={0.005} color="bg-red-600" isSelected={selectedChipValue === 0.005} onClick={handleChipSelect} />
            <Chip value={0.01} color="bg-green-600" isSelected={selectedChipValue === 0.01} onClick={handleChipSelect} />
            <Chip value={0.025} color="bg-gray-800" isSelected={selectedChipValue === 0.025} onClick={handleChipSelect} />
            <Chip value={0.05} color="bg-purple-600" isSelected={selectedChipValue === 0.05} onClick={handleChipSelect} />
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={handleClear} 
              disabled={totalBet === 0 || gameState !== 'betting'} 
              className="px-6 py-3 bg-yellow-600 hover:bg-yellow-700 rounded-lg font-bold text-lg transition-transform transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Clear
            </button>
            <button 
              onClick={handleDeal} 
              disabled={totalBet === 0 || gameState !== 'betting' || isTransactionPending} 
              className="px-8 py-3 bg-green-600 hover:bg-green-700 rounded-lg font-bold text-lg transition-transform transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isTransactionPending ? 'Processing...' : 'Deal'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
