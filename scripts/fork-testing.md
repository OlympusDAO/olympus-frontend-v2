# OHM v1 → v2 Migration — Local Fork Testing

Test the full migrate flow (Approve → Migrate) through the real frontend against a local
anvil mainnet fork. The migrator (`0x5131…B8B0`) is already deployed, active, enabled, and
funded with mint approval on mainnet — only its `merkleRoot` is unset, so all we do on the
fork is set a **test** root and fund a dev account we control.

Requires: Foundry (`anvil`, `cast`), Node ≥ 24, pnpm.

## 1. Start an anvil mainnet fork

```bash
anvil --fork-url $MAINNET_RPC_URL    # e.g. https://ethereum-rpc.publicnode.com
```

Leave it running. It serves chainId 1 at `http://localhost:8545` with 10 pre-funded dev
accounts (account #0 = `0xf39Fd6…92266`, pk `0xac09…ff80`).

> **Archive RPC note:** to test the **sOHM v1 unstake** or **wsOHM unwrap** flows, fork from
> an **archive-capable** RPC (e.g. `https://eth.drpc.org` or `https://1rpc.io/eth`). Those
> legacy tokens use gons-based storage that needs archive state; non-archive nodes (publicnode)
> return 403 on it. The plain OHM v1 → v2 migrate flow works on any fork.

## 2. Generate a test tree (includes the dev account)

```bash
node scripts/make-test-tree.ts --amount 5000
```

Builds a merkle tree giving anvil account #0 a 5000 OHM v1 allocation, writes it to
`.migration-out/test-tree.json`, and shards it into `public/migration/` (the frontend's
dev fallback serves these directly). Prints the root.

## 3. Configure the fork (set root + fund dev OHM v1)

```bash
node scripts/fork-setup.ts
```

Sets the migrator's `merkleRoot` to the test root and gives the dev account 5000 OHM v1
(both via `anvil_setStorageAt`, auto-discovering the slots — no admin role needed), then
asserts `verifyClaim(dev)` is true on-chain. It also gives the dev **50 sOHM v1** (by impersonating a current holder; needs an archive
fork) and **5 wsOHM** (via `setStorageAt`) so the unstake and unwrap flows are testable.
Flags: `--dev <addr>`, `--balance <ohm>`, `--sohm <amt>` (0 to skip), `--wsohm <amt>` (0 to skip).

### Conversion chain (legacy tokens → OHM v1 → migrate)

The migrator only accepts **OHM v1**, so legacy holders convert first. Each Balances-page row
has its own action:

- **wsOHM** → **Unwrap** → sOHM v1 (single tx, no approval; not 1:1 — scaled by the gOHM index)
- **sOHM v1** → **Unstake** → OHM v1 (approve + unstake, 1:1)
- **OHM v1** → **Migrate** → OHM v2

> wsOHM only yields a migratable claim once the snapshot/`tree.json` credits the **underlying
> holder** (not the wsOHM contract). Regenerate the tree in `ohm-v1-balances` accordingly.

## 4. Run the frontend against the fork

```bash
VITE_MAINNET_RPC_URL=http://localhost:8545 pnpm dev
```

(Or add `VITE_MAINNET_RPC_URL=http://localhost:8545` to `.env`.)

## 5. Connect a wallet and migrate

- Import anvil account #0 into MetaMask/Rainbow (pk `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80`).
- Add/select a network: RPC `http://localhost:8545`, **chainId 1**, symbol ETH.
- Open the app → **My Balances**. The OHM v1 row shows a **Migrate** button.
- Migrate a partial amount, confirm OHM v1 drops and OHM v2 rises, then migrate the rest;
  the button flips to **Migrated** once the allocation is exhausted.

## Notes

- `previewMigrate` returns ~1:1 but can round down 1 wei (OHM v1 → gOHM → OHM v2); the UI
  shows the previewed amount, not the input.
- Each fork run is a clean slate. Re-run steps 1–3 to reset migrated amounts.
- Production shards are produced and uploaded from the **ohm-v1-balances** repo
  (`pnpm merkle shard --upload`), which prints the `VITE_MIGRATION_CLAIMS_BASE_URL` to set.
  This `make-test-tree` script is local/UI testing only.
- The migrator's real mainnet `merkleRoot` is still `0x0`; it must be set on mainnet (by an
  address with the `legacy_migration_admin`/admin role) before production migration works.

---

# CCIP Bridge — Local Fork Testing

Test the bridge against forks in the state they'll be in after OCG proposal 19 and the L2 rollout.
Forks need state from a recent block for the whole run, so use an RPC that keeps it. The publicnode
endpoints reject older state on L2s; `https://gateway.tenderly.co/public/{mainnet,arbitrum,base}`
works without a key.

