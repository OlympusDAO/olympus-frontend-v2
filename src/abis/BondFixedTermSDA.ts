// Verified ABI of the deployed BondFixedTermSDA on mainnet:
// 0x007F7A1cb838A872515c8ebd16bE4b14Ef43a222
export default [
  {
    type: "constructor",
    inputs: [
      {
        name: "teller_",
        type: "address",
        internalType: "contract IBondTeller",
      },
      {
        name: "aggregator_",
        type: "address",
        internalType: "contract IBondAggregator",
      },
      {
        name: "guardian_",
        type: "address",
        internalType: "address",
      },
      {
        name: "authority_",
        type: "address",
        internalType: "contract Authority",
      },
    ],
    stateMutability: "nonpayable",
  },
  {
    name: "Auctioneer_AmountLessThanMinimum",
    type: "error",
    inputs: [],
  },
  {
    name: "Auctioneer_BadExpiry",
    type: "error",
    inputs: [],
  },
  {
    name: "Auctioneer_InitialPriceLessThanMin",
    type: "error",
    inputs: [],
  },
  {
    name: "Auctioneer_InvalidCallback",
    type: "error",
    inputs: [],
  },
  {
    name: "Auctioneer_InvalidParams",
    type: "error",
    inputs: [],
  },
  {
    name: "Auctioneer_MarketConcluded",
    type: "error",
    inputs: [
      {
        name: "conclusion_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
  },
  {
    name: "Auctioneer_MaxPayoutExceeded",
    type: "error",
    inputs: [],
  },
  {
    name: "Auctioneer_NewMarketsNotAllowed",
    type: "error",
    inputs: [],
  },
  {
    name: "Auctioneer_NotAuthorized",
    type: "error",
    inputs: [],
  },
  {
    name: "Auctioneer_NotEnoughCapacity",
    type: "error",
    inputs: [],
  },
  {
    name: "Auctioneer_OnlyMarketOwner",
    type: "error",
    inputs: [],
  },
  {
    name: "AuthorityUpdated",
    type: "event",
    inputs: [
      {
        name: "user",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "newAuthority",
        type: "address",
        indexed: true,
        internalType: "contract Authority",
      },
    ],
    anonymous: false,
  },
  {
    name: "DefaultsUpdated",
    type: "event",
    inputs: [
      {
        name: "defaultTuneInterval",
        type: "uint32",
        indexed: false,
        internalType: "uint32",
      },
      {
        name: "defaultTuneAdjustment",
        type: "uint32",
        indexed: false,
        internalType: "uint32",
      },
      {
        name: "minDebtDecayInterval",
        type: "uint32",
        indexed: false,
        internalType: "uint32",
      },
      {
        name: "minDepositInterval",
        type: "uint32",
        indexed: false,
        internalType: "uint32",
      },
      {
        name: "minMarketDuration",
        type: "uint32",
        indexed: false,
        internalType: "uint32",
      },
      {
        name: "minDebtBuffer",
        type: "uint32",
        indexed: false,
        internalType: "uint32",
      },
    ],
    anonymous: false,
  },
  {
    name: "MarketClosed",
    type: "event",
    inputs: [
      {
        name: "id",
        type: "uint256",
        indexed: true,
        internalType: "uint256",
      },
    ],
    anonymous: false,
  },
  {
    name: "MarketCreated",
    type: "event",
    inputs: [
      {
        name: "id",
        type: "uint256",
        indexed: true,
        internalType: "uint256",
      },
      {
        name: "payoutToken",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "quoteToken",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "vesting",
        type: "uint48",
        indexed: false,
        internalType: "uint48",
      },
      {
        name: "initialPrice",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
    ],
    anonymous: false,
  },
  {
    name: "OwnerUpdated",
    type: "event",
    inputs: [
      {
        name: "user",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "newOwner",
        type: "address",
        indexed: true,
        internalType: "address",
      },
    ],
    anonymous: false,
  },
  {
    name: "Tuned",
    type: "event",
    inputs: [
      {
        name: "id",
        type: "uint256",
        indexed: true,
        internalType: "uint256",
      },
      {
        name: "oldControlVariable",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
      {
        name: "newControlVariable",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
    ],
    anonymous: false,
  },
  {
    name: "adjustments",
    type: "function",
    inputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "change",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "lastAdjustment",
        type: "uint48",
        internalType: "uint48",
      },
      {
        name: "timeToAdjusted",
        type: "uint48",
        internalType: "uint48",
      },
      {
        name: "active",
        type: "bool",
        internalType: "bool",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "allowNewMarkets",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "bool",
        internalType: "bool",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "authority",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "address",
        internalType: "contract Authority",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "callbackAuthorized",
    type: "function",
    inputs: [
      {
        name: "",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [
      {
        name: "",
        type: "bool",
        internalType: "bool",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "closeMarket",
    type: "function",
    inputs: [
      {
        name: "id_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "createMarket",
    type: "function",
    inputs: [
      {
        name: "params_",
        type: "bytes",
        internalType: "bytes",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "nonpayable",
  },
  {
    name: "currentCapacity",
    type: "function",
    inputs: [
      {
        name: "id_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "currentControlVariable",
    type: "function",
    inputs: [
      {
        name: "id_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "currentDebt",
    type: "function",
    inputs: [
      {
        name: "id_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "defaultTuneAdjustment",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "uint32",
        internalType: "uint32",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "defaultTuneInterval",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "uint32",
        internalType: "uint32",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "getAggregator",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "address",
        internalType: "contract IBondAggregator",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "getMarketInfoForPurchase",
    type: "function",
    inputs: [
      {
        name: "id_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "owner",
        type: "address",
        internalType: "address",
      },
      {
        name: "callbackAddr",
        type: "address",
        internalType: "address",
      },
      {
        name: "payoutToken",
        type: "address",
        internalType: "contract ERC20",
      },
      {
        name: "quoteToken",
        type: "address",
        internalType: "contract ERC20",
      },
      {
        name: "vesting",
        type: "uint48",
        internalType: "uint48",
      },
      {
        name: "maxPayout",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "getTeller",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "address",
        internalType: "contract IBondTeller",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "isInstantSwap",
    type: "function",
    inputs: [
      {
        name: "id_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "",
        type: "bool",
        internalType: "bool",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "isLive",
    type: "function",
    inputs: [
      {
        name: "id_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "",
        type: "bool",
        internalType: "bool",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "marketPrice",
    type: "function",
    inputs: [
      {
        name: "id_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "marketScale",
    type: "function",
    inputs: [
      {
        name: "id_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "markets",
    type: "function",
    inputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "owner",
        type: "address",
        internalType: "address",
      },
      {
        name: "payoutToken",
        type: "address",
        internalType: "contract ERC20",
      },
      {
        name: "quoteToken",
        type: "address",
        internalType: "contract ERC20",
      },
      {
        name: "callbackAddr",
        type: "address",
        internalType: "address",
      },
      {
        name: "capacityInQuote",
        type: "bool",
        internalType: "bool",
      },
      {
        name: "capacity",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "totalDebt",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "minPrice",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "maxPayout",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "sold",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "purchased",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "scale",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "maxAmountAccepted",
    type: "function",
    inputs: [
      {
        name: "id_",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "referrer_",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "metadata",
    type: "function",
    inputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "lastTune",
        type: "uint48",
        internalType: "uint48",
      },
      {
        name: "lastDecay",
        type: "uint48",
        internalType: "uint48",
      },
      {
        name: "length",
        type: "uint32",
        internalType: "uint32",
      },
      {
        name: "depositInterval",
        type: "uint32",
        internalType: "uint32",
      },
      {
        name: "tuneInterval",
        type: "uint32",
        internalType: "uint32",
      },
      {
        name: "tuneAdjustmentDelay",
        type: "uint32",
        internalType: "uint32",
      },
      {
        name: "debtDecayInterval",
        type: "uint32",
        internalType: "uint32",
      },
      {
        name: "tuneIntervalCapacity",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "tuneBelowCapacity",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "lastTuneDebt",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "minDebtBuffer",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "uint32",
        internalType: "uint32",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "minDebtDecayInterval",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "uint32",
        internalType: "uint32",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "minDepositInterval",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "uint32",
        internalType: "uint32",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "minMarketDuration",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "uint32",
        internalType: "uint32",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "newOwners",
    type: "function",
    inputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "",
        type: "address",
        internalType: "address",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "owner",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "address",
        internalType: "address",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "ownerOf",
    type: "function",
    inputs: [
      {
        name: "id_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "",
        type: "address",
        internalType: "address",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "payoutFor",
    type: "function",
    inputs: [
      {
        name: "amount_",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "id_",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "referrer_",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "pullOwnership",
    type: "function",
    inputs: [
      {
        name: "id_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "purchaseBond",
    type: "function",
    inputs: [
      {
        name: "id_",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "amount_",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "minAmountOut_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "payout",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "nonpayable",
  },
  {
    name: "pushOwnership",
    type: "function",
    inputs: [
      {
        name: "id_",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "newOwner_",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "setAllowNewMarkets",
    type: "function",
    inputs: [
      {
        name: "status_",
        type: "bool",
        internalType: "bool",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "setAuthority",
    type: "function",
    inputs: [
      {
        name: "newAuthority",
        type: "address",
        internalType: "contract Authority",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "setCallbackAuthStatus",
    type: "function",
    inputs: [
      {
        name: "creator_",
        type: "address",
        internalType: "address",
      },
      {
        name: "status_",
        type: "bool",
        internalType: "bool",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "setDefaults",
    type: "function",
    inputs: [
      {
        name: "defaults_",
        type: "uint32[6]",
        internalType: "uint32[6]",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "setIntervals",
    type: "function",
    inputs: [
      {
        name: "id_",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "intervals_",
        type: "uint32[3]",
        internalType: "uint32[3]",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "setOwner",
    type: "function",
    inputs: [
      {
        name: "newOwner",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "terms",
    type: "function",
    inputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "controlVariable",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "maxDebt",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "vesting",
        type: "uint48",
        internalType: "uint48",
      },
      {
        name: "conclusion",
        type: "uint48",
        internalType: "uint48",
      },
    ],
    stateMutability: "view",
  },
] as const;
