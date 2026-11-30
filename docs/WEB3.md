# WEB3.md

## Network target

- Ethereum Sepolia Testnet
- Chain ID decimal `11155111`, hex `0xaa36a7`
- `isConnected` in `Web3Context` is true only when an address is present **and** the observed chain ID is Sepolia. A connected wallet on another network is treated as disconnected.

## Wallet connection flow

1. Detect `window.ethereum`.
2. Create `BrowserProvider` from `ethers` v6.
3. Request accounts (`eth_requestAccounts`).
4. Check `eth_chainId`, switch with `wallet_switchEthereumChain`; on code `4902`, add Sepolia with `wallet_addEthereumChain`.
5. Read address, chain ID and ETH balance.
6. Expose `provider`/`signer` to consumers and surface errors through `ErrorBanner` or inline alerts.

Silent restore uses `eth_accounts`; `chainChanged` and `accountsChanged` re-run the check/refresh path. Wrong-network rejection keeps protected actions disabled.

## Required error cases

- MetaMask not installed
- User rejects account connection (`4001`)
- User rejects network switch
- Unsupported network remains active
- Provider/signer unavailable
- Balance read failure
- Configured address invalid, wrong chain, no bytecode, or runtime code hash does not match the bundled V2 artifact
- V2 revert reasons (stale oracle, LTV/DSR cap, insufficient collateral, wrong status, paused, not owner/oracle/applicant)

## Contract flow

- `/deploy` uses `ContractFactory(SPATIAL_MORTGAGE_ABI, SPATIAL_MORTGAGE_BYTECODE, signer)`. MetaMask signs; no private key in the repo.
- Deployed address is stored at `aura.spatialMortgage.address`; `VITE_SPATIAL_MORTGAGE_ADDRESS` is the fallback.
- `validateDeployedContractAddress(provider, address)` checks address syntax, Sepolia chain ID, non-empty code and (for a configured address) that `eth_getCode` matches the bundled V2 runtime identity. A wrong-network, empty-code or wrong-contract address is not "ready".
- `Web3Context` exposes `provider` and `signer`.
- `MortgageDrawer.handleSubmit` calls:
  - `submitApplication(region, areaSqFt, downPaymentPercent, monthlyIncomeHKD, tenorYears, requestedLoanHKD)`
  - `depositCollateral()` payable
  - `borrow(appId)`
  - `repayETH(loanId)` payable
- App IDs and loan IDs are read from enriched events; gas, Etherscan link, valuation, LTV/DSR and risk are shown in the receipt.
- Owner console on `/deploy` calls `approveApplication`, `rejectApplication`, `setOracle`, `setPaused`, `transferOwnership`/`acceptOwnership` and `liquidate`. `setRiskParameters`, `accrueInterest`, `withdrawCollateral` and the per-loan getters exist on-chain but have no UI control in this build.
- `PortfolioAnalyticsCard` reads paginated `getApplications(from,to)` rows via one Multicall3 `aggregate3` call, with a sequential fallback.

## ethers v6 reminders

Use:

```ts
new ethers.BrowserProvider(window.ethereum)
await provider.getSigner()
await provider.getBalance(address)
ethers.formatEther(balance)
new ethers.Contract(address, SPATIAL_MORTGAGE_ABI, signer)
```

Do not use v5 syntax (`ethers.providers.Web3Provider`, `ethers.utils.*`).

## LTV wording

The 70% LTV and 50% DSR values in V2 are **demo policy parameters**, not a full HKMA policy engine. They are enforced on chain for this teaching simulation, but the real limit depends on property class, occupancy, obligations, valuation source and effective dates. See `docs/REGULATORY.md` section 8.
