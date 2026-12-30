# Burner Loans Composites Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Run combined Burner Loans actions through BurnerLoansComposites (one transaction), add repay-with-USDe, close-with-collateral, borrow-and-swap and leverage, and make every action work from a Safe.

**Architecture:** Pure encoders build Composites batches and grants (tested in isolation). Pure flow builders turn form inputs plus quotes into an abstract `CompositeAction`. `toWalletSteps` turns that action into wallet steps for an EOA (approve → sign → `executeWithGrant`) or a Safe (one `sendCalls` batch, or sequential proposals). `useTxSequence` gains sign steps and a Safe mode that never waits for receipts.

**Tech Stack:** React 19, TypeScript strict, wagmi 2 / viem 2, vitest, Playwright + anvil Sepolia fork for e2e.

**Spec:** `docs/superpowers/specs/2026-12-20-burner-loans-composites-design.md`

## Global Constraints

- UI copy says "liquidated", never "seized".
- Leverage is an option in the Borrow tab ("Use the borrowed OHM: Keep as OHM / Swap to USDe / Add to collateral"), not a tab.
- Leverage presets: 1.5×, 2×, 3×, 4×, each labelled with its health. Other modes keep 50/75/90%.
- Repay tab: "Pay with: OHM / USDe / Collateral". Collateral is full close only.
- Slippage default 0.5% (50 bps), editable in the review dialog.
- Grants for EOAs and batching Safes: `multiple = false`. Non-batching Safe fallback: `multiple = true`, deadline now + 72h.
- Wallet kind `unknown` blocks sending.
- Mainnet Composites addresses stay empty; the new flows are hidden when Composites isn't deployed on the chain.
- Contract facts (Sepolia, from olympus-v3 `origin/feat/burner-loans-sepolia`):
  - Composites `0x38d8fc4f435c31bEFAa432A24D4FF7FED635ce9E`, Auth `0xb41D0a236A8653AB1Ba2aF4ea58e857dAC6AF991`, QuoterV2 `0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3`, flash lender `0xcb22361599C259dfe92eB858232F94E41A0685CF`, DAI `0x0bfE78f082d6f54fb6e5c8d3797ED9b6313395Ac`. Pool fee 3000. Routes: OHM↔USDe direct; DAI↔USDe direct; OHM↔DAI via USDe.
  - EIP-712 domain `{ chainId, verifyingContract: Auth }` (no name/version). Type `Grant(address account,address operator,uint256 accountEpoch,uint256 pairEpoch,uint48 deadline,bool multiple,uint8 actions,bytes32 context,bytes32 permissionsHash,bytes32 signatureDataHash)`, `signatureData = 0x`.
  - Operation kinds 0–7 and their tuple encodings as in the spec research (Deposit, Borrow, Repay, Withdraw, Extend, ConvertDaiUsds, SwapExactInput, SwapExactOutput). Exact-output routes are reversed (tokenOut first).
  - Users approve Composites for funding. Borrow/withdraw recipient must be Composites when the output is swapped.
  - The flash lender's real capacity is its DAI `balanceOf`, not `maxFlashLoan`.

## Review Focus

1. Quote goes stale between review and signing → the batch reverts with a clear "price moved" message instead of a raw revert; requoting fixes it. (Task 7 test: `describeTxError` maps `InsufficientReturn`/`InputLimitExceeded`/`InsufficientOutput`.)
2. Flash amount above the lender's DAI balance → button disabled with "Flash liquidity is limited on this network". (Task 4 test.)
3. Safe whose wallet can't batch → two proposals in order, no gas estimation, no receipt waits. (Task 5 test.)
4. Existing loan + leverage → grant caps use existing collateral and debt plus the new amounts. (Task 4 test.)
5. Vault rounding on withdraw → close-with-collateral withdraws the on-chain credit (`position.collateral`), never the nominal deposit. (Task 4 test.)

---

### Task 1: Addresses, ABIs and chain config

**Files:**
- Create: `src/abis/BurnerLoansComposites.ts`, `src/abis/BurnerLoansAuth.ts`, `src/abis/UniswapV3QuoterV2.ts` (from the compiled/verified ABIs; Quoter: `quoteExactInput(bytes,uint256)`, `quoteExactOutput(bytes,uint256)`)
- Modify: `src/lib/contracts.ts` (add `BURNER_LOANS_COMPOSITES`, `BURNER_LOANS_AUTH`, Sepolia only)
- Create: `src/lib/hooks/burner-loans/composites-config.ts`
- Modify: `src/lib/hooks/burner-loans/useBurnerLoansContracts.ts`

