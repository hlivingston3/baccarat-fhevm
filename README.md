# FHEVM Baccarat Game

A Hardhat-based privacy-preserving Baccarat game built with Fully Homomorphic Encryption (FHE) using the FHEVM protocol by Zama.

## Quick Start

For detailed instructions see:
[FHEVM Documentation](https://docs.zama.ai/protocol/)

### Prerequisites

- **Node.js**: Version 20 or higher
- **npm or yarn**: Package manager

### Installation

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Set up environment variables**

   ```bash
   cd fhevm-contracts
   npx hardhat vars set MNEMONIC

   # Set your Infura API key for network access
   npx hardhat vars set INFURA_API_KEY

   # Optional: Set Etherscan API key for contract verification
   npx hardhat vars set ETHERSCAN_API_KEY
   ```

3. **Compile and test**

   ```bash
   cd fhevm-contracts
   npm run compile
   npm run test
   ```

4. **Deploy to local network**

   ```bash
   cd fhevm-contracts
   # Start a local FHEVM-ready node
   npx hardhat node
   # Deploy to local network
   npx hardhat deploy --network localhost
   ```

5. **Deploy to Sepolia Testnet**

   ```bash
   cd fhevm-contracts
   # Deploy to Sepolia
   npx hardhat deploy --network sepolia
   # Verify contract on Etherscan
   npx hardhat verify --network sepolia <CONTRACT_ADDRESS>
   ```

6. **Test on Sepolia Testnet**

   ```bash
   cd fhevm-contracts
   # Once deployed, you can run a simple test on Sepolia.
   npx hardhat test --network sepolia
   ```

7. **Run frontend**

   ```bash
   # Start development server
   npm run dev
   # Build for production
   npm run build
   ```

## 🚀 Deploy to Vercel

### One-Click Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=YOUR_GITHUB_REPO_URL)

### Manual Deployment

1. **Install Vercel CLI**
   ```bash
   npm install -g vercel
   ```

2. **Deploy**
   ```bash
   vercel --prod
   ```

### GitHub Integration

1. Push your code to GitHub
2. Go to [Vercel Dashboard](https://vercel.com/new)
3. Import your repository
4. Vercel will auto-detect Vite configuration
5. Click **Deploy**

### Environment Variables

Environment variables are pre-configured in [`vercel.json`](vercel.json):
- `VITE_CONTRACT_ADDRESS` - Contract address on Sepolia
- `VITE_CHAIN_ID` - Sepolia chain ID (11155111)
- `VITE_RPC_URL` - Sepolia RPC endpoint
- `VITE_EXPLORER_URL` - Etherscan explorer URL

To update contract address after new deployment, edit [`vercel.json`](vercel.json) and push to trigger redeployment.

## 📁 Project Structure

```
fhevm-baccarat-game/
├── fhevm-contracts/
│   ├── contracts/           # Smart contract source files
│   │   └── FHEBaccaratGame.sol
│   ├── deploy/              # Deployment scripts
│   ├── test/                # Test files
│   ├── hardhat.config.ts    # Hardhat configuration
│   └── package.json         # Contract dependencies
├── src/                     # Frontend source code
│   ├── components/          # React components
│   ├── contracts/           # Contract interaction
│   └── config.js            # Contract configuration
└── package.json             # Frontend dependencies
```

## 📜 Available Scripts

### Smart Contracts

| Script             | Description              |
| ------------------ | ------------------------ |
| `npm run compile`  | Compile all contracts    |
| `npm run test`     | Run all tests            |
| `npm run coverage` | Generate coverage report |
| `npm run clean`    | Clean build artifacts    |

### Frontend

| Script            | Description                   |
| ----------------- | ----------------------------- |
| `npm run dev`     | Start Vite development server |
| `npm run build`   | Build for production          |
| `npm run preview` | Preview production build      |

## 🎮 Game Features

### Privacy Features

- **Encrypted Random Generation**: Uses `FHE.randEuint8()` for provably fair card dealing
- **Encrypted Winnings Storage**: Player balances stored as encrypted `euint32` values
- **Asynchronous Decryption**: Privacy-preserving withdrawals via DecryptionOracle
- **FHE Permissions**: Proper access control using `FHE.allow()` for encrypted data viewing

### Game Mechanics

- **Bet Types**: Player, Banker, or Tie
- **Bet Limits**: 0.001 - 0.05 ETH
- **Payouts**: 
  - Player: 2x (1:1)
  - Banker: 1.95x (0.95:1)
  - Tie: 9x (8:1)
- **Traditional Baccarat Rules**: Standard third-card rules applied

## 🛠 Smart Contract Details

### Deployment Information

- **Contract Address**: `0xaDF6b9B84eCdEa3af4377ee1FCD3dd3dC4dC90a6`
- **Network**: Sepolia Testnet (Chain ID: 11155111)
- **Explorer**: [View on Etherscan](https://sepolia.etherscan.io/address/0xaDF6b9B84eCdEa3af4377ee1FCD3dd3dC4dC90a6)
- **Solidity Version**: 0.8.27

### Core Functions

**Traditional Betting**
- `placeBet(BetType _betType)`: Place a bet with visible amounts
- `withdrawWinnings()`: Withdraw traditional winnings
- `getPlayerWinnings(address player)`: View traditional balance

**Encrypted Privacy Features**
- `requestEncryptedWithdrawal()`: Initiate encrypted withdrawal (Step 1)
- `withdrawEncryptedWinningsCallback()`: Process decrypted withdrawal (Step 2)
- `getEncryptedPlayerWinnings(address player)`: View encrypted balance (requires permission)

**Administrative**
- `setBettingLimits(uint256 _minBet, uint256 _maxBet)`: Update bet limits
- `pause()` / `unpause()`: Emergency controls
- `withdraw(uint256 amount)`: Owner withdraws house balance

## 🔧 FHEVM Implementation

### Encrypted Random Number Generation
```solidity
function _generateEncryptedCard() internal returns (euint8) {
    euint8 encryptedRandom = FHE.randEuint8();
    // Generates cryptographically secure random card (0-9)
}
```

### Permission Management
```solidity
function _addEncryptedWinnings(address player, euint32 amount) internal {
    encryptedPlayerWinnings[player] = FHE.add(encryptedPlayerWinnings[player], amount);
    
    // Grant decryption permissions
    FHE.allow(encryptedPlayerWinnings[player], player);        // Player can view
    FHE.allow(encryptedPlayerWinnings[player], address(this)); // Contract can use
}
```

### Asynchronous Decryption
```solidity
// Step 1: Request decryption
function requestEncryptedWithdrawal() external {
    uint256 requestId = FHE.requestDecryption(cts, callback);
}

// Step 2: Process decrypted value (called by relayer)
function withdrawEncryptedWinningsCallback(uint256 requestId, bytes memory cleartexts) external {
    FHE.checkSignatures(requestId, cleartexts, proof); // Verify KMS signatures
    // Transfer ETH to player
}
```

## 📊 Contract Statistics

| Metric              | Value               |
| ------------------- | ------------------- |
| Deployment Gas      | 3,425,561           |
| Solidity Version    | 0.8.27              |
| Network             | Sepolia (11155111)  |
| Test Coverage       | 23/23 passing       |
| Min Bet             | 0.001 ETH           |
| Max Bet             | 0.05 ETH            |
| Payout - Player     | 2x (1:1)            |
| Payout - Banker     | 1.95x (0.95:1)      |
| Payout - Tie        | 9x (8:1)            |

## 🧪 Testing

```bash
cd fhevm-contracts
npx hardhat test
```

**Test Coverage**: 23/23 passing ✅

- Deployment validation
- Traditional betting (Player, Banker, Tie)
- Game flow and card dealing
- Payout calculations
- Owner functions (pause, limits, withdraw)
- Game statistics tracking
- FHEVM encrypted storage

## 📚 Documentation

- [FHEVM Documentation](https://docs.zama.ai/fhevm)
- [FHEVM Hardhat Setup Guide](https://docs.zama.ai/protocol/solidity-guides/getting-started/setup)
- [FHEVM Testing Guide](https://docs.zama.ai/protocol/solidity-guides/development-guide/hardhat/write_test)
- [FHEVM Hardhat Plugin](https://docs.zama.ai/protocol/solidity-guides/development-guide/hardhat)

## 📄 License

This project is licensed under the BSD-3-Clause-Clear License. See the [LICENSE](LICENSE) file for details.

## 🆘 Support

- **GitHub Issues**: [Report bugs or request features](https://github.com/zama-ai/fhevm/issues)
- **Documentation**: [FHEVM Docs](https://docs.zama.ai)
- **Community**: [Zama Discord](https://discord.gg/zama)

## 🔒 Security Notes

- Never commit `.env` files or private keys to Git
- Use Hardhat's `vars` system for sensitive data (stored locally in `~/.hardhat/vars.json`)
- Environment variables in [`vercel.json`](vercel.json) are safe to commit (public contract addresses only)
- For private repos, use GitHub personal access tokens for authentication

---

**Built with ❤️ by the Zama team**