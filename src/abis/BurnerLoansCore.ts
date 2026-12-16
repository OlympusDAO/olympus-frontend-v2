// Generated from olympus-v3 feat/burner-loans interfaces (src/policies/interfaces/burnerloans).
// Only the members the frontend reads or writes, plus custom errors for revert decoding.
export default [
  {
    name: "getAssetCount",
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
    name: "getAssetAt",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "uint256",
        name: "index",
      },
    ],
    outputs: [
      {
        type: "address",
      },
    ],
  },
  {
    name: "isAssetRegistered",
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
        type: "bool",
      },
    ],
  },
  {
    name: "marketId",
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
        type: "uint32",
      },
    ],
  },
  {
    name: "totalActiveDebtOhm",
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
    name: "isOperatorWhitelistEnabled",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [
      {
        type: "bool",
      },
    ],
  },
  {
    name: "isEnabled",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [
      {
        type: "bool",
      },
    ],
  },
  {
    name: "ohm",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [
      {
        type: "address",
      },
    ],
  },
  {
    name: "inventory",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [
      {
        type: "address",
      },
    ],
  },
  {
    name: "risk",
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
