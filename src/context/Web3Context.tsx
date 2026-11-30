import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { BrowserProvider, ethers, type JsonRpcSigner } from 'ethers'
import {
  SEPOLIA_CHAIN_ID_HEX,
  SEPOLIA_NETWORK_PARAMS,
} from '../lib/constants'

type Web3Error = {
  title: string
  message: string
}

type Web3State = {
  address: string | null
  balance: string | null
  chainId: string | null
  isConnected: boolean
  isConnecting: boolean
  provider: BrowserProvider | null
  signer: JsonRpcSigner | null
  error: Web3Error | null
  connectWallet: () => Promise<void>
  clearError: () => void
}

const Web3Context = createContext<Web3State | null>(null)

export function Web3Provider({ children }: { children: React.ReactNode }) {
  const [address, setAddress] = useState<string | null>(null)
  const [balance, setBalance] = useState<string | null>(null)
  const [chainId, setChainId] = useState<string | null>(null)
  const [provider, setProvider] = useState<BrowserProvider | null>(null)
  const [signer, setSigner] = useState<JsonRpcSigner | null>(null)
  const [isConnecting, setIsConnecting] = useState(false)
  const [error, setError] = useState<Web3Error | null>(null)

  const clearError = () => setError(null)

  const setUiError = (title: string, message: string) => {
    setError({ title, message })
  }

  const readWalletState = useCallback(async (browserProvider: BrowserProvider) => {
    const signer = await browserProvider.getSigner()
    const userAddress = await signer.getAddress()
    const network = await browserProvider.getNetwork()
    const walletBalance = await browserProvider.getBalance(userAddress)

    const chainIdHex = `0x${network.chainId.toString(16)}`
    setAddress(userAddress)
    setChainId(chainIdHex)
    setBalance(ethers.formatEther(walletBalance))
    return chainIdHex
  }, [])

  const ensureSepolia = useCallback(async () => {
    if (!window.ethereum) {
      throw new Error('METAMASK_MISSING')
    }

    const currentChainId = (await window.ethereum.request({
      method: 'eth_chainId',
    })) as string

    if (currentChainId === SEPOLIA_CHAIN_ID_HEX) {
      return
    }

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: SEPOLIA_CHAIN_ID_HEX }],
      })
    } catch (switchError: any) {
      if (switchError?.code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [SEPOLIA_NETWORK_PARAMS],
        })
      } else {
        throw switchError
      }
    }
  }, [])

  const connectWallet = useCallback(async () => {
    setIsConnecting(true)
    clearError()

    try {
      if (!window.ethereum) {
        setUiError('MetaMask Missing', 'MetaMask not detected. Please install MetaMask.')
        return
      }

      await window.ethereum.request({ method: 'eth_requestAccounts' })
      await ensureSepolia()

      const browserProvider = new BrowserProvider(window.ethereum)
      setProvider(browserProvider)

      const activeChainId = await readWalletState(browserProvider)
      if (activeChainId !== SEPOLIA_CHAIN_ID_HEX) {
        setUiError('Wrong Network', 'MetaMask must be on Sepolia Testnet (chain 11155111).')
      }
    } catch (err: any) {
      if (err?.code === 4001) {
        setUiError('Request Rejected', 'You rejected the MetaMask request.')
      } else {
        setUiError(
          'Wallet Connection Failed',
          'Unable to connect wallet or switch to Sepolia Testnet.'
        )
      }
    } finally {
      setIsConnecting(false)
    }
  }, [ensureSepolia, readWalletState])

  useEffect(() => {
    if (!window.ethereum?.request) return

    let cancelled = false
    window.ethereum
      .request({ method: 'eth_accounts' })
      .then(async (accounts: unknown) => {
        if (cancelled || !Array.isArray(accounts) || accounts.length === 0) return
        const browserProvider = new BrowserProvider(window.ethereum!)
        if (cancelled) return
        setProvider(browserProvider)
        const activeChainId = await readWalletState(browserProvider)
        if (!cancelled && activeChainId !== SEPOLIA_CHAIN_ID_HEX) {
          setUiError('Wrong Network', 'MetaMask must be on Sepolia Testnet (chain 11155111).')
        }
      })
      .catch(() => undefined)

    return () => {
      cancelled = true
    }
  }, [readWalletState])

  useEffect(() => {
    if (!window.ethereum?.on) return

    const handleAccountsChanged = async (accounts: string[]) => {
      if (!accounts.length) {
        setAddress(null)
        setBalance(null)
        setChainId(null)
        setProvider(null)
        setSigner(null)
        return
      }

      try {
        const browserProvider = new BrowserProvider(window.ethereum!)
        setProvider(browserProvider)
        const activeChainId = await readWalletState(browserProvider)
        if (activeChainId !== SEPOLIA_CHAIN_ID_HEX) {
          setUiError('Wrong Network', 'MetaMask must be on Sepolia Testnet (chain 11155111).')
        }
      } catch {
        setUiError('Account Update Failed', 'Could not refresh wallet account data.')
      }
    }

    const handleChainChanged = async () => {
    try {
      const browserProvider = new BrowserProvider(window.ethereum!)
      setProvider(browserProvider)
      const activeChainId = await readWalletState(browserProvider)
      if (activeChainId !== SEPOLIA_CHAIN_ID_HEX) {
        setUiError('Wrong Network', 'Sepolia is required. Attempting to switch MetaMask back to Sepolia.')
        try {
          await ensureSepolia()
          const refreshedProvider = new BrowserProvider(window.ethereum!)
          setProvider(refreshedProvider)
          const refreshedChainId = await readWalletState(refreshedProvider)
          if (refreshedChainId !== SEPOLIA_CHAIN_ID_HEX) {
            setUiError('Wrong Network', 'MetaMask must be on Sepolia Testnet (chain 11155111). Protected actions remain disabled.')
          }
        } catch (switchError: any) {
          if (switchError?.code === 4001) {
            setUiError('Wrong Network', 'Sepolia is required. Approve the network switch in MetaMask; protected actions are disabled until then.')
          } else {
            setUiError('Network Update Failed', 'Could not switch to Sepolia. Protected actions remain disabled until Sepolia is active.')
          }
        }
      } else {
        clearError()
      }
    } catch (err: any) {
      if (err?.code === 4001) {
        setUiError('Wrong Network', 'Sepolia is required. Approve the network switch in MetaMask.')
      } else {
        setUiError('Network Update Failed', 'Could not refresh network data.')
      }
    }
  }

    window.ethereum.on('accountsChanged', handleAccountsChanged)
    window.ethereum.on('chainChanged', handleChainChanged)

    return () => {
      window.ethereum?.removeListener?.('accountsChanged', handleAccountsChanged)
      window.ethereum?.removeListener?.('chainChanged', handleChainChanged)
    }
  }, [ensureSepolia, readWalletState])

  useEffect(() => {
    if (!provider) {
      setSigner(null)
      return
    }

    let cancelled = false
    provider
      .getSigner()
      .then((nextSigner) => {
        if (!cancelled) setSigner(nextSigner)
      })
      .catch(() => {
        if (!cancelled) setSigner(null)
      })

    return () => {
      cancelled = true
    }
  }, [provider])

  const value = useMemo(
    () => ({
      address,
      balance,
      chainId,
      isConnected: Boolean(address && chainId === SEPOLIA_CHAIN_ID_HEX),
      isConnecting,
      provider,
      signer,
      error,
      connectWallet,
      clearError,
    }),
    [address, balance, chainId, isConnecting, provider, signer, error, connectWallet]
  )

  return <Web3Context.Provider value={value}>{children}</Web3Context.Provider>
}

export function useWeb3() {
  const context = useContext(Web3Context)
  if (!context) {
    throw new Error('useWeb3 must be used within Web3Provider')
  }
  return context
}