**Interfaces:**
- Produces: `getCompositesConfig(chainId): CompositesConfig | undefined` with `{ composites, auth, quoter, flashLender, dai: Address; poolFee: number; usde: Address; ohm: Address }`; `useBurnerLoansContracts()` adds `composites?`, `auth?`, `hasComposites: boolean`.

- [ ] Add the ABIs and addresses; `getCompositesConfig(1)` returns undefined, `getCompositesConfig(11155111)` returns the Sepolia values.
- [ ] `pnpm tsc -b --noEmit` passes. Commit.

### Task 2: Encoders

**Files:**
- Create: `src/lib/hooks/burner-loans/composites-encode.ts`
- Test: `src/lib/hooks/burner-loans/composites-encode.test.ts`

**Interfaces:**
- Produces:
  - `ACTION = { deposit: 1, borrow: 2, withdraw: 4, extend: 8 }`
  - `type Permissions = { depositAsset; maxCollateral; borrowAsset; borrowRecipient; maxDebt; withdrawAsset; withdrawRecipient; minCollateral; extendAsset; maxMaturity }` and `encodePermissions(p): Hex`
  - `type Grant = { account; operator; accountEpoch; pairEpoch; deadline; multiple; actions; context; permissions: Hex }`
  - `grantTypedData(grant, chainId, auth)` → viem `signTypedData` args
  - `op.deposit/borrow/repay/withdraw/swapExactInput/swapExactOutput(...) → { kind: number; data: Hex }`
  - `encodePath(tokens: Address[], fee: number): Hex`, `OUTPUT_TARGET = { amount: 0, balance: 1, flashRepayment: 2 }`

- [ ] Tests: `encodePermissions` output is 320 bytes; `hashDomain({chainId: 11155111, verifyingContract: Auth})` equals `0xbb6f7c4377c136bcb40aa58c916fcd9280e5c154d8db964b56d367b28d38bc30`; `encodePath([DAI, USDe, OHM], 3000)` equals `0x0bfe78f082d6f54fb6e5c8d3797ed9b6313395ac000bb8843b30af18d2589f9fedc5f204823eb25a58a9f1000bb8784ca0c006b8651bab183829a99fa46bece50dbc`; `op.repay` decodes back to `(asset, amount)`.
- [ ] Run `pnpm vitest run src/lib/hooks/burner-loans/composites-encode.test.ts`, see them fail, implement, see them pass. Commit.

### Task 3: Quotes, slippage and leverage maths

**Files:**
- Create: `src/lib/hooks/burner-loans/useSwapQuote.ts`
- Modify: `src/lib/hooks/burner-loans/burner-math.ts`
- Test: `src/lib/hooks/burner-loans/burner-math.test.ts`

**Interfaces:**
- Produces:
  - `minOut(amount, bps)`, `maxIn(amount, bps)` (floor/ceil)
  - `borrowForExposure(equity, exposure, ohmPriceInCollateral): bigint` (OHM, 9 dp) = `(exposure − 1) × equity / price`
  - `useSwapQuote({ path, amount, exact: "in" | "out", enabled })` → `{ quote?: bigint; isLoading; refetch }` via `simulateContract` on QuoterV2, 15s refetch
- [ ] Tests: `minOut(10_000n, 50)` = `9_950n`; `maxIn(10_000n, 50)` = `10_050n`; `borrowForExposure(10_000e18, 2, 22.4e18)` ≈ 446.4 OHM; health of 20,000 USDe vs 449 OHM at the sample prices ≈ 1.69.
- [ ] Fail → implement → pass. Commit.

### Task 4: Flow builders

**Files:**
- Create: `src/lib/hooks/burner-loans/composites-flows.ts`
- Test: `src/lib/hooks/burner-loans/composites-flows.test.ts`

**Interfaces:**
- Consumes: Task 2 encoders.
- Produces: `type CompositeAction = { funding: {token; amount}[]; operations: {kind; data}[]; outputs: {token; minReturned}[]; flash: {amount; maxFee}; actions: number; permissions?: Permissions; approvals: {token; amount}[] }` and builders:
  - `depositBorrow({ asset, deposit, borrow, account, feeBudget, existing })`
  - `borrowSwap({ ..., ohmToUsdeMinOut })`: borrow recipient = Composites, output USDe ≥ min
  - `leverage({ asset, deposit, borrow, flashDai, daiToUsdeMinOut, existing })`: flash → SwapExactInput DAI→USDe → Deposit(deposit + daiToUsdeMinOut) → Borrow(recipient Composites) → SwapExactOutput OHM→DAI target FlashRepayment (route DAI, USDe, OHM; maxIn = borrow)
  - `repayWithUsde({ asset, debtOhm, usdeMaxIn, withdrawAll?, collateralCredit? })`
  - `closeWithCollateral({ asset, debtOhm, collateralCredit, flashDai, usdeMinBack })`: SwapExactOutput DAI→OHM (amount) → Repay → Withdraw(credit, recipient Composites, tokenOut USDe) → SwapExactOutput USDe→DAI FlashRepayment; output USDe ≥ min
  - `flashCapacityExceeded(flashDai, lenderBalance): boolean`
