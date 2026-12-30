// Generated from olympus-v3 feat/burner-loans interfaces (src/policies/interfaces/burnerloans).
// Only the members the frontend reads or writes, plus custom errors for revert decoding.
export default [
  {
    name: "availableCapacity",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [
      {
        type: "uint256",
      },
    ],
  },
  {
    name: "globalDebtCapOhm",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [
      {
        type: "uint128",
      },
    ],
  },
] as const;
