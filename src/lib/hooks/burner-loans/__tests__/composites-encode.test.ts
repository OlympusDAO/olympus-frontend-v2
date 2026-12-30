import { describe, expect, it } from "vitest";
import { decodeAbiParameters, hashDomain, hashTypedData, size, zeroAddress } from "viem";
import {
  ACTION,
  OP_KIND,
  encodePath,
  encodePermissions,
  grantTypedData,
  op,
  type Grant,
} from "../composites-encode";

const AUTH = "0xb41D0a236A8653AB1Ba2aF4ea58e857dAC6AF991";
const DAI = "0x0bfE78f082d6f54fb6e5c8d3797ED9b6313395Ac";
const USDE = "0x843B30AF18D2589f9FEDC5F204823Eb25a58a9F1";
const OHM = "0x784cA0C006b8651BAB183829A99fA46BeCe50dBc";
const ACCOUNT = "0x7099700000000000000000000000000000000b0b";
const COMPOSITES = "0x38d8fc4f435c31bEFAa432A24D4FF7FED635ce9E";

describe("encodePermissions", () => {
  it("is the 320-byte static struct", () => {
    const encoded = encodePermissions({
      depositAsset: USDE,
      maxCollateral: 10n ** 22n,
      borrowAsset: USDE,
      borrowRecipient: zeroAddress,
      maxDebt: 300n * 10n ** 9n,
      withdrawAsset: zeroAddress,
      withdrawRecipient: zeroAddress,
      minCollateral: 0n,
      extendAsset: zeroAddress,
      maxMaturity: 1_800_000_000,
    });
    expect(size(encoded)).toBe(320);
  });
});

describe("grantTypedData", () => {
  const grant: Grant = {
    account: ACCOUNT,
    operator: COMPOSITES,
    accountEpoch: 0n,
    pairEpoch: 0n,
    deadline: 1_800_000_000,
    multiple: false,
    actions: ACTION.deposit | ACTION.borrow,
    context: "0x71e1e824b0adde59dae9c24b5177d0e0fe90fd8174a49e44e00f31e7396fb291",
    permissions: "0x",
  };

  it("uses Auth's domain (chainId and verifying contract only)", () => {
    const typed = grantTypedData(grant, 11155111, AUTH);
    expect(hashDomain({ domain: typed.domain, types: { EIP712Domain: typed.domainTypes } })).toBe(
      "0xbb6f7c4377c136bcb40aa58c916fcd9280e5c154d8db964b56d367b28d38bc30",
    );
  });

  it("hashes permissions and empty signature data", () => {
    const typed = grantTypedData(grant, 11155111, AUTH);
    expect(typed.primaryType).toBe("Grant");
    expect(typed.message.permissionsHash).toBe(
      "0xc5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470",
    );
    expect(typed.message.signatureDataHash).toBe(typed.message.permissionsHash);
    expect(() => hashTypedData(typed)).not.toThrow();
  });
});

describe("encodePath", () => {
  it("packs token|fee|token", () => {
    expect(encodePath([DAI, USDE, OHM], 3000)).toBe(
      "0x0bfe78f082d6f54fb6e5c8d3797ed9b6313395ac000bb8843b30af18d2589f9fedc5f204823eb25a58a9f1000bb8784ca0c006b8651bab183829a99fa46bece50dbc",
    );
  });
});

describe("op", () => {
  it("encodes repay as (asset, uint128 amount)", () => {
    const encoded = op.repay(USDE, 123n);
    expect(encoded.kind).toBe(OP_KIND.repay);
    const [decoded] = decodeAbiParameters(
      [
        {
          type: "tuple",
          components: [
            { name: "asset", type: "address" },
            { name: "amount", type: "uint128" },
          ],
        },
      ],
      encoded.data,
    );
    expect(decoded).toEqual({ asset: USDE, amount: 123n });
  });

  it("numbers kinds like the contract", () => {
    expect(OP_KIND).toEqual({
      deposit: 0,
      borrow: 1,
      repay: 2,
      withdraw: 3,
      extend: 4,
      convertDaiUsds: 5,
      swapExactInput: 6,
      swapExactOutput: 7,
    });
  });
});
