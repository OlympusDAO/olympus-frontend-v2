export default [
  {
    name: "liveMarketsFor",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "address",
        name: "token_",
      },
      {
        type: "bool",
        name: "isPayout_",
      },
    ],
    outputs: [
      {
        type: "uint256[]",
      },
    ],
  },
  {
    name: "marketPrice",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "uint256",
        name: "id_",
      },
    ],
    outputs: [
      {
        type: "uint256",
      },
    ],
  },
  {
    name: "marketScale",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "uint256",
        name: "id_",
      },
    ],
    outputs: [
      {
        type: "uint256",
      },
    ],
  },
  {
    name: "payoutFor",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "uint256",
        name: "amount_",
      },
      {
        type: "uint256",
        name: "id_",
      },
      {
        type: "address",
        name: "referrer_",
      },
    ],
    outputs: [
      {
        type: "uint256",
      },
    ],
  },
  {
    name: "maxAmountAccepted",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "uint256",
        name: "id_",
      },
      {
        type: "address",
        name: "referrer_",
      },
    ],
    outputs: [
      {
        type: "uint256",
      },
    ],
  },
  {
    name: "currentCapacity",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "uint256",
        name: "id_",
      },
    ],
    outputs: [
      {
        type: "uint256",
      },
    ],
  },
  {
    name: "isLive",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "uint256",
        name: "id_",
      },
    ],
    outputs: [
      {
        type: "bool",
      },
    ],
  },
  {
    name: "getAuctioneer",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "uint256",
        name: "id_",
      },
    ],
    outputs: [
      {
        type: "address",
      },
    ],
  },
] as const;
