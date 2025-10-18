import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import BaccaratContract from './contracts/BaccaratContract';
import { CONTRACT_CONFIG } from './config';

// --- Helper Components ---

const Card = ({ rank, suit }) => {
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

const Chip = ({ value, color, isSelected, onClick }) => (
    <div 
        className={`chip ${color} ${isSelected ? 'selected' : ''}`}
        data-value={value}
        onClick={() => onClick(value)}
    >
        <span>{value}</span>
    </div>
);

// Component for chips placed on the betting areas
const PlacedChip = ({ value, index }) => {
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

// --- Tutorial Modal Component ---
const TutorialModal = ({ onClose }) => (
    <div className="modal-backdrop">
        <div className="modal-content">
            <button onClick={onClose} className="modal-close-btn">&times;</button>
            <h2 className="text-3xl font-bold mb-4 text-yellow-300">How to Play Baccarat</h2>
            
            <div className="space-y-4 text-left">
                <div>
                    <h3 className="text-xl font-semibold mb-1 text-white">Objective</h3>
                    <p className="text-slate-200">The goal is to bet on which hand will have a total score closest to 9: the Player&apos;s hand, the Banker&apos;s hand, or a Tie.</p>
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
                    <p className="text-slate-200">Hand scores are calculated by adding the card values. If the total is 10 or more, only the last digit counts. For example, a hand with a 7 and an 8 (total 15) has a score of 5.</p>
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

// --- Withdrawal Modal Component ---
const WithdrawModal = ({ onClose, houseBalance, withdrawAmount, setWithdrawAmount, onWithdraw, onWithdrawAll }) => (
    <div className="modal-backdrop">
        <div className="modal-content">
            <button onClick={onClose} className="modal-close-btn">&times;</button>
            <h2 className="text-3xl font-bold mb-4 text-yellow-300">Withdraw House Earnings</h2>
            
            <div className="space-y-4">
                <div className="bg-slate-700 p-4 rounded-lg">
                    <p className="text-sm text-slate-400 mb-1">Available House Balance</p>
                    <p className="text-3xl font-bold text-green-400">{houseBalance.toFixed(4)} ETH</p>
                </div>

                <div>
                    <label className="block text-sm font-medium mb-2 text-slate-300">Withdrawal Amount (ETH)</label>
                    <input
                        type="number"
                        step="0.001"
                        min="0"
                        max={houseBalance}
                        value={withdrawAmount}
                        onChange={(e) => setWithdrawAmount(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-yellow-500"
                        placeholder="Enter amount"
                    />
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={onWithdrawAll}
                        disabled={houseBalance <= 0}
                        className="flex-1 px-4 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg font-bold transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Withdraw All
                    </button>
                    <button
                        onClick={onWithdraw}
                        disabled={!withdrawAmount || parseFloat(withdrawAmount) <= 0 || parseFloat(withdrawAmount) > houseBalance}
                        className="flex-1 px-4 py-3 bg-green-600 hover:bg-green-700 rounded-lg font-bold transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Withdraw
                    </button>
                </div>

                <p className="text-xs text-slate-400 text-center">
                    Note: This will transfer ETH from the contract to your wallet. Gas fees apply.
                </p>
            </div>
        </div>
    </div>
);

// --- Player Winnings Withdrawal Modal Component ---
const PlayerWithdrawModal = ({ onClose, playerWinnings, onWithdraw }) => (
    <div className="modal-backdrop">
        <div className="modal-content">
            <button onClick={onClose} className="modal-close-btn">&times;</button>
            <h2 className="text-3xl font-bold mb-4 text-yellow-300">Withdraw Your Winnings</h2>
            
            <div className="space-y-4">
                <div className="bg-slate-700 p-4 rounded-lg">
                    <p className="text-sm text-slate-400 mb-1">Your Available Winnings</p>
                    <p className="text-3xl font-bold text-green-400">{playerWinnings.toFixed(4)} ETH</p>
                </div>

                <div className="bg-blue-900/30 border border-blue-500/50 p-3 rounded-lg">
                    <p className="text-sm text-blue-200">
                        💡 <strong>Tip:</strong> This will withdraw all your accumulated winnings to your wallet.
                    </p>
                </div>

                <button
                    onClick={onWithdraw}
                    disabled={playerWinnings <= 0}
                    className="w-full px-4 py-3 bg-green-600 hover:bg-green-700 rounded-lg font-bold transition disabled:opacity-50 disabled:cursor-not-allowed text-lg"
                >
                    💰 Withdraw All Winnings
                </button>

                <p className="text-xs text-slate-400 text-center">
                    Note: This will transfer your winnings from the contract to your wallet. Gas fees apply.
                </p>
            </div>
        </div>
    </div>
);

// --- Game Statistics & History Modal ---
const GameHistoryModal = ({ onClose, gameHistory }) => {
    const totalGames = gameHistory.length;
    const wonGames = gameHistory.filter(g => g.won).length;
    const lostGames = totalGames - wonGames;
    const winRate = totalGames > 0 ? ((wonGames / totalGames) * 100).toFixed(1) : 0;
    
    const totalWagered = gameHistory.reduce((sum, g) => sum + parseFloat(g.betAmount), 0);
    const totalWon = gameHistory.reduce((sum, g) => sum + (g.won ? parseFloat(g.payout) : 0), 0);
    const netProfit = totalWon - totalWagered;
    
    return (
        <div className="modal-backdrop">
            <div className="modal-content" style={{maxWidth: '800px'}}>
                <button onClick={onClose} className="modal-close-btn">&times;</button>
                <h2 className="text-3xl font-bold mb-4 text-yellow-300">📊 Game Statistics & History</h2>
                
                <div className="space-y-4">
                    {/* Statistics */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="bg-slate-700 p-3 rounded-lg text-center">
                            <p className="text-xs text-slate-400">Total Games</p>
                            <p className="text-2xl font-bold text-white">{totalGames}</p>
                        </div>
                        <div className="bg-green-900/50 p-3 rounded-lg text-center">
                            <p className="text-xs text-slate-400">Wins</p>
                            <p className="text-2xl font-bold text-green-400">{wonGames}</p>
                        </div>
                        <div className="bg-red-900/50 p-3 rounded-lg text-center">
                            <p className="text-xs text-slate-400">Losses</p>
                            <p className="text-2xl font-bold text-red-400">{lostGames}</p>
                        </div>
                        <div className="bg-blue-900/50 p-3 rounded-lg text-center">
                            <p className="text-xs text-slate-400">Win Rate</p>
                            <p className="text-2xl font-bold text-blue-400">{winRate}%</p>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-3">
                        <div className="bg-slate-700 p-3 rounded-lg text-center">
                            <p className="text-xs text-slate-400">Total Wagered</p>
                            <p className="text-lg font-bold text-yellow-400">{totalWagered.toFixed(4)} ETH</p>
                        </div>
                        <div className="bg-slate-700 p-3 rounded-lg text-center">
                            <p className="text-xs text-slate-400">Total Won</p>
                            <p className="text-lg font-bold text-green-400">{totalWon.toFixed(4)} ETH</p>
                        </div>
                        <div className="bg-slate-700 p-3 rounded-lg text-center">
                            <p className="text-xs text-slate-400">Net Profit</p>
                            <p className={`text-lg font-bold ${netProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                {netProfit >= 0 ? '+' : ''}{netProfit.toFixed(4)} ETH
                            </p>
                        </div>
                    </div>

                    {/* Recent Games */}
                    <div>
                        <h3 className="text-xl font-bold mb-2 text-white">Recent Games (Last {gameHistory.length})</h3>
                        <div className="max-h-96 overflow-y-auto space-y-2">
                            {gameHistory.length === 0 ? (
                                <p className="text-center text-slate-400 py-4">No games played yet. Start playing to see your history!</p>
                            ) : (
                                gameHistory.map((game, index) => (
                                    <div key={game.id} className={`p-3 rounded-lg border ${
                                        game.won 
                                            ? 'bg-green-900/20 border-green-500/30' 
                                            : 'bg-red-900/20 border-red-500/30'
                                    }`}>
                                        <div className="flex justify-between items-center">
                                            <div className="flex items-center gap-3">
                                                <span className={`text-xl ${
                                                    game.won ? 'text-green-400' : 'text-red-400'
                                                }`}>
                                                    {game.won ? '✅' : '❌'}
                                                </span>
                                                <div>
                                                    <p className="text-sm font-semibold text-white">
                                                        Bet on {game.betType} - {game.betAmount} ETH
                                                    </p>
                                                    <p className="text-xs text-slate-400">
                                                        Player: {game.playerScore} | Banker: {game.bankerScore} | Winner: {game.winner}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                {game.won && (
                                                    <p className="text-sm font-bold text-green-400">
                                                        +{game.payout} ETH
                                                    </p>
                                                )}
                                                <p className="text-xs text-slate-400">
                                                    {game.timestamp.toLocaleTimeString()}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};


// --- Styles Component ---
const GameStyles = () => {
    return (
      <style>{`
        body {
            font-family: 'Inter', sans-serif;
        }
        
        .baccarat-table {
            background-color: #166534;
            border: 10px solid #4a2c0f;
            box-shadow: 0 0 20px rgba(0,0,0,0.5), inset 0 0 15px rgba(0,0,0,0.5);
        }
        
        .betting-area {
            background-color: rgba(255, 255, 255, 0.05);
            border: 2px dashed rgba(255, 255, 255, 0.2);
            transition: background-color 0.3s, border-color 0.3s;
            cursor: pointer;
            position: relative;
        }
        .betting-area:hover {
            background-color: rgba(255, 215, 0, 0.1);
            border-color: rgba(255, 215, 0, 0.4);
        }
        
        .card {
            width: 80px;
            height: 110px;
            background-color: #f8fafc;
            border-radius: 8px;
            border: 1px solid #94a3b8;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: 6px;
            font-weight: bold;
            box-shadow: 0 4px 6px rgba(0,0,0,0.2), inset 0 0 5px rgba(0,0,0,0.1);
            color: black;
            transition: opacity 0.5s;
            opacity: 0;
            position: relative;
        }
        .card.is-dealt {
            opacity: 1;
        }
        .card-corner {
            line-height: 1;
        }
        .card-center {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            font-size: 48px;
            opacity: 0.9;
        }
        .red { color: #dc2626; }
        .black { color: #1f2937; }

        .chip {
            width: 60px;
            height: 60px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
            cursor: pointer;
            border: 3px solid white;
            box-shadow: 0 2px 4px rgba(0,0,0,0.3), inset 0 2px 4px rgba(0,0,0,0.2);
            transition: transform 0.2s, box-shadow 0.2s;
            position: relative;
            font-size: 12px;
        }
        .chip:hover {
            transform: scale(1.1);
        }
        .chip.selected {
            transform: scale(1.15);
            box-shadow: 0 0 15px #FFD700, 0 0 20px #FFD700;
            border-color: #FFD700;
        }
        .chip span {
            text-shadow: 1px 1px 2px rgba(0,0,0,0.5);
        }
        
        .game-status {
            background-color: rgba(0, 0, 0, 0.6);
            color: #fff;
            padding: 12px 24px;
            border-radius: 50px;
            font-size: 1.1rem;
            font-weight: bold;
            text-align: center;
            box-shadow: 0 4px 10px rgba(0,0,0,0.4);
            border: 1px solid rgba(255, 255, 255, 0.2);
        }

        .placed-chips-container {
            position: absolute;
            bottom: 50%;
            left: 50%;
            transform: translateX(-50%);
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .placed-chip {
            width: 40px;
            height: 40px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
            font-size: 10px;
            border: 2px solid white;
            box-shadow: 0 1px 2px rgba(0,0,0,0.5);
            position: absolute;
        }
        
        /* Modal Styles */
        .modal-backdrop {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.7);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 1000;
        }
        .modal-content {
            background-color: #1e293b;
            padding: 2rem;
            border-radius: 1rem;
            width: 90%;
            max-width: 600px;
            position: relative;
            border: 1px solid rgba(255, 255, 255, 0.2);
            box-shadow: 0 10px 25px rgba(0,0,0,0.5);
        }
        .modal-close-btn {
            position: absolute;
            top: 1rem;
            right: 1rem;
            background: none;
            border: none;
            font-size: 2rem;
            color: white;
            cursor: pointer;
            line-height: 1;
        }
      `}</style>
    );
};


// --- Main App Component ---

export default function App() {
    // --- State Management ---
    const [provider, setProvider] = useState(null);
    const [signer, setSigner] = useState(null);
    const [account, setAccount] = useState(null);
    const [balance, setBalance] = useState(0);
    const [baccaratContract, setBaccaratContract] = useState(null);
    const [networkError, setNetworkError] = useState(null);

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
    const [isOwner, setIsOwner] = useState(false);
    const [houseBalance, setHouseBalance] = useState(0);
    const [showWithdrawModal, setShowWithdrawModal] = useState(false);
    const [withdrawAmount, setWithdrawAmount] = useState('');
    const [playerWinnings, setPlayerWinnings] = useState(0);
    const [showPlayerWithdrawModal, setShowPlayerWithdrawModal] = useState(false);
    const [gameHistory, setGameHistory] = useState([]);
    const [showHistory, setShowHistory] = useState(false);
    
    const MAX_BET = 0.05;

    // --- Side Effects ---
    useEffect(() => {
        // Check if MetaMask is installed
        if (typeof window.ethereum !== 'undefined') {
            console.log('MetaMask is installed!');
            
            // Listen for account changes
            window.ethereum.on('accountsChanged', handleAccountsChanged);
            window.ethereum.on('chainChanged', handleChainChanged);
        }

        return () => {
            if (typeof window.ethereum !== 'undefined') {
                window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
                window.ethereum.removeListener('chainChanged', handleChainChanged);
            }
        };
    }, []);

    // Listen to contract events when contract is initialized
    useEffect(() => {
        if (baccaratContract) {
            // Listen for game results
            baccaratContract.onGameResult(handleGameResult);
            baccaratContract.onCardsDealt(handleCardsDealt);

            return () => {
                baccaratContract.removeAllListeners();
            };
        }
    }, [baccaratContract]);

    // --- Event Handlers ---
    const handleAccountsChanged = (accounts) => {
        if (accounts.length === 0) {
            setAccount(null);
            setProvider(null);
            setSigner(null);
            setBaccaratContract(null);
            setStatusMessage('Please connect your wallet.');
        } else {
            connectWallet();
        }
    };

    const handleChainChanged = () => {
        window.location.reload();
    };

    // --- Fetch Game History ---
    const fetchGameHistory = async (contract, address) => {
        try {
            const gameCount = await contract.contract.getPlayerGameCount(address);
            const count = gameCount.toNumber ? gameCount.toNumber() : parseInt(gameCount);
            
            if (count === 0) {
                setGameHistory([]);
                return;
            }
            
            // Fetch last 10 games
            const startIndex = Math.max(0, count - 10);
            const games = [];
            
            for (let i = count - 1; i >= startIndex; i--) {
                const game = await contract.contract.getGame(address, i);
                const betTypeMap = { 0: 'Player', 1: 'Banker', 2: 'Tie' };
                const winnerMap = { 0: 'Player', 1: 'Banker', 2: 'Tie' };
                
                const won = (game.betType === game.winner);
                
                games.push({
                    id: i,
                    betType: betTypeMap[game.betType],
                    betAmount: ethers.utils.formatEther(game.betAmount),
                    winner: winnerMap[game.winner],
                    playerScore: game.playerScore,
                    bankerScore: game.bankerScore,
                    payout: ethers.utils.formatEther(game.payout),
                    won: won,
                    timestamp: new Date(game.timestamp.toNumber() * 1000)
                });
            }
            
            setGameHistory(games);
        } catch (error) {
            console.error('Failed to fetch game history:', error);
        }
    };

    // --- Wallet Connection ---
    const connectWallet = async () => {
        if (typeof window.ethereum === 'undefined') {
            setStatusMessage("Please install MetaMask to use this dApp.");
            return;
        }

        // Check network
        const chainId = await window.ethereum.request({ method: 'eth_chainId' });
        if (chainId !== `0x${CONTRACT_CONFIG.CHAIN_ID.toString(16)}`) {
            setNetworkError('Please switch to Sepolia Testnet in MetaMask');
            setStatusMessage('Wrong network! Switch to Sepolia.');
            return;
        }

        try {
            const web3Provider = new ethers.providers.Web3Provider(window.ethereum);
            const accounts = await web3Provider.send("eth_requestAccounts", []);
            const newSigner = web3Provider.getSigner();
            
            setAccount(accounts[0]);
            setProvider(web3Provider);
            setSigner(newSigner);
            
            const balanceInWei = await newSigner.getBalance();
            const balanceInEth = ethers.utils.formatEther(balanceInWei);
            setBalance(parseFloat(balanceInEth));

            // Initialize contract
            const contract = new BaccaratContract(web3Provider, newSigner);
            setBaccaratContract(contract);
            setNetworkError(null);

            // Check if user is owner
            try {
                const owner = await contract.contract.owner();
                const isContractOwner = owner.toLowerCase() === accounts[0].toLowerCase();
                setIsOwner(isContractOwner);
                
                if (isContractOwner) {
                    // Get house balance
                    const houseBal = await contract.contract.houseBalance();
                    setHouseBalance(parseFloat(ethers.utils.formatEther(houseBal)));
                }
                
                // Get player winnings
                const winnings = await contract.getPlayerWinnings(accounts[0]);
                setPlayerWinnings(parseFloat(winnings));
                
                // Get player game history
                await fetchGameHistory(contract, accounts[0]);
            } catch (error) {
                console.error('Failed to check owner status:', error);
            }

            setStatusMessage("Wallet connected! Place your bets.");
            console.log('Contract initialized:', CONTRACT_CONFIG.CONTRACT_ADDRESS);

        } catch (error) {
            console.error("Wallet connection failed:", error);
            setStatusMessage("Failed to connect wallet. Please try again.");
        }
    };

    // --- Contract Event Handlers ---
    const handleGameResult = (result) => {
        console.log('Game result received:', result);
        
        setPlayerScore(result.playerScore);
        setBankerScore(result.bankerScore);
        
        const winnerMap = { 0: 'Player', 1: 'Banker', 2: 'Tie' };
        const winnerName = winnerMap[result.winner];
        
        setStatusMessage(`${winnerName} wins!`);
        
        // Update balance
        if (signer && baccaratContract) {
            signer.getBalance().then(bal => {
                setBalance(parseFloat(ethers.utils.formatEther(bal)));
            });
            
            // Update player winnings
            signer.getAddress().then(address => {
                baccaratContract.getPlayerWinnings(address).then(winnings => {
                    setPlayerWinnings(parseFloat(winnings));
                });
                
                // Refresh game history
                fetchGameHistory(baccaratContract, address);
            });
            
            // Update house balance if owner
            if (isOwner) {
                baccaratContract.contract.houseBalance().then(houseBal => {
                    setHouseBalance(parseFloat(ethers.utils.formatEther(houseBal)));
                });
            }
        }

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
    };

    const handleCardsDealt = (cards) => {
        console.log('Cards dealt:', cards);
        
        // Convert card values to display cards
        const convertCard = (value) => {
            const suits = ['♠', '♥', '♦', '♣'];
            const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
            const suit = suits[Math.floor(Math.random() * suits.length)];
            
            if (value === 0) {
                const faceCards = ['10', 'J', 'Q', 'K'];
                return { rank: faceCards[Math.floor(Math.random() * faceCards.length)], suit };
            }
            return { rank: ranks[value - 1], suit };
        };

        if (cards.playerCards) {
            const pCards = cards.playerCards.map(v => convertCard(v));
            setPlayerCards(pCards);
        }

        if (cards.bankerCards) {
            const bCards = cards.bankerCards.map(v => convertCard(v));
            setBankerCards(bCards);
        }
    };

    // --- Withdrawal Functions ---
    const handleWithdraw = async () => {
        if (!baccaratContract || !isOwner || !withdrawAmount) return;

        try {
            const amount = ethers.utils.parseEther(withdrawAmount);
            setStatusMessage('Sending withdrawal transaction...');

            const tx = await baccaratContract.contract.withdraw(amount);
            setStatusMessage('Waiting for confirmation...');
            
            const receipt = await tx.wait();
            setStatusMessage(`Withdrawal successful! ${withdrawAmount} ETH transferred.`);
            
            // Update balances
            const newBalance = await signer.getBalance();
            setBalance(parseFloat(ethers.utils.formatEther(newBalance)));
            
            const houseBal = await baccaratContract.contract.houseBalance();
            setHouseBalance(parseFloat(ethers.utils.formatEther(houseBal)));
            
            setWithdrawAmount('');
            setShowWithdrawModal(false);
            
            setTimeout(() => {
                setStatusMessage('Ready for next game!');
            }, 3000);
        } catch (error) {
            console.error('Withdrawal failed:', error);
            
            let errorMessage = 'Withdrawal failed!';
            if (error.code === 4001) {
                errorMessage = 'Transaction rejected by user.';
            } else if (error.message.includes('Insufficient house balance')) {
                errorMessage = 'Insufficient house balance!';
            } else if (error.message) {
                errorMessage = error.message.substring(0, 100);
            }
            
            setStatusMessage(errorMessage);
        }
    };

    const handleWithdrawAll = async () => {
        if (!baccaratContract || !isOwner || houseBalance <= 0) return;
        
        setWithdrawAmount(houseBalance.toString());
        await handleWithdraw();
    };

    // --- Player Withdrawal Functions ---
    const handlePlayerWithdraw = async () => {
        if (!baccaratContract || playerWinnings <= 0) return;

        try {
            setStatusMessage('Withdrawing your winnings...');

            const receipt = await baccaratContract.withdrawWinnings();
            setStatusMessage(`Withdrawal successful! ${playerWinnings.toFixed(4)} ETH transferred.`);
            
            // Update balances
            const newBalance = await signer.getBalance();
            setBalance(parseFloat(ethers.utils.formatEther(newBalance)));
            
            const winnings = await baccaratContract.getPlayerWinnings(account);
            setPlayerWinnings(parseFloat(winnings));
            
            setShowPlayerWithdrawModal(false);
            
            setTimeout(() => {
                setStatusMessage('Ready for next game!');
            }, 3000);
        } catch (error) {
            console.error('Player withdrawal failed:', error);
            
            let errorMessage = 'Withdrawal failed!';
            if (error.code === 4001) {
                errorMessage = 'Transaction rejected by user.';
            } else if (error.message && error.message.includes('No winnings')) {
                errorMessage = 'No winnings to withdraw!';
            } else if (error.message) {
                errorMessage = error.message.substring(0, 100);
            }
            
            setStatusMessage(errorMessage);
        }
    };


    // --- Game Logic ---

    const handleChipSelect = (value) => {
        setSelectedChipValue(value);
    };

    const handleBet = (betType) => {
        if (gameState !== 'betting' || !account) {
            if(!account) setStatusMessage("Please connect your wallet first.");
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

        if (balance >= totalBet + selectedChipValue) {
            setTotalBet(prev => prev + selectedChipValue);
            setBets(prev => ({ ...prev, [betType]: prev[betType] + selectedChipValue }));
            setPlacedChips(prev => ({ ...prev, [betType]: [...prev[betType], selectedChipValue] }));
            setStatusMessage(`Bet placed on ${betType.toUpperCase()}!`);
        } else {
            setStatusMessage("Insufficient balance!");
        }
    };

    const handleClear = () => {
        if (gameState !== 'betting') return;
        setTotalBet(0);
        setBets({ player: 0, banker: 0, tie: 0 });
        setPlacedChips({ player: [], banker: [], tie: [] });
    };
    
    const handleDeal = async () => {
        if (totalBet > 0 && gameState === 'betting' && account && baccaratContract) {
            setGameState('dealing');
            setStatusMessage('Sending transaction to blockchain...');
            
            setPlayerCards([]);
            setBankerCards([]);
            setPlayerScore(0);
            setBankerScore(0);
            
            try {
                // Determine bet type based on which has any bet (only one should have bets)
                let betType = 'player';
                let betAmount = 0;
                
                // Find which bet type was used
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

                // Place bet on blockchain
                const receipt = await baccaratContract.placeBet(betType, betAmount.toString());
                
                setTxHash(receipt.transactionHash);
                console.log('Transaction confirmed, receipt:', receipt);
                
                // Parse events from receipt logs
                const contractInterface = baccaratContract.contract.interface;
                
                let cardsDealtData = null;
                let gameResultData = null;
                
                for (const log of receipt.logs) {
                    try {
                        const parsed = contractInterface.parseLog(log);
                        console.log('Parsed event:', parsed.name, parsed.args);
                        
                        if (parsed.name === 'CardsDealt') {
                            cardsDealtData = {
                                playerCards: parsed.args.playerCards,
                                bankerCards: parsed.args.bankerCards
                            };
                            console.log('Player cards from event:', cardsDealtData.playerCards);
                            console.log('Banker cards from event:', cardsDealtData.bankerCards);
                        }
                        
                        if (parsed.name === 'GameResult') {
                            gameResultData = {
                                playerScore: parsed.args.playerScore,
                                bankerScore: parsed.args.bankerScore,
                                winner: parsed.args.winner,
                                payout: ethers.utils.formatEther(parsed.args.payout)
                            };
                            console.log('Game result from event:', gameResultData);
                        }
                    } catch (e) {
                        // Skip logs that don't match our contract events
                    }
                }
                
                // Process events immediately
                if (cardsDealtData) {
                    handleCardsDealt(cardsDealtData);
                }
                
                if (gameResultData) {
                    handleGameResult(gameResultData);
                }
                
                console.log('Bet placed successfully:', receipt);
                
            } catch (error) {
                console.error('Failed to place bet:', error);
                
                let errorMessage = 'Transaction failed!';
                if (error.code === 4001) {
                    errorMessage = 'Transaction rejected by user.';
                } else if (error.message && error.message.includes('Insufficient house balance')) {
                    errorMessage = 'House has insufficient balance for potential payout!';
                } else if (error.message) {
                    errorMessage = error.message.substring(0, 100);
                }
                
                setStatusMessage(errorMessage);
                setGameState('betting');
            }
        }
    };

    const formatETH = (amount) => `${parseFloat(amount).toFixed(4)} ETH`;
    const shortenAddress = (addr) => addr ? `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}` : '';

    // --- Render JSX ---
    return (
        <React.Fragment>
            <GameStyles />
            {isTutorialOpen && <TutorialModal onClose={() => setIsTutorialOpen(false)} />}
            {showWithdrawModal && (
                <WithdrawModal
                    onClose={() => setShowWithdrawModal(false)}
                    houseBalance={houseBalance}
                    withdrawAmount={withdrawAmount}
                    setWithdrawAmount={setWithdrawAmount}
                    onWithdraw={handleWithdraw}
                    onWithdrawAll={handleWithdrawAll}
                />
            )}
            {showPlayerWithdrawModal && (
                <PlayerWithdrawModal
                    onClose={() => setShowPlayerWithdrawModal(false)}
                    playerWinnings={playerWinnings}
                    onWithdraw={handlePlayerWithdraw}
                />
            )}
            {showHistory && (
                <GameHistoryModal
                    onClose={() => setShowHistory(false)}
                    gameHistory={gameHistory}
                />
            )}
            
            <div className="bg-slate-900 text-white min-h-screen p-4 flex flex-col items-center justify-center">
                {networkError && (
                    <div className="w-full max-w-7xl mx-auto mb-4 bg-red-600 text-white px-6 py-3 rounded-lg flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <i className="fas fa-exclamation-triangle"></i>
                            <span>{networkError}</span>
                        </div>
                        <span className="text-sm">Expected: Sepolia (Chain ID: {CONTRACT_CONFIG.CHAIN_ID})</span>
                    </div>
                )}
                <div className="w-full max-w-7xl mx-auto">
                    {/* Header */}
                    <div className="flex justify-between items-center mb-4">
                        <div className="flex items-center gap-4">
                            <h1 className="text-5xl font-bold text-yellow-300" style={{textShadow: '3px 3px 5px rgba(0,0,0,0.7)'}}>BACCARAT</h1>
                        </div>
                        <div className="flex items-center gap-4">
                             <div className="bg-slate-800 rounded-lg p-3 flex items-center justify-center gap-4 text-center lg:text-left">
                                <div>
                                    <span className="text-xs text-slate-400 block">Balance</span>
                                    <span className="text-sm font-bold text-green-400">{account ? formatETH(balance) : '---'}</span>
                                </div>
                                <div className="border-l border-slate-600 h-8"></div>
                                <div className="cursor-pointer hover:opacity-80 transition" onClick={() => account && playerWinnings > 0 && setShowPlayerWithdrawModal(true)}>
                                    <span className="text-xs text-slate-400 block">Winnings</span>
                                    {account && playerWinnings > 0 ? (
                                        <div className="flex items-center gap-1">
                                            <span className="text-sm font-bold text-yellow-400">{formatETH(playerWinnings)}</span>
                                            <button className="text-xs bg-green-600 hover:bg-green-700 px-2 py-0.5 rounded font-semibold transition">
                                                Withdraw
                                            </button>
                                        </div>
                                    ) : (
                                        <span className="text-sm font-bold text-slate-500">---</span>
                                    )}
                                </div>
                                <div className="border-l border-slate-600 h-8"></div>
                                <div>
                                    <span className="text-xs text-slate-400 block">Current Bet</span>
                                    <span className="text-sm font-bold text-yellow-400">{formatETH(totalBet)}</span>
                                </div>
                            </div>
                            <button onClick={() => setIsTutorialOpen(true)} className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-3 rounded-lg flex items-center gap-2 transition-transform transform hover:scale-105">
                                <i className="fas fa-question-circle"></i>
                                <span className="text-sm">How to Play</span>
                            </button>
                            {account && (
                                <button onClick={() => setShowHistory(true)} className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-3 rounded-lg flex items-center gap-2 transition-transform transform hover:scale-105">
                                    <i className="fas fa-chart-bar"></i>
                                    <span className="text-sm">Statistics</span>
                                </button>
                            )}
                            {isOwner && account && (
                                <button 
                                    onClick={() => setShowWithdrawModal(true)} 
                                    className="bg-orange-600 hover:bg-orange-700 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-transform transform hover:scale-105"
                                >
                                    <i className="fas fa-money-bill-wave"></i>
                                    <span>Withdraw ({houseBalance.toFixed(3)} ETH)</span>
                                </button>
                            )}
                            {account ? (
                                <div className="bg-green-600 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2">
                                    <i className="fas fa-wallet"></i>
                                    <span>{shortenAddress(account)}</span>
                                </div>
                            ) : (
                                <button onClick={connectWallet} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-transform transform hover:scale-105">
                                    <i className="fas fa-wallet"></i>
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
                                        {placedChips.player.map((chipValue, i) => <PlacedChip key={i} value={chipValue} index={i} />)}
                                    </div>
                                    <p className="text-sm lg:text-base font-medium opacity-70">Pays 1 to 1</p>
                                </div>
                                <div onClick={() => handleBet('tie')} className="betting-area rounded-xl p-4 text-center h-32 lg:h-40 flex flex-col justify-between">
                                    <h3 className="text-xl lg:text-3xl font-semibold">TIE</h3>
                                    <div className="placed-chips-container">
                                        {placedChips.tie.map((chipValue, i) => <PlacedChip key={i} value={chipValue} index={i} />)}
                                    </div>
                                    <p className="text-sm lg:text-base font-medium opacity-70">Pays 8 to 1
                                </p>
                                </div>
                                <div onClick={() => handleBet('banker')} className="betting-area rounded-xl p-4 text-center h-32 lg:h-40 flex flex-col justify-between">
                                    <h3 className="text-xl lg:text-3xl font-semibold">BANKER</h3>
                                    <div className="placed-chips-container">
                                        {placedChips.banker.map((chipValue, i) => <PlacedChip key={i} value={chipValue} index={i} />)}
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
                            <button onClick={handleClear} disabled={totalBet === 0 || gameState !== 'betting'} className="px-6 py-3 bg-yellow-600 hover:bg-yellow-700 rounded-lg font-bold text-lg transition-transform transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed">
                                <i className="fas fa-undo mr-2"></i>Clear
                            </button>
                            <button onClick={handleDeal} disabled={totalBet === 0 || gameState !== 'betting'} className="px-8 py-3 bg-green-600 hover:bg-green-700 rounded-lg font-bold text-lg transition-transform transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed">
                                <i className="fas fa-play mr-2"></i>Deal
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </React.Fragment>
    );
}
