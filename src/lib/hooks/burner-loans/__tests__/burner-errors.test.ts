import { describe, expect, it } from "vitest";
import { ContractFunctionRevertedError, encodeErrorResult, zeroAddress } from "viem";
import BurnerLoansCompositesAbi from "@/abis/BurnerLoansComposites";
import { describeTxError } from "../burner-errors";

function revert(errorName: string, args: readonly unknown[] = []) {
  return new ContractFunctionRevertedError({
    abi: BurnerLoansCompositesAbi,
    functionName: "execute",
    // biome-ignore lint/suspicious/noExplicitAny: test helper over many error shapes
    data: encodeErrorResult({ abi: BurnerLoansCompositesAbi, errorName, args } as any),
  });
}

describe("describeTxError for Composites", () => {
  it("explains a price move", () => {
    for (const e of [
      revert("BurnerLoansComposites_InsufficientReturn", [zeroAddress, 2n, 1n]),
      revert("InsufficientOutput", [2n, 1n]),
      revert("InputLimitExceeded", [2n, 1n]),
    ]) {
      expect(describeTxError(e).description).toMatch(/price moved/i);
    }
  });

  it("explains an expired permission or batch", () => {
    expect(describeTxError(revert("OperatorAuth_ExpiredGrant", [1])).description).toMatch(
      /expired/i,
    );
    expect(describeTxError(revert("BurnerLoansComposites_BatchExpired", [1])).description).toMatch(
      /expired/i,
    );
  });

  it("explains a stale permission", () => {
    expect(describeTxError(revert("OperatorAuth_InvalidEpoch")).description).toMatch(/permission/i);
  });
});