```bash
anvil --fork-url $MAINNET_RPC_URL --port 8545 --chain-id 1
anvil --fork-url $ARBITRUM_RPC_URL --port 8546 --chain-id 42161
anvil --fork-url $BASE_RPC_URL --port 8547 --chain-id 8453

node scripts/ccip-fork-setup.ts --chains mainnet,arbitrum,base
```

The script replays proposal 19's real calldata from the OCG timelock, runs the runbook's finalize
and periphery steps by impersonating the local admins, gives anvil account #0 5000 OHM on each fork,
and checks every route with the same reads as the frontend. Start the app with the `VITE_*_RPC_URL`
lines it prints. Chains without a fork keep their real state, so their routes show as unavailable.

Forks can't talk to each other, and the Chainlink API doesn't know about fork messages, so a send
stays In Flight. To finish one, call `ccipReceive` on the destination bridge as its router, after
giving the bridge the OHM the pool would have minted or released.

To test the Safe flow, connect as a Safe that exists on the fork, such as the DAO MS. Its code and
`getThreshold` are what mark it as a Safe. Have its owners call `approveHash` and `execTransaction`,
impersonated, to execute a proposal.

# Burner Loans — Local Fork Testing

Burner Loans isn't on mainnet yet, so its mainnet addresses in `src/lib/contracts.ts` are empty and
the pages show "isn't live on this network". It is deployed on Sepolia (olympus-v3 PR #380): run with
`VITE_TESTNET_MODE=true` to use it. To test writes on a Sepolia fork, point the app at it with
`VITE_SEPOLIA_RPC_URL=http://localhost:8546` (dev builds only). Sepolia's OHM/USD feed is a mock the
DAO Safe refreshes by hand; when it's older than PRICE allows, prices read as unavailable and
borrowing is blocked. On a fork, call `setTimestamp(uint256)` with the block timestamp on the feed
(`0x999c2635Ea6Cd0cA5aBF893602C0290761d6ea27`) as the Safe. The Safe can also mint testUSDe with
`mint(address,uint256)`.

For mainnet, to test against a fork with the contracts deployed and launched,
pass their addresses through `VITE_CONTRACT_OVERRIDES` (dev builds only):

```bash
VITE_MAINNET_RPC_URL=http://localhost:8545 \
VITE_CONTRACT_OVERRIDES='{"BURNER_LOANS_CORE":"0x…","BURNER_LOANS_COLLATERAL":"0x…","BURNER_LOANS_DEBT":"0x…","BURNER_LOANS_LENS":"0x…","BURNER_LOANS_CONFIG":"0x…","BURNER_LOANS_INVENTORY":"0x…","BURNER_LOANS_RISK":"0x…"}' \
pnpm dev
```

Notes:

- Every approval goes to Core (USDe for deposits, OHM for repay), not to the contract being called.
- Due dates are judged against block time, so `evm_increaseTime` + `evm_mine` moves a loan to due
  soon or past due. The page re-reads the block every 30 seconds, or on reload.
- Chainlink feeds go stale after a time warp (ETH/USD allows 1 hour), which breaks PRICE. Replace
  the feeds PRICE reads with ones that report `block.timestamp` as `updatedAt` before warping.
- Lens reads a cached OHM/USDe price for up to 300 seconds. Call `PriceCache.cachePrice(OHM, USDe)`
  after moving a price feed to see the change right away.

## Composites (Sepolia)

Composites runs several Burner Loans steps in one transaction, with optional Uniswap swaps and a DAI
flash loan. The app uses it for deposit + borrow, borrow → USDe, leverage, repay with USDe and
close with collateral.

- How a wallet runs it depends on the wallet:
  - A plain wallet approves the token, signs a one-time permission (EIP-712, free), then sends
    `executeWithGrant`.
  - A Safe, or any account with code that supports `wallet_sendCalls`, sends one batch:
    approvals, `Auth.approveGrant` (one-time) and `Composites.execute`.
  - A Safe that can't batch approves, then grants a 72-hour permission, then executes, as three
    Safe transactions.
- Accounts with an EIP-7702 delegation have code, so Auth checks their signature through ERC-1271
  and a plain signed permission fails with `OperatorAuth_InvalidSignature`. They take the batch
  path when the wallet batches. Test the plain-wallet path with a fresh key that has no code.
- Sepolia's flash lender reports an unlimited `maxFlashLoan` but holds only about 100 DAI. Leverage
  and close with collateral need more than that for most sizes, and the app blocks them past the
  lender's balance. On a fork, send it DAI (for example from the DAI/USDe pool, impersonated) to
  test larger amounts.
- Swap routes are fixed per chain in `composites-config.ts`: OHM/USDe and DAI/USDe 0.3% pools on
  Uniswap V3, with OHM ↔ DAI routed through USDe. Quotes come from QuoterV2.
