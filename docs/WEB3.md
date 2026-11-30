# WEB3.md

## Network Target
- Ethereum Sepolia Testnet
- Chain ID (decimal): `11155111`
- Chain ID (hex): `0xaa36a7`
- `isConnected` in `Web3Context` is true only when an address is present **and** the
  observed chain ID equals `0xaa36a7` (`src/context/Web3Context.tsx:220`). A connected
  wallet on another network is deliberately treated as disconnected.

## Wallet Connection Flow
1. Check if `window.ethereum` exists
2. Create `BrowserProvider` from `ethers` v6
3. Request accounts (`eth_requestAccounts`)
4. Check current chain (`eth_chainId`) and switch to Sepolia if necessary
   (`wallet_switchEthereumChain`; on code `4902`, `wallet_addEthereumChain`)
5. Read signer address, chain ID and ETH balance (`readWalletState`,
   `Web3Context.tsx:43-52`)
6. Update UI state and expose `provider` / `signer` to consumers

## Session and network lifecycle
The following is the Web3 layer's specified session contract; check the current
`src/context/Web3Context.tsx` when auditing a particular build.

- **Reconnect on load:** the Web3 layer re-attaches to accounts the user has already
  authorised (silent `eth_accounts` reconnect) so a page refresh restores the connected
  state without a second signature prompt. If the wallet is not authorised yet, the user
  still clicks `Connect Wallet`.
- **Continuous Sepolia enforcement:** `chainChanged` re-runs the Sepolia check (and the
  switch/add flow where the wallet permits) rather than merely refreshing displayed
  values; `accountsChanged` refreshes address and balance. Handlers are registered and
   removed in `Web3Context.tsx:185-191`, and `isConnected` requires the Sepolia chain ID
   (`:220`). Until the chain is back on Sepolia, protected actions stay disabled and
  the wrong-network banner remains.
- **Wrong-network handling:** switching away from Sepolia invalidates `isConnected`, so
  `Apply Mortgage (借錢)` is disabled and the UI shows the protected state. Rejecting the
  switch keeps that protected state rather than silently allowing a transaction on the
  wrong chain.
- **Reconnect after rejection or account change:** clearing accounts nulls address and
  balance; the user can reconnect from the connect button in the top bar or the drawer.

## Required Error Cases
- MetaMask not installed
- User rejects account connection (`4001`)
- User rejects network switch
- Unsupported network remains active
- Provider unavailable / signer unavailable
- Balance read failure
- Configured contract address invalid, on the wrong chain, or with no bytecode

All of these surface through the shared `ErrorBanner` or inline drawer messages; none
are silently logged to the console.

## Contract Flow
- `/deploy` uses `ContractFactory` with bundled bytecode; MetaMask signs, no private key in repo
- Deployed address is stored in `localStorage` (`aura.spatialMortgage.address`); `VITE_SPATIAL_MORTGAGE_ADDRESS` is the fallback
- **Address/code/chain validation:** `validateDeployedContractAddress(provider, address)`
  (`src/lib/contract.ts:356-385`) checks the `0x` + 40-hex address pattern, verifies the
  provider is on chain `11155111`, and calls `getCode(address)` to confirm bytecode exists;
  otherwise it returns a user-facing reason. A wrong-network or empty-code address must
  not be treated as a ready contract.
- `Web3Context` exposes `provider` and `signer` for contract calls
- The mortgage drawer's `handleSubmit` calls
  `submitApplication(region, propertyValue, downPaymentPercent, monthlyIncome, tenorYears, requestedLoan)`
  and waits for the receipt (`MortgageDrawer.tsx`, `handleSubmit`)
- Application IDs are read from the `ApplicationSubmitted` event in the receipt (same
  function); gas spent and an Etherscan link are shown in the receipt
- `PortfolioAnalyticsCard` reads up to 25 application rows from the registry via one
  Multicall3 `aggregate3` call, with a sequential fallback, when a provider and configured
  address are available (`PortfolioAnalyticsCard.tsx`)

## LTV wording
The 70% LTV value in the drawer matches the HKMA headline limit standardised on
16 Oct 2024, but is used only as a **demo reference threshold** for a warning and
risk banding. It is not a full HKMA policy implementation and is not enforced by V1. The
contract records the loan figure verbatim; the displayed LTV is derived from the simulated
appraisal in the drawer. See `docs/REGULATORY.md` section 8 and `docs/CONTRACT_NOTES.md`.

## ethers v6 Reminder
Use:
- `new ethers.BrowserProvider(window.ethereum)`
- `await provider.getSigner()`
- `await provider.getBalance(address)`
- `ethers.formatEther(balance)`

Do NOT use v5 syntax:
- `ethers.providers.Web3Provider`
- `ethers.utils.formatEther`
