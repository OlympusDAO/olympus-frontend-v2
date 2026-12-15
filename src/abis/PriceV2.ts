// Verified ABI of the deployed OlympusPrice v1.2 on mainnet:
// 0x465cCc69d285415Bce199f855d3A68ea3537F8FE
export default [
  {
    type: "constructor",
    inputs: [
      {
        name: "kernel_",
        type: "address",
        internalType: "contract Kernel",
      },
      {
        name: "ohm_",
        type: "address",
        internalType: "address",
      },
      {
        name: "observationFrequency_",
        type: "uint32",
        internalType: "uint32",
      },
      {
        name: "minimumTargetPrice_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "nonpayable",
  },
  {
    name: "InvalidSubKeycode",
    type: "error",
    inputs: [
      {
        name: "subKeycode_",
        type: "bytes20",
        internalType: "SubKeycode",
      },
    ],
  },
  {
    name: "KernelAdapter_OnlyKernel",
    type: "error",
    inputs: [
      {
        name: "caller_",
        type: "address",
        internalType: "address",
      },
    ],
  },
  {
    name: "Module_InvalidSubmodule",
    type: "error",
    inputs: [],
  },
  {
    name: "Module_InvalidSubmoduleUpgrade",
    type: "error",
    inputs: [
      {
        name: "subKeycode_",
        type: "bytes20",
        internalType: "SubKeycode",
      },
    ],
  },
  {
    name: "Module_PolicyNotPermitted",
    type: "error",
    inputs: [
      {
        name: "policy_",
        type: "address",
        internalType: "address",
      },
    ],
  },
  {
    name: "Module_SubmoduleAlreadyInstalled",
    type: "error",
    inputs: [
      {
        name: "subKeycode_",
        type: "bytes20",
        internalType: "SubKeycode",
      },
    ],
  },
  {
    name: "Module_SubmoduleExecutionReverted",
    type: "error",
    inputs: [
      {
        name: "error_",
        type: "bytes",
        internalType: "bytes",
      },
    ],
  },
  {
    name: "Module_SubmoduleInterfaceNotImplemented",
    type: "error",
    inputs: [
      {
        name: "submodule_",
        type: "address",
        internalType: "address",
      },
    ],
  },
  {
    name: "Module_SubmoduleNotInstalled",
    type: "error",
    inputs: [
      {
        name: "subKeycode_",
        type: "bytes20",
        internalType: "SubKeycode",
      },
    ],
  },
  {
    name: "Overflow",
    type: "error",
    inputs: [
      {
        name: "amount",
        type: "uint256",
        internalType: "uint256",
      },
    ],
  },
  {
    name: "PRICE_AssetAlreadyApproved",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
    ],
  },
  {
    name: "PRICE_AssetNotApproved",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
    ],
  },
  {
    name: "PRICE_AssetReserved",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
    ],
  },
  {
    name: "PRICE_Deprecated",
    type: "error",
    inputs: [],
  },
  {
    name: "PRICE_DuplicatePriceFeed",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
      {
        name: "index_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
  },
  {
    name: "PRICE_InvalidAsset",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
    ],
  },
  {
    name: "PRICE_InvalidOHM",
    type: "error",
    inputs: [],
  },
  {
    name: "PRICE_MovingAverageNotStored",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
    ],
  },
  {
    name: "PRICE_MovingAverageStale",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
      {
        name: "lastObservationTime_",
        type: "uint48",
        internalType: "uint48",
      },
    ],
  },
  {
    name: "PRICE_NoUpdatesRequested",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
    ],
  },
  {
    name: "PRICE_ObservationFrequencyInvalid",
    type: "error",
    inputs: [
      {
        name: "frequency_",
        type: "uint32",
        internalType: "uint32",
      },
    ],
  },
  {
    name: "PRICE_ObservationTooEarly",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
      {
        name: "observationTime_",
        type: "uint48",
        internalType: "uint48",
      },
      {
        name: "earliestAllowedTime_",
        type: "uint48",
        internalType: "uint48",
      },
    ],
  },
  {
    name: "PRICE_ParamsInvalidObservationCount",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
      {
        name: "observationCount_",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "minimumObservationCount_",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "maximumObservationCount_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
  },
  {
    name: "PRICE_ParamsLastObservationTimeInvalid",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
      {
        name: "lastObservationTime_",
        type: "uint48",
        internalType: "uint48",
      },
      {
        name: "earliestTimestamp_",
        type: "uint48",
        internalType: "uint48",
      },
      {
        name: "latestTimestamp_",
        type: "uint48",
        internalType: "uint48",
      },
    ],
  },
  {
    name: "PRICE_ParamsMovingAverageDurationInvalid",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
      {
        name: "movingAverageDuration_",
        type: "uint32",
        internalType: "uint32",
      },
      {
        name: "observationFrequency_",
        type: "uint48",
        internalType: "uint48",
      },
    ],
  },
  {
    name: "PRICE_ParamsObservationZero",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
      {
        name: "observationIndex_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
  },
  {
    name: "PRICE_ParamsPriceFeedInsufficient",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
      {
        name: "feedCount_",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "feedCountRequired_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
  },
  {
    name: "PRICE_ParamsStoreMovingAverageRequired",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
    ],
  },
  {
    name: "PRICE_ParamsStrategyInsufficient",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
      {
        name: "strategy_",
        type: "bytes",
        internalType: "bytes",
      },
      {
        name: "feedCount_",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "useMovingAverage_",
        type: "bool",
        internalType: "bool",
      },
    ],
  },
  {
    name: "PRICE_ParamsStrategyNotSupported",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
    ],
  },
  {
    name: "PRICE_ParamsVariantInvalid",
    type: "error",
    inputs: [
      {
        name: "variant_",
        type: "uint8",
        internalType: "enum IPRICEv2.Variant",
      },
    ],
  },
  {
    name: "PRICE_PriceFeedCallFailed",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
    ],
  },
  {
    name: "PRICE_PriceZero",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
    ],
  },
  {
    name: "PRICE_StrategyFailed",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
      {
        name: "data_",
        type: "bytes",
        internalType: "bytes",
      },
    ],
  },
  {
    name: "PRICE_SubmoduleNotInstalled",
    type: "error",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
      {
        name: "target_",
        type: "bytes",
        internalType: "bytes",
      },
    ],
  },
  {
    name: "TargetNotAContract",
    type: "error",
    inputs: [
      {
        name: "target_",
        type: "address",
        internalType: "address",
      },
    ],
  },
  {
    name: "AssetAdded",
    type: "event",
    inputs: [
      {
        name: "asset_",
        type: "address",
        indexed: true,
        internalType: "address",
      },
    ],
    anonymous: false,
  },
  {
    name: "AssetMovingAverageUpdated",
    type: "event",
    inputs: [
      {
        name: "asset_",
        type: "address",
        indexed: true,
        internalType: "address",
      },
    ],
    anonymous: false,
  },
  {
    name: "AssetPriceFeedsUpdated",
    type: "event",
    inputs: [
      {
        name: "asset_",
        type: "address",
        indexed: true,
        internalType: "address",
      },
    ],
    anonymous: false,
  },
  {
    name: "AssetPriceStrategyUpdated",
    type: "event",
    inputs: [
      {
        name: "asset_",
        type: "address",
        indexed: true,
        internalType: "address",
      },
    ],
    anonymous: false,
  },
  {
    name: "AssetRemoved",
    type: "event",
    inputs: [
      {
        name: "asset_",
        type: "address",
        indexed: true,
        internalType: "address",
      },
    ],
    anonymous: false,
  },
  {
    name: "MinimumTargetPriceChanged",
    type: "event",
    inputs: [
      {
        name: "minimumTargetPrice_",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
    ],
    anonymous: false,
  },
  {
    name: "PriceStored",
    type: "event",
    inputs: [
      {
        name: "asset_",
        type: "address",
        indexed: true,
        internalType: "address",
      },
      {
        name: "price_",
        type: "uint256",
        indexed: false,
        internalType: "uint256",
      },
      {
        name: "timestamp_",
        type: "uint48",
        indexed: false,
        internalType: "uint48",
      },
    ],
    anonymous: false,
  },
  {
    name: "INIT",
    type: "function",
    inputs: [],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "KEYCODE",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "bytes5",
        internalType: "Keycode",
      },
    ],
    stateMutability: "pure",
  },
  {
    name: "OHM",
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
    name: "VERSION",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "major_",
        type: "uint8",
        internalType: "uint8",
      },
      {
        name: "minor_",
        type: "uint8",
        internalType: "uint8",
      },
    ],
    stateMutability: "pure",
  },
  {
    name: "addAsset",
    type: "function",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
      {
        name: "storeMovingAverage_",
        type: "bool",
        internalType: "bool",
      },
      {
        name: "useMovingAverage_",
        type: "bool",
        internalType: "bool",
      },
      {
        name: "movingAverageDuration_",
        type: "uint32",
        internalType: "uint32",
      },
      {
        name: "lastObservationTime_",
        type: "uint48",
        internalType: "uint48",
      },
      {
        name: "observations_",
        type: "uint256[]",
        internalType: "uint256[]",
      },
      {
        name: "strategy_",
        type: "tuple",
        components: [
          {
            name: "target",
            type: "bytes20",
            internalType: "SubKeycode",
          },
          {
            name: "selector",
            type: "bytes4",
            internalType: "bytes4",
          },
          {
            name: "params",
            type: "bytes",
            internalType: "bytes",
          },
        ],
        internalType: "struct IPRICEv2.Component",
      },
      {
        name: "feeds_",
        type: "tuple[]",
        components: [
          {
            name: "target",
            type: "bytes20",
            internalType: "SubKeycode",
          },
          {
            name: "selector",
            type: "bytes4",
            internalType: "bytes4",
          },
          {
            name: "params",
            type: "bytes",
            internalType: "bytes",
          },
        ],
        internalType: "struct IPRICEv2.Component[]",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "assets",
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
    name: "changeKernel",
    type: "function",
    inputs: [
      {
        name: "newKernel_",
        type: "address",
        internalType: "contract Kernel",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "changeMinimumTargetPrice",
    type: "function",
    inputs: [
      {
        name: "minimumTargetPrice_",
        type: "uint256",
        internalType: "uint256",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "changeMovingAverageDuration",
    type: "function",
    inputs: [
      {
        name: "",
        type: "uint48",
        internalType: "uint48",
      },
    ],
    outputs: [],
    stateMutability: "pure",
  },
  {
    name: "changeObservationFrequency",
    type: "function",
    inputs: [
      {
        name: "",
        type: "uint48",
        internalType: "uint48",
      },
    ],
    outputs: [],
    stateMutability: "pure",
  },
  {
    name: "changeUpdateThresholds",
    type: "function",
    inputs: [
      {
        name: "",
        type: "uint48",
        internalType: "uint48",
      },
      {
        name: "",
        type: "uint48",
        internalType: "uint48",
      },
    ],
    outputs: [],
    stateMutability: "pure",
  },
  {
    name: "decimals",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "uint8",
        internalType: "uint8",
      },
    ],
    stateMutability: "pure",
  },
  {
    name: "execOnSubmodule",
    type: "function",
    inputs: [
      {
        name: "subKeycode_",
        type: "bytes20",
        internalType: "SubKeycode",
      },
      {
        name: "callData_",
        type: "bytes",
        internalType: "bytes",
      },
    ],
    outputs: [
      {
        name: "",
        type: "bytes",
        internalType: "bytes",
      },
    ],
    stateMutability: "nonpayable",
  },
  {
    name: "getAssetData",
    type: "function",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          {
            name: "approved",
            type: "bool",
            internalType: "bool",
          },
          {
            name: "storeMovingAverage",
            type: "bool",
            internalType: "bool",
          },
          {
            name: "useMovingAverage",
            type: "bool",
            internalType: "bool",
          },
          {
            name: "movingAverageDuration",
            type: "uint32",
            internalType: "uint32",
          },
          {
            name: "nextObsIndex",
            type: "uint16",
            internalType: "uint16",
          },
          {
            name: "numObservations",
            type: "uint16",
            internalType: "uint16",
          },
          {
            name: "lastObservationTime",
            type: "uint48",
            internalType: "uint48",
          },
          {
            name: "cumulativeObs",
            type: "uint256",
            internalType: "uint256",
          },
          {
            name: "obs",
            type: "uint256[]",
            internalType: "uint256[]",
          },
          {
            name: "strategy",
            type: "bytes",
            internalType: "bytes",
          },
          {
            name: "feeds",
            type: "bytes",
            internalType: "bytes",
          },
        ],
        internalType: "struct IPRICEv2.Asset",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "getAssets",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "address[]",
        internalType: "address[]",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "getCurrentPrice",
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
    name: "getLastPrice",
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
    name: "getMovingAverage",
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
    name: "getPrice",
    type: "function",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
      {
        name: "variant_",
        type: "uint8",
        internalType: "enum IPRICEv2.Variant",
      },
    ],
    outputs: [
      {
        name: "_price",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "_timestamp",
        type: "uint48",
        internalType: "uint48",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "getPrice",
    type: "function",
    inputs: [
      {
        name: "asset_",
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
    name: "getPriceIn",
    type: "function",
    inputs: [
      {
        name: "asset_",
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
        type: "uint256",
        internalType: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "getPriceIn",
    type: "function",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
      {
        name: "quote_",
        type: "address",
        internalType: "address",
      },
      {
        name: "variant_",
        type: "uint8",
        internalType: "enum IPRICEv2.Variant",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256",
        internalType: "uint256",
      },
      {
        name: "",
        type: "uint48",
        internalType: "uint48",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "getSubmoduleForKeycode",
    type: "function",
    inputs: [
      {
        name: "",
        type: "bytes20",
        internalType: "SubKeycode",
      },
    ],
    outputs: [
      {
        name: "",
        type: "address",
        internalType: "contract Submodule",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "getSubmodules",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "bytes20[]",
        internalType: "SubKeycode[]",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "getTargetPrice",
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
    name: "initialize",
    type: "function",
    inputs: [
      {
        name: "",
        type: "uint256[]",
        internalType: "uint256[]",
      },
      {
        name: "",
        type: "uint48",
        internalType: "uint48",
      },
    ],
    outputs: [],
    stateMutability: "pure",
  },
  {
    name: "installSubmodule",
    type: "function",
    inputs: [
      {
        name: "newSubmodule_",
        type: "address",
        internalType: "contract Submodule",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "isAssetApproved",
    type: "function",
    inputs: [
      {
        name: "asset_",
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
    name: "isNonContractAsset",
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
    name: "kernel",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "address",
        internalType: "contract Kernel",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "lastObservationTime",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "uint48",
        internalType: "uint48",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "minimumTargetPrice",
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
    name: "observationFrequency",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "uint48",
        internalType: "uint48",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "registerNonContractAsset",
    type: "function",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "removeAsset",
    type: "function",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "storeObservation",
    type: "function",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "storeObservations",
    type: "function",
    inputs: [],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "submodules",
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
        type: "bytes20",
        internalType: "SubKeycode",
      },
    ],
    stateMutability: "view",
  },
  {
    name: "supportsInterface",
    type: "function",
    inputs: [
      {
        name: "interfaceId_",
        type: "bytes4",
        internalType: "bytes4",
      },
    ],
    outputs: [
      {
        name: "",
        type: "bool",
        internalType: "bool",
      },
    ],
    stateMutability: "pure",
  },
  {
    name: "unitOfAccount",
    type: "function",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "address",
        internalType: "address",
      },
    ],
    stateMutability: "pure",
  },
  {
    name: "unregisterNonContractAsset",
    type: "function",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "updateAsset",
    type: "function",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
      {
        name: "params_",
        type: "tuple",
        components: [
          {
            name: "updateFeeds",
            type: "bool",
            internalType: "bool",
          },
          {
            name: "updateStrategy",
            type: "bool",
            internalType: "bool",
          },
          {
            name: "updateMovingAverage",
            type: "bool",
            internalType: "bool",
          },
          {
            name: "feeds",
            type: "tuple[]",
            components: [
              {
                name: "target",
                type: "bytes20",
                internalType: "SubKeycode",
              },
              {
                name: "selector",
                type: "bytes4",
                internalType: "bytes4",
              },
              {
                name: "params",
                type: "bytes",
                internalType: "bytes",
              },
            ],
            internalType: "struct IPRICEv2.Component[]",
          },
          {
            name: "strategy",
            type: "tuple",
            components: [
              {
                name: "target",
                type: "bytes20",
                internalType: "SubKeycode",
              },
              {
                name: "selector",
                type: "bytes4",
                internalType: "bytes4",
              },
              {
                name: "params",
                type: "bytes",
                internalType: "bytes",
              },
            ],
            internalType: "struct IPRICEv2.Component",
          },
          {
            name: "useMovingAverage",
            type: "bool",
            internalType: "bool",
          },
          {
            name: "storeMovingAverage",
            type: "bool",
            internalType: "bool",
          },
          {
            name: "movingAverageDuration",
            type: "uint32",
            internalType: "uint32",
          },
          {
            name: "lastObservationTime",
            type: "uint48",
            internalType: "uint48",
          },
          {
            name: "observations",
            type: "uint256[]",
            internalType: "uint256[]",
          },
        ],
        internalType: "struct IPRICEv2.UpdateAssetParams",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "updateMovingAverage",
    type: "function",
    inputs: [],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "upgradeSubmodule",
    type: "function",
    inputs: [
      {
        name: "newSubmodule_",
        type: "address",
        internalType: "contract Submodule",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "validateAddAsset",
    type: "function",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
      {
        name: "storeMovingAverage_",
        type: "bool",
        internalType: "bool",
      },
      {
        name: "useMovingAverage_",
        type: "bool",
        internalType: "bool",
      },
      {
        name: "movingAverageDuration_",
        type: "uint32",
        internalType: "uint32",
      },
      {
        name: "lastObservationTime_",
        type: "uint48",
        internalType: "uint48",
      },
      {
        name: "observations_",
        type: "uint256[]",
        internalType: "uint256[]",
      },
      {
        name: "strategy_",
        type: "tuple",
        components: [
          {
            name: "target",
            type: "bytes20",
            internalType: "SubKeycode",
          },
          {
            name: "selector",
            type: "bytes4",
            internalType: "bytes4",
          },
          {
            name: "params",
            type: "bytes",
            internalType: "bytes",
          },
        ],
        internalType: "struct IPRICEv2.Component",
      },
      {
        name: "feeds_",
        type: "tuple[]",
        components: [
          {
            name: "target",
            type: "bytes20",
            internalType: "SubKeycode",
          },
          {
            name: "selector",
            type: "bytes4",
            internalType: "bytes4",
          },
          {
            name: "params",
            type: "bytes",
            internalType: "bytes",
          },
        ],
        internalType: "struct IPRICEv2.Component[]",
      },
    ],
    outputs: [],
    stateMutability: "view",
  },
  {
    name: "validateExecOnSubmodule",
    type: "function",
    inputs: [
      {
        name: "subKeycode_",
        type: "bytes20",
        internalType: "bytes20",
      },
    ],
    outputs: [],
    stateMutability: "view",
  },
  {
    name: "validateInstallSubmodule",
    type: "function",
    inputs: [
      {
        name: "submodule_",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [],
    stateMutability: "view",
  },
  {
    name: "validateRemoveAsset",
    type: "function",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [],
    stateMutability: "view",
  },
  {
    name: "validateUpdateAsset",
    type: "function",
    inputs: [
      {
        name: "asset_",
        type: "address",
        internalType: "address",
      },
      {
        name: "params_",
        type: "tuple",
        components: [
          {
            name: "updateFeeds",
            type: "bool",
            internalType: "bool",
          },
          {
            name: "updateStrategy",
            type: "bool",
            internalType: "bool",
          },
          {
            name: "updateMovingAverage",
            type: "bool",
            internalType: "bool",
          },
          {
            name: "feeds",
            type: "tuple[]",
            components: [
              {
                name: "target",
                type: "bytes20",
                internalType: "SubKeycode",
              },
              {
                name: "selector",
                type: "bytes4",
                internalType: "bytes4",
              },
              {
                name: "params",
                type: "bytes",
                internalType: "bytes",
              },
            ],
            internalType: "struct IPRICEv2.Component[]",
          },
          {
            name: "strategy",
            type: "tuple",
            components: [
              {
                name: "target",
                type: "bytes20",
                internalType: "SubKeycode",
              },
              {
                name: "selector",
                type: "bytes4",
                internalType: "bytes4",
              },
              {
                name: "params",
                type: "bytes",
                internalType: "bytes",
              },
            ],
            internalType: "struct IPRICEv2.Component",
          },
          {
            name: "useMovingAverage",
            type: "bool",
            internalType: "bool",
          },
          {
            name: "storeMovingAverage",
            type: "bool",
            internalType: "bool",
          },
          {
            name: "movingAverageDuration",
            type: "uint32",
            internalType: "uint32",
          },
          {
            name: "lastObservationTime",
            type: "uint48",
            internalType: "uint48",
          },
          {
            name: "observations",
            type: "uint256[]",
            internalType: "uint256[]",
          },
        ],
        internalType: "struct IPRICEv2.UpdateAssetParams",
      },
    ],
    outputs: [],
    stateMutability: "view",
  },
  {
    name: "validateUpgradeSubmodule",
    type: "function",
    inputs: [
      {
        name: "submodule_",
        type: "address",
        internalType: "address",
      },
    ],
    outputs: [],
    stateMutability: "view",
  },
] as const;
