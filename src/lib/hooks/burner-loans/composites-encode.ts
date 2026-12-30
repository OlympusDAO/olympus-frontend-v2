import { concat, encodeAbiParameters, keccak256, numberToHex, type Address, type Hex } from "viem";

/**
 * Encoders for BurnerLoansComposites batches and BurnerLoansAuth grants (olympus-v3 PR #380,
 * IBurnerLoansComposites / IOperatorAuth / IBurnerLoansAuth).
 */

/** Grant action bits. Repay needs no grant. */
export const ACTION = { deposit: 1, borrow: 2, withdraw: 4, extend: 8 } as const;

export const OP_KIND = {
  deposit: 0,
  borrow: 1,
  repay: 2,
  withdraw: 3,
  extend: 4,
  convertDaiUsds: 5,
  swapExactInput: 6,
  swapExactOutput: 7,
} as const;

/** Where an exact-output swap's amount comes from. */
export const OUTPUT_TARGET = { amount: 0, balance: 1, flashRepayment: 2 } as const;

export type Operation = { kind: number; data: Hex };

/** Bounds on the resulting position, not on cumulative use. Zero recipient means any. */
export type Permissions = {
  depositAsset: Address;
  maxCollateral: bigint;
  borrowAsset: Address;
  borrowRecipient: Address;
  maxDebt: bigint;
  withdrawAsset: Address;
  withdrawRecipient: Address;
  minCollateral: bigint;
  extendAsset: Address;
  maxMaturity: number;
};

const PERMISSIONS_TUPLE = {
  type: "tuple",
  components: [
    { name: "depositAsset", type: "address" },
    { name: "maxCollateral", type: "uint128" },
    { name: "borrowAsset", type: "address" },
    { name: "borrowRecipient", type: "address" },
    { name: "maxDebt", type: "uint128" },
    { name: "withdrawAsset", type: "address" },
    { name: "withdrawRecipient", type: "address" },
    { name: "minCollateral", type: "uint128" },
    { name: "extendAsset", type: "address" },
    { name: "maxMaturity", type: "uint48" },
  ],
} as const;

/** abi.encode(Permissions): every field is static, so exactly 320 bytes. */
export function encodePermissions(p: Permissions): Hex {
  return encodeAbiParameters([PERMISSIONS_TUPLE], [p]);
}

export type Grant = {
  account: Address;
  operator: Address;
  accountEpoch: bigint;
  pairEpoch: bigint;
  deadline: number;
  /** false: lives for one transaction. true: reusable until the deadline or a cancel. */
  multiple: boolean;
  actions: number;
  context: Hex;
  permissions: Hex;
};

/** BurnerLoansAuth only accepts empty signature data. */
export const SIGNATURE_DATA: Hex = "0x";

const GRANT_TYPES = {
  Grant: [
    { name: "account", type: "address" },
    { name: "operator", type: "address" },
    { name: "accountEpoch", type: "uint256" },
    { name: "pairEpoch", type: "uint256" },
    { name: "deadline", type: "uint48" },
    { name: "multiple", type: "bool" },
    { name: "actions", type: "uint8" },
    { name: "context", type: "bytes32" },
    { name: "permissionsHash", type: "bytes32" },
    { name: "signatureDataHash", type: "bytes32" },
  ],
} as const;

/** EIP-712 payload for signing a grant. Auth's domain has no name or version. */
export function grantTypedData(grant: Grant, chainId: number, auth: Address) {
  const { permissions, ...fields } = grant;
  return {
    domain: { chainId, verifyingContract: auth },
    domainTypes: [
      { name: "chainId", type: "uint256" },
      { name: "verifyingContract", type: "address" },
    ],
    types: GRANT_TYPES,
    primaryType: "Grant" as const,
    message: {
      ...fields,
      permissionsHash: keccak256(permissions),
      signatureDataHash: keccak256(SIGNATURE_DATA),
    },
  };
}

function tuple<const C extends readonly { name: string; type: string }[]>(components: C) {
  return [{ type: "tuple", components }] as const;
}

export const op = {
  deposit: (asset: Address, amount: bigint): Operation => ({
    kind: OP_KIND.deposit,
    data: encodeAbiParameters(
      tuple([
        { name: "asset", type: "address" },
        { name: "amount", type: "uint128" },
      ]),
      [{ asset, amount }],
    ),
  }),
  borrow: (asset: Address, amount: bigint, recipient: Address, maxFee: bigint): Operation => ({
    kind: OP_KIND.borrow,
    data: encodeAbiParameters(
      tuple([
        { name: "asset", type: "address" },
        { name: "amount", type: "uint128" },
        { name: "recipient", type: "address" },
        { name: "maxFee", type: "uint256" },
        { name: "referrer", type: "address" },
      ]),
      [
        {
          asset,
          amount,
          recipient,
          maxFee,
          referrer: "0x0000000000000000000000000000000000000000",
        },
      ],
    ),
  }),
  repay: (asset: Address, amount: bigint): Operation => ({
    kind: OP_KIND.repay,
    data: encodeAbiParameters(
      tuple([
        { name: "asset", type: "address" },
        { name: "amount", type: "uint128" },
      ]),
      [{ asset, amount }],
    ),
  }),
  withdraw: (
    asset: Address,
    amount: bigint,
    recipient: Address,
    tokenOut: Address,
    minAmountOut: bigint,
  ): Operation => ({
    kind: OP_KIND.withdraw,
    data: encodeAbiParameters(
      tuple([
        { name: "asset", type: "address" },
        { name: "amount", type: "uint128" },
        { name: "recipient", type: "address" },
        { name: "tokenOut", type: "address" },
        { name: "minAmountOut", type: "uint256" },
      ]),
      [{ asset, amount, recipient, tokenOut, minAmountOut }],
    ),
  }),
  swapExactInput: (
    tokenIn: Address,
    tokenOut: Address,
    amountIn: bigint,
    minAmountOut: bigint,
    route: Hex,
  ): Operation => ({
    kind: OP_KIND.swapExactInput,
    data: encodeAbiParameters(
      tuple([
        { name: "tokenIn", type: "address" },
        { name: "tokenOut", type: "address" },
        { name: "amountIn", type: "uint256" },
        { name: "minAmountOut", type: "uint256" },
        { name: "route", type: "bytes" },
      ]),
      [{ tokenIn, tokenOut, amountIn, minAmountOut, route }],
    ),
  }),
  /** `route` is reversed: tokenOut first. */
  swapExactOutput: (
    tokenIn: Address,
    tokenOut: Address,
    outputTarget: number,
    amountOut: bigint,
    maxAmountIn: bigint,
    route: Hex,
  ): Operation => ({
    kind: OP_KIND.swapExactOutput,
    data: encodeAbiParameters(
      tuple([
        { name: "tokenIn", type: "address" },
        { name: "tokenOut", type: "address" },
        { name: "outputTarget", type: "uint8" },
        { name: "amountOut", type: "uint256" },
        { name: "maxAmountIn", type: "uint256" },
        { name: "route", type: "bytes" },
      ]),
      [{ tokenIn, tokenOut, outputTarget, amountOut, maxAmountIn, route }],
    ),
  }),
};

/** Uniswap V3 packed path: token(20) | fee(3) | token(20) … */
export function encodePath(tokens: readonly Address[], fee: number): Hex {
  const parts: Hex[] = [];
  tokens.forEach((token, i) => {
    if (i > 0) parts.push(numberToHex(fee, { size: 3 }));
    parts.push(token);
  });
  return concat(parts).toLowerCase() as Hex;
}
