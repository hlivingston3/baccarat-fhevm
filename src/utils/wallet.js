import { ethers } from 'ethers';

/**
 * Check if MetaMask is installed
 * @returns {boolean}
 */
export const isMetaMaskInstalled = () => {
  return typeof window.ethereum !== 'undefined';
};

/**
 * Connect to MetaMask wallet
 * @returns {Promise<object>} - Provider and account information
 */
export const connectWallet = async () => {
  if (!isMetaMaskInstalled()) {
    throw new Error('MetaMask is not installed');
  }

  try {
    const provider = new ethers.providers.Web3Provider(window.ethereum);
    const accounts = await provider.send('eth_requestAccounts', []);
    const signer = provider.getSigner();
    const balance = await signer.getBalance();
    const network = await provider.getNetwork();

    return {
      provider,
      signer,
      account: accounts[0],
      balance: ethers.utils.formatEther(balance),
      chainId: network.chainId,
    };
  } catch (error) {
    console.error('Failed to connect wallet:', error);
    throw error;
  }
};

/**
 * Switch to Sepolia network
 * @returns {Promise<void>}
 */
export const switchToSepolia = async () => {
  const sepoliaChainId = '0xaa36a7'; // 11155111 in hex

  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: sepoliaChainId }],
    });
  } catch (switchError) {
    // This error code indicates that the chain has not been added to MetaMask
    if (switchError.code === 4902) {
      try {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [
            {
              chainId: sepoliaChainId,
              chainName: 'Sepolia Testnet',
              nativeCurrency: {
                name: 'Sepolia ETH',
                symbol: 'ETH',
                decimals: 18,
              },
              rpcUrls: ['https://sepolia.infura.io/v3/'],
              blockExplorerUrls: ['https://sepolia.etherscan.io'],
            },
          ],
        });
      } catch (addError) {
        throw new Error('Failed to add Sepolia network');
      }
    } else {
      throw new Error('Failed to switch to Sepolia network');
    }
  }
};

/**
 * Get current wallet balance
 * @param {object} provider - Ethers provider
 * @param {string} address - Wallet address
 * @returns {Promise<string>} - Balance in ETH
 */
export const getBalance = async (provider, address) => {
  try {
    const balance = await provider.getBalance(address);
    return ethers.utils.formatEther(balance);
  } catch (error) {
    console.error('Failed to get balance:', error);
    throw error;
  }
};

/**
 * Listen to account changes
 * @param {function} callback - Callback function to handle account change
 */
export const onAccountChanged = (callback) => {
  if (isMetaMaskInstalled()) {
    window.ethereum.on('accountsChanged', (accounts) => {
      callback(accounts[0]);
    });
  }
};

/**
 * Listen to network changes
 * @param {function} callback - Callback function to handle network change
 */
export const onNetworkChanged = (callback) => {
  if (isMetaMaskInstalled()) {
    window.ethereum.on('chainChanged', (chainId) => {
      callback(parseInt(chainId, 16));
    });
  }
};

/**
 * Remove event listeners
 */
export const removeWalletListeners = () => {
  if (isMetaMaskInstalled()) {
    window.ethereum.removeAllListeners('accountsChanged');
    window.ethereum.removeAllListeners('chainChanged');
  }
};
