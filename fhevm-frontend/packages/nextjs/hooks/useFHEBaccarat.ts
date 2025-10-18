import { useState } from 'react';
import { useAccount, useWriteContract, useReadContract } from 'wagmi';
import { useFHEVM } from './useFHEVM';

// Contract ABI (simplified for demo)
const FHEBACCARAT_ABI = [
  {
    "inputs": [
      {"internalType": "enum FHEBaccaratGame.BetType", "name": "_betType", "type": "uint8"}
    ],
    "name": "placeBet",
    "outputs": [],
    "stateMutability": "payable",
    "type": "function"
  },
  {
    "inputs": [
      {"internalType": "enum FHEBaccaratGame.BetType", "name": "_betType", "type": "uint8"},
      {"internalType": "externalEuint32", "name": "encryptedBetAmount", "type": "bytes"},
      {"internalType": "bytes", "name": "inputProof", "type": "bytes"}
    ],
    "name": "placeEncryptedBet",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{"internalType": "address", "name": "player", "type": "address"}],
    "name": "getPlayerWinnings",
    "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{"internalType": "address", "name": "player", "type": "address"}],
    "name": "getPlayerGames",
    "outputs": [
      {
        "components": [
          {"internalType": "address", "name": "player", "type": "address"},
          {"internalType": "uint256", "name": "betAmount", "type": "uint256"},
          {"internalType": "enum FHEBaccaratGame.BetType", "name": "betType", "type": "uint8"},
          {"internalType": "uint8[]", "name": "playerCards", "type": "uint8[]"},
          {"internalType": "uint8[]", "name": "bankerCards", "type": "uint8[]"},
          {"internalType": "uint8", "name": "playerScore", "type": "uint8"},
          {"internalType": "uint8", "name": "bankerScore", "type": "uint8"},
          {"internalType": "enum FHEBaccaratGame.Winner", "name": "winner", "type": "uint8"},
          {"internalType": "uint256", "name": "payout", "type": "uint256"},
          {"internalType": "uint256", "name": "timestamp", "type": "uint256"},
          {"internalType": "bool", "name": "completed", "type": "bool"}
        ],
        "internalType": "struct FHEBaccaratGame.Game[]",
        "name": "",
        "type": "tuple[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
] as const;

// Contract address (you'll need to update this with your deployed contract address)
const CONTRACT_ADDRESS = "0x88a26EF20663D98d5a918ab349f6c47f1fA7b2e1"; // Deployed on Sepolia

export function useFHEBaccarat() {
  const { address } = useAccount();
  const { createEncryptedInput, isFHEVMInitialized } = useFHEVM();
  const [isTransactionPending, setIsTransactionPending] = useState(false);

  const { writeContract: writeContractAsync } = useWriteContract();

  // Read player winnings
  const { data: playerWinnings } = useReadContract({
    address: CONTRACT_ADDRESS as `0x${string}`,
    abi: FHEBACCARAT_ABI,
    functionName: 'getPlayerWinnings',
    args: address ? [address] : undefined,
  });

  // Read player games
  const { data: playerGames } = useReadContract({
    address: CONTRACT_ADDRESS as `0x${string}`,
    abi: FHEBACCARAT_ABI,
    functionName: 'getPlayerGames',
    args: address ? [address] : undefined,
  });

  const placeBet = async (betType: string, betAmount: string) => {
    if (!address) throw new Error('Wallet not connected');

    setIsTransactionPending(true);
    try {
      const betTypeMap = { player: 0, banker: 1, tie: 2 };
      const betTypeValue = betTypeMap[betType as keyof typeof betTypeMap];
      
      const hash = await writeContractAsync({
        address: CONTRACT_ADDRESS as `0x${string}`,
        abi: FHEBACCARAT_ABI,
        functionName: 'placeBet',
        args: [betTypeValue],
        value: BigInt(parseFloat(betAmount) * 1e18), // Convert to wei
      });

      return { transactionHash: hash };
    } catch (error) {
      console.error('Failed to place bet:', error);
      throw error;
    } finally {
      setIsTransactionPending(false);
    }
  };

  const placeEncryptedBet = async (betType: string, betAmount: string) => {
    if (!address) throw new Error('Wallet not connected');
    if (!isFHEVMInitialized) throw new Error('FHEVM not initialized');

    setIsTransactionPending(true);
    try {
      // Create encrypted input
      const encryptedInput = await createEncryptedInput(betAmount);
      
      const betTypeMap = { player: 0, banker: 1, tie: 2 };
      const betTypeValue = betTypeMap[betType as keyof typeof betTypeMap];
      
      const hash = await writeContractAsync({
        address: CONTRACT_ADDRESS as `0x${string}`,
        abi: FHEBACCARAT_ABI,
        functionName: 'placeEncryptedBet',
        args: [betTypeValue, encryptedInput.inputEuint32, encryptedInput.inputProof],
      });

      return { transactionHash: hash };
    } catch (error) {
      console.error('Failed to place encrypted bet:', error);
      throw error;
    } finally {
      setIsTransactionPending(false);
    }
  };

  const getPlayerWinnings = async (playerAddress: string) => {
    try {
      // This would typically be handled by the useReadContract hook
      // For now, return the value from the hook
      return playerWinnings ? (Number(playerWinnings) / 1e18).toString() : "0";
    } catch (error) {
      console.error('Failed to get player winnings:', error);
      return "0";
    }
  };

  const getGameHistory = async (playerAddress: string) => {
    try {
      // This would typically be handled by the useReadContract hook
      // For now, return the value from the hook
      return playerGames || [];
    } catch (error) {
      console.error('Failed to get game history:', error);
      return [];
    }
  };

  return {
    placeBet,
    placeEncryptedBet,
    getPlayerWinnings,
    getGameHistory,
    isTransactionPending,
    playerWinnings: playerWinnings ? (Number(playerWinnings) / 1e18).toString() : "0",
    playerGames: playerGames || []
  };
}
