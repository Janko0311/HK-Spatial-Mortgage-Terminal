import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { BrowserProvider, ethers, type JsonRpcSigner } from 'ethers'
import { SEPOLIA_CHAIN_ID_HEX, SEPOLIA_NETWORK_PARAMS } from '../lib/constants'
import {
  isChainNotRecognizedError,
  isUserRejection,
  normalizeChainId,
} from '../lib/wallet'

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
const SEPOLIA_CHAIN_ID = normalizeChainId(SEPOLIA_CHAIN_ID_HEX)

const isSepolia = (chainId: unknown) => normalizeChainId(chainId) === SEPOLIA_CHAIN_ID

const errorText = (error: unknown) => {
  if (!error || typeof error !== 'object') return 'Unknown error.'
  const candidate = error as { shortMessage?: unknown; message?: unknown }
  if (typeof candidate.shortMessage === 'string') return candidate.shortMessage
  if (typeof candidate.message === 'string') return candidate.message
  return 'Unknown error.'
}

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
    const nextSigner = await browserProvider.getSigner()
    const userAddress = await nextSigner.getAddress()
    const network = await browserProvider.getNetwork()
    const walletBalance = await browserProvider.getBalance(userAddress)

    const normalizedChainId = normalizeChainId(network.chainId)
    setAddress(userAddress)
    setChainId(normalizedChainId)
    setBalance(ethers.formatEther(walletBalance))
    return normalizedChainId
  }, [])

  const ensureSepolia = useCallback(async () => {
    if (!window.ethereum) {
      throw new Error('MetaMask not detected. Please install MetaMask.')
    }

    const currentChainId = await window.ethereum.request({ method: 'eth_chainId' })
    if (isSepolia(currentChainId)) return

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: SEPOLIA_CHAIN_ID_HEX }],
      })
    } catch (switchError: unknown) {
      if (!isChainNotRecognizedError(switchError)) throw switchError
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [SEPOLIA_NETWORK_PARAMS],
      })
    }
  }, [])

  const refreshSession = useCallback(
    async (browserProvider: BrowserProvider) => {
      const initialChainId = await readWalletState(browserProvider)
      if (isSepolia(initialChainId)) {
        return { chainId: initialChainId, switched: false }
      }

      await ensureSepolia()
      const refreshedProvider = new BrowserProvider(window.ethereum!)
      setProvider(refreshedProvider)
      const refreshedChainId = await readWalletState(refreshedProvider)
      return { chainId: refreshedChainId, switched: true }
    },
    [ensureSepolia, readWalletState]
  )

  const connectWallet = useCallback(async () => {
    setIsConnecting(true)
    clearError()

    try {
      if (!window.ethereum) {
        setUiError('MetaMask Missing', 'MetaMask not detected. Please install MetaMask.')
        return
      }

      try {
        await window.ethereum.request({ method: 'eth_requestAccounts' })
      } catch (error) {
        setUiError(
          isUserRejection(error) ? 'Request Rejected' : 'Wallet Connection Failed',
          isUserRejection(error)
            ? 'You rejected the MetaMask request.'
            : `Unable to connect to MetaMask: ${errorText(error)}`
        )
        return
      }

      try {
        await ensureSepolia()
      } catch (error) {
        setUiError(
          isUserRejection(error) ? 'Network Switch Rejected' : 'Network Switch Failed',
          isUserRejection(error)
            ? 'Approve the Sepolia network switch in MetaMask; protected actions remain disabled.'
            : `Unable to switch MetaMask to Sepolia: ${errorText(error)}`
        )
        return
      }

      try {
        const browserProvider = new BrowserProvider(window.ethereum)
        setProvider(browserProvider)
        const activeChainId = await readWalletState(browserProvider)
        if (!isSepolia(activeChainId)) {
          setUiError('Wrong Network', 'MetaMask must be on Sepolia Testnet (chain 11155111).')
        }
      } catch (error) {
        setUiError('Wallet Data Failed', `Unable to read wallet details: ${errorText(error)}`)
      }
    } finally {
      setIsConnecting(false)
    }
  }, [ensureSepolia, readWalletState])

  useEffect(() => {
    if (!window.ethereum?.request) return

    let cancelled = false

    const restoreSession = async () => {
      try {
        const accounts = await window.ethereum!.request({ method: 'eth_accounts' })
        if (cancelled || !Array.isArray(accounts) || accounts.length === 0) return

        const browserProvider = new BrowserProvider(window.ethereum!)
        setProvider(browserProvider)
        const { chainId: activeChainId } = await refreshSession(browserProvider)
        if (cancelled) return

        if (!isSepolia(activeChainId)) {
          setUiError('Wrong Network', 'MetaMask must be on Sepolia Testnet (chain 11155111).')
          return
        }
        clearError()
      } catch (error) {
        if (cancelled) return
        setUiError(
          isUserRejection(error) ? 'Network Switch Rejected' : 'Reconnect Failed',
          isUserRejection(error)
            ? 'Approve the Sepolia network switch in MetaMask to restore your wallet session.'
            : `Could not restore the wallet session: ${errorText(error)}`
        )
      }
    }

    void restoreSession()
    return () => {
      cancelled = true
    }
  }, [refreshSession])

  useEffect(() => {
    if (!window.ethereum?.on) return

    const handleAccountsChanged = async (accounts: string[]) => {
      if (!accounts.length) {
        setAddress(null)
        setBalance(null)
        setChainId(null)
        setProvider(null)
        setSigner(null)
        clearError()
        return
      }

      try {
        const browserProvider = new BrowserProvider(window.ethereum!)
        setProvider(browserProvider)
        const { chainId: activeChainId } = await refreshSession(browserProvider)
        if (!isSepolia(activeChainId)) {
          setUiError('Wrong Network', 'MetaMask must be on Sepolia Testnet (chain 11155111).')
        } else {
          clearError()
        }
      } catch (error) {
        setUiError(
          isUserRejection(error) ? 'Network Switch Rejected' : 'Account Update Failed',
          isUserRejection(error)
            ? 'Approve the Sepolia network switch in MetaMask to continue.'
            : `Could not refresh wallet account data: ${errorText(error)}`
        )
      }
    }

    const handleChainChanged = async () => {
      setUiError('Network Check', 'Checking MetaMask network and switching to Sepolia if needed...')

      try {
        const browserProvider = new BrowserProvider(window.ethereum!)
        setProvider(browserProvider)
        const { chainId: activeChainId } = await refreshSession(browserProvider)
        if (!isSepolia(activeChainId)) {
          setUiError(
            'Wrong Network',
            'MetaMask must be on Sepolia Testnet (chain 11155111). Protected actions remain disabled.'
          )
        } else {
          clearError()
        }
      } catch (error) {
        setUiError(
          isUserRejection(error) ? 'Network Switch Rejected' : 'Network Update Failed',
          isUserRejection(error)
            ? 'Approve the Sepolia network switch in MetaMask; protected actions are disabled until then.'
            : `Could not switch to Sepolia: ${errorText(error)}`
        )
      }
    }

    window.ethereum.on('accountsChanged', handleAccountsChanged)
    window.ethereum.on('chainChanged', handleChainChanged)

    return () => {
      window.ethereum?.removeListener?.('accountsChanged', handleAccountsChanged)
      window.ethereum?.removeListener?.('chainChanged', handleChainChanged)
    }
  }, [refreshSession])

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
      .catch((error: unknown) => {
        if (!cancelled) {
          setSigner(null)
          setUiError('Signer Unavailable', `Could not create a wallet signer: ${errorText(error)}`)
        }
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
      isConnected: Boolean(address && isSepolia(chainId)),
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
