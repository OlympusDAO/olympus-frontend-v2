// Verified ABI of the deployed BondAggregator on mainnet:
// 0x007A66A2a13415DB3613C1a4dd1C942A285902d1
export default [
  {
    type: "constructor",
    inputs: [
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
    name: "Aggregator_AlreadyRegistered",
    type: "error",
    inputs: [
      {
        name: "auctioneer_",
        type: "address",
        internalType: "address",
      },
    ],
  },
  {
    name: "Aggregator_InvalidParams",
    type: "error",
    inputs: [],
  },
  {
    name: "Aggregator_OnlyAuctioneer",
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
    name: "auctioneers",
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
        internalType: "contract IBondAuctioneer",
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
    name: "findMarketFor",
    type: "function",
    inputs: [
      {
        name: "payout_",
        type: "address",
        internalType: "address",
      },
      {
        name: "quote_",
        type: "address",
        internalType: "address",
      },
      {
        name: "amountIn_",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "minAmountOut_",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "maxExpiry_",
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
    name: "getAuctioneer",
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
        internalType: "contract IBondAuctioneer",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "getTeller",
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
    name: "liveMarketsBetween",
    type: "function",
    inputs: [
      {
        name: "firstIndex_",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "lastIndex_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256[]",
        internalType: "uint256[]",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "liveMarketsBy",
    type: "function",
    inputs: [
      {
        name: "owner_",
        type: "address",
        internalType: "address",
      },
      {
        name: "firstIndex_",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "lastIndex_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256[]",
        internalType: "uint256[]",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "liveMarketsFor",
    type: "function",
    inputs: [
      {
        name: "token_",
        type: "address",
        internalType: "address",
      },
      {
        name: "isPayout_",
        type: "bool",
        internalType: "bool",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256[]",
        internalType: "uint256[]",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "marketCounter",
    type: "function",
    inputs: [],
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
    name: "marketsFor",
    type: "function",
    inputs: [
      {
        name: "payout_",
        type: "address",
        internalType: "address",
      },
      {
        name: "quote_",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256[]",
        internalType: "uint256[]",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "marketsForPayout",
    type: "function",
    inputs: [
      {
        name: "",
        type: "address",
        internalType: "address",
      },
      {
        name: "",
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
    name: "marketsForQuote",
    type: "function",
    inputs: [
      {
        name: "",
        type: "address",
        internalType: "address",
      },
      {
        name: "",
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
    name: "marketsToAuctioneers",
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
        internalType: "contract IBondAuctioneer",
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
    name: "registerAuctioneer",
    type: "function",
    inputs: [
      {
        name: "auctioneer_",
        type: "address",
        internalType: "contract IBondAuctioneer",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "registerMarket",
    type: "function",
    inputs: [
      {
        name: "payoutToken_",
        type: "address",
        internalType: "contract ERC20",
      },
      {
        name: "quoteToken_",
        type: "address",
        internalType: "contract ERC20",
      },
    ],
    outputs: [
      {
        name: "marketId",
        type: "uint256",
        internalType: "uint256",
      },
    ],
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
] as const;
