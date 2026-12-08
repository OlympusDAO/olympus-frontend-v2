export default [
  {
    name: "purchase",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      {
        type: "address",
        name: "recipient_",
      },
      {
        type: "address",
        name: "referrer_",
      },
      {
        type: "uint256",
        name: "id_",
      },
      {
        type: "uint256",
        name: "amount_",
      },
      {
        type: "uint256",
        name: "minAmountOut_",
      },
    ],
    outputs: [
      {
        type: "uint256",
      },
      {
        type: "uint48",
      },
    ],
  },
  {
    name: "redeem",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      {
        type: "uint256",
        name: "tokenId_",
      },
      {
        type: "uint256",
        name: "amount_",
      },
    ],
    outputs: [],
  },
  {
    name: "batchRedeem",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      {
        type: "uint256[]",
        name: "tokenIds_",
      },
      {
        type: "uint256[]",
        name: "amounts_",
      },
    ],
    outputs: [],
  },
  {
    name: "getTokenId",
    type: "function",
    stateMutability: "pure",
    inputs: [
      {
        type: "address",
        name: "underlying_",
      },
      {
        type: "uint48",
        name: "expiry_",
      },
    ],
    outputs: [
      {
        type: "uint256",
      },
    ],
  },
  {
    name: "balanceOfBatch",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "address[]",
        name: "owners",
      },
      {
        type: "uint256[]",
        name: "ids",
      },
    ],
    outputs: [
      {
        type: "uint256[]",
      },
    ],
  },
  {
    name: "getFee",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "address",
        name: "referrer_",
      },
    ],
    outputs: [
      {
        type: "uint48",
      },
    ],
  },
  {
    name: "Teller_TokenNotMatured",
    type: "error",
    inputs: [
      {
        type: "uint48",
        name: "maturesOn",
      },
    ],
  },
  {
    name: "Auctioneer_MarketNotActive",
    type: "error",
    inputs: [],
  },
  {
    name: "Auctioneer_MaxPayoutExceeded",
    type: "error",
    inputs: [],
  },
  {
    name: "Auctioneer_AmountLessThanMinimum",
    type: "error",
    inputs: [],
  },
  {
    name: "Auctioneer_NotEnoughCapacity",
    type: "error",
    inputs: [],
  },
] as const;