- Grant caps: `maxCollateral = existing + deposit (+ swapped min)`, `maxDebt = existing + borrow`, `maxMaturity = existing maturity or now + termLength + 3600`, recipients exact. Repay-only actions: `actions = 0`, no permissions.
- [ ] Tests: each builder's operation kinds in order; leverage on an existing loan sets `maxCollateral`/`maxDebt` including existing; close withdraws `collateralCredit` (not a rounded deposit); `repayWithUsde` without withdraw has `actions = 0`; `flashCapacityExceeded(101e18, 100e18)` true.
- [ ] Fail → implement → pass. Commit.

### Task 5: Wallet steps and Safe-aware sequence

**Files:**
- Create: `src/lib/hooks/burner-loans/wallet-steps.ts`
- Modify: `src/lib/hooks/burner-loans/useTxSequence.ts`
- Test: `src/lib/hooks/burner-loans/wallet-steps.test.ts`

**Interfaces:**
- Consumes: `CompositeAction`, grant builders.
- Produces:
  - `toWalletSteps(action, { kind: "eoa" | "safe"; canBatch: boolean; allowances; buildGrant; composites; auth })` → `SequenceStep[]`
    - EOA: approvals (skip when covered) → `sign` step (when `actions ≠ 0`) → `executeWithGrant` (or `execute` when no grant)
    - Safe + batch: one `batch` step with calls `[approvals…, approveGrant(multiple=false), execute]`
    - Safe, no batch: approvals → `approveGrant(multiple=true, deadline now+72h)` → `execute`, each its own proposal
  - `SequenceStep` gains `kind?: "tx" | "sign" | "batch"`; `useTxSequence(steps, { safe: boolean })` — in Safe mode sends without gas estimation or receipt waits, marks steps `proposed`, returns `safeTxHash` per step, and `isProposed` when all are proposed.
- [ ] Tests: EOA with allowance covered → `["sign", "execute"]`; Safe + batch → one step whose calls are `approve, approveGrant, execute`; Safe no batch → three steps, grant has `multiple: true` and deadline = now + 259200.
- [ ] Fail → implement → pass. Commit.

### Task 6: Borrow form

**Files:**
- Modify: `src/modules/burner-loans/components/borrow-form.tsx`
- Create: `src/modules/burner-loans/components/use-borrowed-ohm.tsx` (the three-option radio group)

- [ ] "Use the borrowed OHM" radio group under the inputs (hidden without Composites). Swap mode shows "You receive ≈ X USDe", "At least (0.5% slippage)", route, debt warning. Leverage mode shows added collateral, exposure, flash note, and the exposure presets with health; limit label "Up to N× · health 1.00 at the max".
- [ ] Projected Position and `PriceRiskChart` use the levered collateral in leverage mode.
- [ ] Combined deposit + borrow uses Composites; deposit-only or borrow-only keep the direct calls.
- [ ] Type check, lint, tests pass. Commit.

### Task 7: Repay form, dialog and errors

**Files:**
- Modify: `src/modules/burner-loans/components/repay-form.tsx`, `burner-tx-dialog.tsx`, `src/lib/hooks/burner-loans/burner-errors.ts`
- Modify: `collateral-form.tsx`, `extend-form.tsx` (Safe mode only)

- [ ] "Pay with" segmented control; USDe shows max USDe in; Collateral shows what comes back and forces a full repay.
- [ ] Dialog: slippage control (bps, default 50) when the action swaps; Safe "Proposed, waiting for signers" state with a link to `https://app.safe.global/transactions/queue?safe=sep:<address>`.
- [ ] `describeTxError` maps Composites/Adapter/Auth errors to plain titles; test it.
- [ ] Type check, lint, tests pass. Commit.

### Task 8: Fork verification and docs

- [ ] Fresh Sepolia fork; refresh the OHM feed and fund the flash lender with DAI on the fork; fund the EOA with testUSDe.
- [ ] Playwright flows (EOA): deposit+borrow in one tx, borrow → USDe, leverage 2×, repay with USDe, close with collateral. Assert on-chain position and balances.
- [ ] Playwright flows (Safe, a fresh 1-of-1 Safe on the fork, batches executed through MultiSendCallOnly): leverage, and close with collateral. Non-batching Safe: deposit+borrow.
- [ ] `pnpm tsc -b --noEmit`, `pnpm test`, `pnpm check`, `pnpm build`. Update `scripts/fork-testing.md`. Commit.
