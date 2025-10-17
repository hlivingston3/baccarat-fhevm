# FHEVM Baccarat dApp

A privacy-preserving Baccarat decentralized application built with FHEVM (Fully Homomorphic Encryption Virtual Machine) on Sepolia testnet.

## Quick Start

For detailed instructions see: [FHEVM Documentation](https://docs.zama.ai/protocol/)

### Prerequisites

* **Node.js**: Version 18 or higher
* **npm**: Package manager
* **MetaMask**: Wallet for Sepolia testnet
* **Sepolia ETH**: Testnet tokens for gas fees

### Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start development server**
   ```bash
   npm run dev
   ```

3. **Open browser**
   Go to http://localhost:3000

4. **Connect MetaMask**
   - Switch to Sepolia testnet
   - Connect your wallet

### Vercel Deployment

1. **Deploy to Vercel**
   ```bash
   npx vercel
   ```

2. **Set Environment Variables** (in Vercel dashboard):
   - `VITE_CONTRACT_ADDRESS`: `0xEAECd1A3d9100333557b5CD62c4c825004445b00`
   - `VITE_CHAIN_ID`: `11155111`
   - `VITE_RPC_URL`: `https://ethereum-sepolia-rpc.publicnode.com`
   - `VITE_EXPLORER_URL`: `https://sepolia.etherscan.io`

3. **Deploy from GitHub**:
   - Connect your GitHub repository to Vercel
   - Automatic deployments on every push

## 🎮 How to Play

1. **Connect Wallet**: Connect MetaMask to Sepolia testnet
2. **Select Chips**: Choose bet amount (0.001 - 0.05 ETH)
3. **Place Bets**: Click on Player, Banker, or Tie areas
4. **Deal Cards**: Click "Deal" to play
5. **View Results**: See cards, scores, and winnings

## 🔒 FHEVM Features

- **Encrypted Betting**: Place bets without revealing amounts
- **Privacy-Preserving**: All sensitive data remains encrypted on-chain
- **Encrypted Winnings**: Player winnings stored in encrypted form
- **FHEVM Permissions**: Proper access control for encrypted data

## 📁 Project Structure

```
fhevm-baccarat-dapp/
├── src/                    # Frontend source code
│   ├── App.jsx            # Main application component
│   ├── components/        # React components
│   ├── contracts/         # Contract interaction
│   ├── utils/            # Utility functions
│   └── config.js         # Contract configuration
├── fhevm-contracts/       # FHEVM smart contracts
│   ├── contracts/        # Solidity contracts
│   │   └── FHEBaccaratGame.sol  # FHEVM Baccarat contract
│   ├── scripts/         # Deployment scripts
│   └── test/            # Contract tests
├── fhevm-frontend/       # FHEVM React template (reference)
└── package.json         # Dependencies and scripts
```

## 📜 Available Scripts

| Script           | Description                    |
| ---------------- | ------------------------------ |
| npm run dev      | Start Vite development server  |
| npm run build    | Build for production           |
| npm run preview  | Preview production build       |

## 🛠 Smart Contract Development

### Contract Details
- **Contract Address**: `0xEAECd1A3d9100333557b5CD62c4c825004445b00`
- **Network**: Sepolia Testnet (Chain ID: 11155111)
- **Explorer**: [View on Etherscan](https://sepolia.etherscan.io/address/0xEAECd1A3d9100333557b5CD62c4c825004445b00)

### Contract Functions
- `placeBet()`: Traditional betting
- `placeEncryptedBet()`: FHEVM encrypted betting
- `getPlayerWinnings()`: View encrypted winnings
- `withdrawWinnings()`: Withdraw encrypted winnings

### Development Commands
```bash
# Navigate to contracts directory
cd fhevm-contracts

# Compile contracts
npx hardhat compile

# Run tests
npx hardhat test

# Deploy to Sepolia
npx hardhat run scripts/deploy-sepolia.ts --network sepolia
```

## 🔧 Technical Details

### FHEVM Integration
- **Encrypted Storage**: Player winnings and house balance are encrypted using `euint32`
- **Privacy-Preserving**: All sensitive data remains encrypted on-chain
- **FHEVM Permissions**: Proper access control using `FHE.allowThis()` and `FHE.allow()`
- **Encrypted Operations**: FHEVM SDK for frontend encrypted operations

### Frontend Features
- **React + Vite**: Fast development and hot reloading
- **Tailwind CSS**: Modern styling and responsive design
- **Ethers.js**: Blockchain interaction and wallet connection
- **FHEVM SDK**: Encrypted operations and privacy-preserving features

### Security Features
- **Encrypted Data**: All sensitive information encrypted using FHEVM
- **Access Control**: Proper permissions for encrypted data access
- **Reentrancy Protection**: Safe contract interactions
- **Pausable**: Emergency stop functionality

## 📚 Documentation

* [FHEVM Documentation](https://docs.zama.ai/protocol/)
* [FHEVM Hardhat Setup Guide](https://docs.zama.ai/protocol/solidity-guides/getting-started/quick-start-tutorial/turn_it_into_fhevm)
* [FHEVM Testing Guide](https://docs.zama.ai/protocol/solidity-guides/testing/)
* [FHEVM Hardhat Plugin](https://docs.zama.ai/protocol/solidity-guides/getting-started/quick-start-tutorial/turn_it_into_fhevm)

## 🆘 Support

* **GitHub Issues**: Report bugs or request features
* **Documentation**: [FHEVM Docs](https://docs.zama.ai/protocol/)
* **Community**: [Zama Discord](https://discord.gg/zama)

## 📄 License

This project is licensed under the MIT License.

---

**Built with ❤️ using FHEVM by Zama**