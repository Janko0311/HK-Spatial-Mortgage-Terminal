import type { Eip1193Provider } from 'ethers'

type EthereumProvider = Eip1193Provider & {
  on?: (event: string, listener: (...args: any[]) => void) => void
  removeListener?: (event: string, listener: (...args: any[]) => void) => void
}

declare global {
  interface Window {
    ethereum?: EthereumProvider
  }

  interface ImportMetaEnv {
    readonly VITE_SPATIAL_MORTGAGE_ADDRESS?: string
  }

  interface ImportMeta {
    readonly env: ImportMetaEnv
  }
}

export {}
