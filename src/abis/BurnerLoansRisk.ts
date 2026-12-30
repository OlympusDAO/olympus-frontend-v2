// Generated from olympus-v3 feat/burner-loans interfaces (src/policies/interfaces/burnerloans).
// Only the members the frontend reads or writes, plus custom errors for revert decoding.
export default [
  {
    name: "snapshot",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
    ],
    outputs: [
      {
        type: "tuple",
        name: "prices",
        components: [
          {
            type: "uint256",
            name: "ohmUsdPrice",
          },
          {
            type: "uint256",
            name: "collateralUsdPrice",
          },
          {
            type: "uint256",
            name: "backingPerOhmUsd",
          },
        ],
      },
    ],
  },
  {
    name: "backingOracle",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [
      {
        type: "address",
      },
    ],
  },
] as const;
