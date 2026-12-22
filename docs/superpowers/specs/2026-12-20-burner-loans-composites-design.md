# Burner Loans Composites

Design boards: Burner Loans UX canvas, "Composites" page.

## Why

Burner Loans actions take several wallet transactions today (approve, deposit, borrow), and a
Safe stalls after the first one because `useTxSequence` waits for a receipt that a Safe never
returns. The BurnerLoansComposites contract (olympus-v3 PR #380, live on Sepolia) runs a list of
Burner Loans steps, Uniswap V3 swaps and a DAI flash loan in one transaction. Using it cuts the
transaction count for existing flows and makes new ones possible: repaying with USDe, closing a
loan with its own collateral, receiving borrowed OHM as USDe, and leverage.

## Goals

- Combined actions take one state-changing transaction: deposit + borrow, repay + withdraw, and
  anything with a swap or flash loan.
- Four new flows:
  - Repay: pay with OHM, USDe, or the loan's collateral (flash close).
  - Borrow: use the borrowed OHM by keeping it, swapping it to USDe, or adding it to collateral
    (leverage).
- Safes and other multisigs work for every action, including plain ones like Extend.
- Verified end to end against the Sepolia deployment, on a Sepolia fork and with real Safe-style
  batching.

## Non-goals

- Cooler migration. Composites can't call Cooler.
- A routing API. Routes are fixed per chain.
- Mainnet routes and addresses. Composites isn't on mainnet yet; mainnet stays empty until launch.
- ERC-1271 signed grants for Safes.

## Anti-goals

- A Safe user who ends up with a half-done action, or a stuck dialog waiting for a receipt.
- Leverage as its own tab or control pattern. It's an option inside Borrow, with the same inputs,
  Projected Position and price chart.
- Swap amounts the user can't bound. Every swap has a minimum out or maximum in from a live quote
  and a slippage setting.

## Approaches

**Wallet paths.** Considered: EOA signs an EIP-712 grant; Safe approves the grant on-chain inside
one EIP-5792 batch; Safe signs grants with ERC-1271. Picked the first two. ERC-1271 needs owners
to co-sign an off-chain message, and Safe support for that through WalletConnect is patchy.

**Swap routing.** Considered: a fixed route table with on-chain QuoterV2 quotes, or Uniswap's
routing API. Picked the route table: the adapter only accepts Uniswap V3 paths through the legacy
SwapRouter, and the API adds an outside dependency and a key.

**Where the flows live.** Considered: a separate Leverage tab, one "Advanced" tab, or options
inside the existing Borrow and Repay forms. Picked options inside the forms: leverage and the
swaps are the same inputs with a different destination, so they share the form, the Projected
Position panel and the chart.

## Decided

### Wallets

- **EOA:** approve tokens to Composites (skipped when allowance covers it), sign a one-time
  (`multiple = false`) EIP-712 grant, then send `executeWithGrant`. Repay-only actions need no
  grant and use `execute`.
- **Safe with batching (EIP-5792 `atomic` or `atomicBatch`):** one `sendCalls` with the approvals,
  `Auth.approveGrant` (one-time grant) and `Composites.execute`. Owners sign once.
- **Safe without batching:** a reusable grant with a 72-hour deadline as its own Safe transaction,
  then the action as a second one. Same as Cooler.
- **Any Safe action:** nothing waits for a receipt. The dialog shows "Proposed, waiting for
  signers" with the Safe queue link, like the bridge. This also applies to plain actions that
  don't use Composites (Extend).
- Wallet type comes from `useSafeContext` (bytecode + `getThreshold`); `unknown` blocks sending.

### Borrow tab

- Deposit and Borrow inputs as today. New choice, "Use the borrowed OHM":
  - **Keep as OHM:** deposit + borrow through Composites when both are present; a plain borrow
    when only borrowing.
  - **Swap to USDe:** borrow, then swap OHM → USDe to the wallet. Shows "You receive ≈ X USDe", the
    slippage minimum, the route, and a warning that the debt is still in OHM. The chart doesn't
    change.
  - **Add to collateral (leverage):** flash-borrow DAI, swap DAI → USDe, deposit with the user's
    USDe, borrow OHM, swap OHM → DAI to repay the flash loan. Presets become exposure buttons
    (1.5×, 2×, 3×, 4×), each showing its health. Projected Position and the chart use the levered
    collateral.
- Receiving as DAI is left out of the UI for now: Sepolia has no OHM/DAI pool, so it would be
  OHM → USDe → DAI.

### Repay tab

- "Pay with: OHM / USDe / Collateral".
  - **OHM:** as today.
  - **USDe:** swap USDe → OHM (exact output) then repay, one transaction, no grant. Optional
    "Withdraw all collateral" when it's a full repay (that needs a grant).
  - **Collateral:** full close only. Flash DAI, buy OHM, repay, withdraw the collateral, buy back
    the DAI shortfall, refund the rest as USDe. Shows what comes back.

### Quotes and slippage

- QuoterV2 on the same factory as the SwapRouter, read at review time and again right before
  signing. Slippage defaults to 0.5%, editable in the review dialog.
- Composites operations bound every swap with a minimum out or maximum in derived from the quote.

## Left to the builder

- Exact grant permissions per flow (tightest caps that still fit fees and rounding).
- Code structure: a Composites call builder, a grant builder, a quote hook and a Safe-aware runner.
- How a fallback reusable grant is shown and cancelled.
- Handling the Sepolia flash lender's 100 DAI cap: block in the UI with a clear message when the
  flow needs more than the lender holds.

## Verification

- Unit tests for the encoders (grant permissions, operation data, routes) and for the leverage
  maths.
- A Sepolia fork run with the e2e harness: every new flow as an EOA, and the Safe batched path
  with a real Safe on the fork.
- Repo checks: type check, tests, lint, build.
