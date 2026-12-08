export default [
  {
    name: "markets",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "uint256",
      },
    ],
    outputs: [
      {
        type: "address",
        name: "owner",
      },
      {
        type: "address",
        name: "payoutToken",
      },
      {
        type: "address",
        name: "quoteToken",
      },
      {
        type: "address",
        name: "callbackAddr",
      },
      {
        type: "bool",
        name: "capacityInQuote",
      },
      {
        type: "uint256",
        name: "capacity",
      },
      {
        type: "uint256",
        name: "totalDebt",
      },
      {
        type: "uint256",
        name: "minPrice",
      },
      {
        type: "uint256",
        name: "maxPayout",
      },
      {
        type: "uint256",
        name: "sold",
      },
      {
        type: "uint256",
        name: "purchased",
      },
      {
        type: "uint256",
        name: "scale",
      },
    ],
  },
  {
    name: "terms",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "uint256",
      },
    ],
    outputs: [
      {
        type: "uint256",
        name: "controlVariable",
      },
      {
        type: "uint256",
        name: "maxDebt",
      },
      {
        type: "uint48",
        name: "vesting",
      },
      {
        type: "uint48",
        name: "conclusion",
      },
    ],
  },
  {
    name: "metadata",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "uint256",
      },
    ],
    outputs: [
      {
        type: "uint48",
        name: "lastTune",
      },
      {
        type: "uint48",
        name: "lastDecay",
      },
      {
        type: "uint32",
        name: "length",
      },
      {
        type: "uint32",
        name: "depositInterval",
      },
      {
        type: "uint32",
        name: "tuneInterval",
      },
      {
        type: "uint32",
        name: "tuneAdjustmentDelay",
      },
      {
        type: "uint32",
        name: "debtDecayInterval",
      },
      {
        type: "uint256",
        name: "tuneIntervalCapacity",
      },
      {
        type: "uint256",
        name: "tuneBelowCapacity",
      },
      {
        type: "uint256",
        name: "lastTuneDebt",
      },
    ],
  },
  {
    name: "getMarketInfoForPurchase",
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
        name: "owner",
      },
      {
        type: "address",
        name: "callbackAddr",
      },
      {
        type: "address",
        name: "payoutToken",
      },
      {
        type: "address",
        name: "quoteToken",
      },
      {
        type: "uint48",
        name: "vesting",
      },
      {
        type: "uint256",
        name: "maxPayout",
      },
    ],
  },
  {
    name: "currentDebt",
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
    name: "currentControlVariable",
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
