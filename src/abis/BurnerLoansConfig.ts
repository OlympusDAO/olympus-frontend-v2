// Generated from olympus-v3 feat/burner-loans interfaces (src/policies/interfaces/burnerloans).
// Only the members the frontend reads or writes, plus custom errors for revert decoding.
export default [
  {
    name: "getAssetConfig",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "address",
        name: "asset_",
      },
    ],
    outputs: [
      {
        type: "tuple",
        name: "config",
        components: [
          {
            type: "bool",
            name: "originationsEnabled",
          },
          {
            type: "bool",
            name: "withdrawAsShares",
          },
          {
            type: "uint8",
            name: "collateralDecimals",
          },
          {
            type: "uint16",
            name: "maxLtvBps",
          },
          {
            type: "uint16",
            name: "backingMultiplierBps",
          },
          {
            type: "uint16",
            name: "keeperRewardBps",
          },
          {
            type: "uint48",
            name: "termLength",
          },
          {
            type: "uint48",
            name: "maxMaturityHorizon",
          },
          {
            type: "uint128",
            name: "debtCap",
          },
          {
            type: "uint128",
            name: "maxKeeperReward",
          },
        ],
      },
    ],
  },
  {
    name: "getAssetFeeConfig",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "address",
        name: "asset_",
      },
    ],
    outputs: [
      {
        type: "tuple",
        name: "config",
        components: [
          {
            type: "uint16",
            name: "baseFeeBps",
          },
          {
            type: "uint16",
            name: "kinkBps",
          },
          {
            type: "uint16",
            name: "preKinkSlopeBps",
          },
          {
            type: "uint16",
            name: "postKinkSlopeBps",
          },
        ],
      },
    ],
  },
  {
    name: "isAssetConfigured",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "address",
        name: "asset_",
      },
    ],
    outputs: [
      {
        type: "bool",
      },
    ],
  },
] as const;
