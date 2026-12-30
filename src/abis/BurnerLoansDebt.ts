// Generated from olympus-v3 feat/burner-loans interfaces (src/policies/interfaces/burnerloans).
// Only the members the frontend reads or writes, plus custom errors for revert decoding.
export default [
  {
    name: "Repaid",
    type: "event",
    inputs: [
      {
        type: "address",
        name: "caller",
        indexed: true,
      },
      {
        type: "address",
        name: "asset",
        indexed: true,
      },
      {
        type: "address",
        name: "onBehalfOf",
        indexed: true,
      },
      {
        type: "uint256",
        name: "repaidOhm",
      },
      {
        type: "uint256",
        name: "remainingDebtOhm",
      },
    ],
  },
  {
    name: "Borrowed",
    type: "event",
    inputs: [
      {
        type: "address",
        name: "caller",
        indexed: true,
      },
      {
        type: "address",
        name: "asset",
        indexed: true,
      },
      {
        type: "address",
        name: "onBehalfOf",
        indexed: true,
      },
      {
        type: "address",
        name: "recipient",
      },
      {
        type: "uint256",
        name: "ohmAmount",
      },
      {
        type: "uint256",
        name: "protocolFee",
      },
      {
        type: "address",
        name: "referrer",
      },
      {
        type: "uint256",
        name: "referralFee",
      },
    ],
  },
  {
    name: "Extended",
    type: "event",
    inputs: [
      {
        type: "address",
        name: "caller",
        indexed: true,
      },
      {
        type: "address",
        name: "asset",
        indexed: true,
      },
      {
        type: "address",
        name: "onBehalfOf",
        indexed: true,
      },
      {
        type: "uint48",
        name: "maturity",
      },
      {
        type: "uint256",
        name: "protocolFee",
      },
      {
        type: "address",
        name: "referrer",
      },
      {
        type: "uint256",
        name: "referralFee",
      },
    ],
  },
  {
    name: "borrow",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
      {
        type: "uint128",
        name: "amount",
      },
      {
        type: "address",
        name: "borrower",
      },
      {
        type: "address",
        name: "recipient",
      },
      {
        type: "uint256",
        name: "maxFee",
      },
      {
        type: "address",
        name: "referrer",
      },
    ],
    outputs: [
      {
        type: "tuple",
        name: "result",
        components: [
          {
            type: "uint256",
            name: "fee",
          },
          {
            type: "uint256",
            name: "resultingDebtOhm",
          },
          {
            type: "uint256",
            name: "resultingHealthFactor",
          },
          {
            type: "uint48",
            name: "maturity",
          },
        ],
      },
    ],
  },
  {
    name: "repay",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
      {
        type: "uint128",
        name: "amount",
      },
      {
        type: "address",
        name: "borrower",
      },
    ],
    outputs: [
      {
        type: "uint128",
        name: "principal",
      },
    ],
  },
  {
    name: "extend",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
      {
        type: "address",
        name: "borrower",
      },
      {
        type: "uint16",
        name: "terms",
      },
      {
        type: "uint256",
        name: "maxFee",
      },
      {
        type: "address",
        name: "referrer",
      },
    ],
    outputs: [
      {
        type: "tuple",
        name: "result",
        components: [
          {
            type: "uint256",
            name: "fee",
          },
          {
            type: "uint48",
            name: "maturity",
          },
          {
            type: "uint256",
            name: "healthFactor",
          },
        ],
      },
    ],
  },
  {
    name: "previewBorrow",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "address",
        name: "asset_",
      },
      {
        type: "uint128",
        name: "amount_",
      },
      {
        type: "address",
        name: "onBehalfOf_",
      },
      {
        type: "address",
        name: "recipient_",
      },
      {
        type: "uint256",
        name: "maxFee_",
      },
      {
        type: "address",
        name: "referrer_",
      },
    ],
    outputs: [
      {
        type: "tuple",
        name: "result",
        components: [
          {
            type: "uint256",
            name: "fee",
          },
          {
            type: "uint256",
            name: "resultingDebtOhm",
          },
          {
            type: "uint256",
            name: "resultingHealthFactor",
          },
          {
            type: "uint48",
            name: "maturity",
          },
        ],
      },
    ],
  },
  {
    name: "previewRepay",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "address",
        name: "asset_",
      },
      {
        type: "uint128",
        name: "amount_",
      },
      {
        type: "address",
        name: "borrower_",
      },
    ],
    outputs: [
      {
        type: "uint128",
        name: "remainingPrincipal",
      },
    ],
  },
  {
    name: "previewExtend",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "address",
        name: "asset_",
      },
      {
        type: "address",
        name: "onBehalfOf_",
      },
      {
        type: "uint16",
        name: "terms_",
      },
      {
        type: "uint256",
        name: "maxFee_",
      },
      {
        type: "address",
        name: "referrer_",
      },
    ],
    outputs: [
      {
        type: "tuple",
        name: "result",
        components: [
          {
            type: "uint256",
            name: "fee",
          },
          {
            type: "uint48",
            name: "maturity",
          },
          {
            type: "uint256",
            name: "healthFactor",
          },
        ],
      },
    ],
  },
  {
    name: "BurnerLoansAction_InvalidCore",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "core",
      },
    ],
  },
  {
    name: "BurnerLoansAuth_AssetMismatch",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "expected",
      },
      {
        type: "address",
        name: "actual",
      },
    ],
  },
  {
    name: "BurnerLoansAuth_InvalidAsset",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
    ],
  },
  {
    name: "BurnerLoansAuth_InvalidCore",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "core",
      },
    ],
  },
  {
    name: "BurnerLoansAuth_InvalidKernel",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "kernel",
      },
    ],
  },
  {
    name: "BurnerLoansAuth_InvalidPermissions",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansAuth_NotSelected",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansAuth_RecipientMismatch",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "expected",
      },
      {
        type: "address",
        name: "actual",
      },
    ],
  },
  {
    name: "BurnerLoansConfigTimelock_InvalidBurnerLoansConfig",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "burnerLoans",
      },
    ],
  },
  {
    name: "BurnerLoansConfigTimelock_InvalidCore",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "core",
      },
    ],
  },
  {
    name: "BurnerLoansConfigTimelock_InvalidModuleVersion",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansConfigTimelock_SubActionCallFailed",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "target",
      },
      {
        type: "bytes4",
        name: "selector",
      },
    ],
  },
  {
    name: "BurnerLoansConfig_InvalidCore",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "core_",
      },
    ],
  },
  {
    name: "BurnerLoansConfig_UnauthorizedConfigOperator",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "caller_",
      },
    ],
  },
  {
    name: "BurnerLoansCore_AssetNotConfigured",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
    ],
  },
  {
    name: "BurnerLoansCore_AssetOriginationsDisabled",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
    ],
  },
  {
    name: "BurnerLoansCore_AuthEpochExhausted",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansCore_FeeOverflow",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "protocolFee",
      },
      {
        type: "uint256",
        name: "referralFee",
      },
    ],
  },
  {
    name: "BurnerLoansCore_Insolvent",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
      {
        type: "uint256",
        name: "liabilities",
      },
      {
        type: "uint256",
        name: "assets",
      },
      {
        type: "uint256",
        name: "borrowed",
      },
    ],
  },
  {
    name: "BurnerLoansCore_InvalidAuth",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "auth",
      },
    ],
  },
  {
    name: "BurnerLoansCore_InvalidAuthorizationContext",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansCore_InvalidDepositManager",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "depositManager",
      },
    ],
  },
  {
    name: "BurnerLoansCore_InvalidInventory",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "inventory",
      },
    ],
  },
  {
    name: "BurnerLoansCore_InvalidOhm",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "ohm",
      },
    ],
  },
  {
    name: "BurnerLoansCore_InvalidOperator",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "operator",
      },
    ],
  },
  {
    name: "BurnerLoansCore_InvalidPayout",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "payout",
      },
    ],
  },
  {
    name: "BurnerLoansCore_InvalidRisk",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "candidate",
      },
    ],
  },
  {
    name: "BurnerLoansCore_InvalidSettlement",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansCore_MarketMismatch",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
      {
        type: "uint32",
        name: "currentMarket",
      },
      {
        type: "uint32",
        name: "proposedMarket",
      },
    ],
  },
  {
    name: "BurnerLoansCore_NoDebt",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansCore_ReceiptApprovalFailed",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "receiptTokenManager",
      },
    ],
  },
  {
    name: "BurnerLoansCore_ResultOutsideGrant",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansCore_UnlistedOperator",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "operator",
      },
    ],
  },
  {
    name: "BurnerLoansCore_ZeroAmount",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansCore_ZeroCollateralCredit",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansCore_ZeroCollateralWithdrawal",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansInventoryTimelock_InvalidInventory",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "inventory",
      },
    ],
  },
  {
    name: "BurnerLoansInventoryTimelock_SubActionCallFailed",
    type: "error",
    inputs: [
      {
        type: "bytes4",
        name: "selector",
      },
    ],
  },
  {
    name: "BurnerLoansInventory_ExcessivePrincipal",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "requested",
      },
      {
        type: "uint256",
        name: "activePrincipal",
      },
    ],
  },
  {
    name: "BurnerLoansInventory_InsufficientBalance",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "required",
      },
      {
        type: "uint256",
        name: "actual",
      },
    ],
  },
  {
    name: "BurnerLoansInventory_InsufficientCapacity",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "requested",
      },
      {
        type: "uint256",
        name: "available",
      },
    ],
  },
  {
    name: "BurnerLoansInventory_InsufficientClaim",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "requested",
      },
      {
        type: "uint256",
        name: "available",
      },
    ],
  },
  {
    name: "BurnerLoansInventory_InsufficientIdle",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "requested",
      },
      {
        type: "uint256",
        name: "available",
      },
    ],
  },
  {
    name: "BurnerLoansInventory_InvalidCap",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "cap",
      },
      {
        type: "uint256",
        name: "activePrincipal",
      },
    ],
  },
  {
    name: "BurnerLoansInventory_InvalidCore",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "core",
      },
    ],
  },
  {
    name: "BurnerLoansInventory_InvalidModuleVersion",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansInventory_InvalidOhm",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "expected",
      },
      {
        type: "address",
        name: "actual",
      },
    ],
  },
  {
    name: "BurnerLoansInventory_ZeroAddress",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansInventory_ZeroAmount",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansLens_InvalidStart",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "start",
      },
      {
        type: "uint256",
        name: "borrowerCount",
      },
    ],
  },
  {
    name: "BurnerLoansLiquidatorTask_InvalidCore",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "core",
      },
    ],
  },
  {
    name: "BurnerLoansLiquidator_AssetAlreadyManaged",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
    ],
  },
  {
    name: "BurnerLoansLiquidator_AssetNotManaged",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
    ],
  },
  {
    name: "BurnerLoansLiquidator_InvalidAssetIndex",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "index",
      },
      {
        type: "uint256",
        name: "count",
      },
    ],
  },
  {
    name: "BurnerLoansLiquidator_InvalidExecutionGasLimit",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansLiquidator_InvalidLens",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "lens",
      },
    ],
  },
  {
    name: "BurnerLoansLiquidator_InvalidLiquidationAction",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "liquidate",
      },
    ],
  },
  {
    name: "BurnerLoansLiquidator_InvalidScanLimits",
    type: "error",
    inputs: [
      {
        type: "uint16",
        name: "maxBorrowersToCheck",
      },
      {
        type: "uint8",
        name: "maxBorrowersToLiquidate",
      },
    ],
  },
  {
    name: "BurnerLoansLiquidator_OnlySelf",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansPayoutTimelock_InvalidPayout",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "payout",
      },
    ],
  },
  {
    name: "BurnerLoansPayoutTimelock_NotController",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansPayoutTimelock_SubActionCallFailed",
    type: "error",
    inputs: [
      {
        type: "bytes4",
        name: "selector",
      },
    ],
  },
  {
    name: "BurnerLoansPayout_AmountOverflow",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "existing",
      },
      {
        type: "uint256",
        name: "additional",
      },
    ],
  },
  {
    name: "BurnerLoansPayout_InsufficientBalance",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "token",
      },
      {
        type: "uint256",
        name: "balance",
      },
      {
        type: "uint256",
        name: "expected",
      },
    ],
  },
  {
    name: "BurnerLoansPayout_InvalidCore",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "core",
      },
    ],
  },
  {
    name: "BurnerLoansPayout_InvalidRecipient",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "recipient",
      },
    ],
  },
  {
    name: "BurnerLoansRiskTimelock_InvalidRisk",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "risk",
      },
    ],
  },
  {
    name: "BurnerLoansRiskTimelock_NotController",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansRiskTimelock_SubActionCallFailed",
    type: "error",
    inputs: [
      {
        type: "bytes4",
        name: "selector",
      },
    ],
  },
  {
    name: "BurnerLoansRisk_InvalidCore",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "core",
      },
    ],
  },
  {
    name: "BurnerLoansRisk_InvalidMarket",
    type: "error",
    inputs: [
      {
        type: "uint32",
        name: "marketId",
      },
    ],
  },
  {
    name: "BurnerLoansRisk_InvalidOhm",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "token",
      },
    ],
  },
  {
    name: "BurnerLoansRisk_InvalidReferralFeeBps",
    type: "error",
    inputs: [
      {
        type: "uint16",
        name: "bps",
      },
    ],
  },
  {
    name: "BurnerLoansRisk_ReferrerNotAllowed",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "referrer",
      },
    ],
  },
  {
    name: "BurnerLoansYieldClaimer_InvalidAssetIndex",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "index",
      },
      {
        type: "uint256",
        name: "assetCount",
      },
    ],
  },
  {
    name: "BurnerLoansYieldClaimer_InvalidCore",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "core",
      },
    ],
  },
  {
    name: "BurnerLoansYieldClaimer_InvalidExecutionGasLimit",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansYieldClaimer_InvalidGasReserve",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansYieldClaimer_InvalidMinimumGasToAttempt",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoansYieldClaimer_OnlySelf",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoans_AssetAlreadyConfigured",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
    ],
  },
  {
    name: "BurnerLoans_AssetDebtCapExceeded",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
      {
        type: "uint256",
        name: "requestedDebtOhm",
      },
      {
        type: "uint256",
        name: "availableDebtOhm",
      },
    ],
  },
  {
    name: "BurnerLoans_AssetNotRegisteredInDepositManager",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "asset_",
      },
      {
        type: "address",
        name: "depositManager_",
      },
    ],
  },
  {
    name: "BurnerLoans_DuplicateBorrower",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "borrower",
      },
    ],
  },
  {
    name: "BurnerLoans_ExtensionMaturityNotFuture",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "requested",
      },
      {
        type: "uint256",
        name: "currentTimestamp",
      },
    ],
  },
  {
    name: "BurnerLoans_FeeExceedsMax",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "fee",
      },
      {
        type: "uint256",
        name: "maxFee",
      },
    ],
  },
  {
    name: "BurnerLoans_IncompatibleMarketConfig",
    type: "error",
    inputs: [
      {
        type: "uint32",
        name: "marketId",
      },
      {
        type: "bytes16",
        name: "configId",
      },
    ],
  },
  {
    name: "BurnerLoans_InsufficientCollateral",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "requested",
      },
      {
        type: "uint256",
        name: "available",
      },
    ],
  },
  {
    name: "BurnerLoans_InsufficientPendingPayout",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "token",
      },
      {
        type: "uint256",
        name: "requested",
      },
      {
        type: "uint256",
        name: "available",
      },
    ],
  },
  {
    name: "BurnerLoans_InvalidAsset",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "token",
      },
    ],
  },
  {
    name: "BurnerLoans_InvalidBackingOracle",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "backingOracle",
      },
    ],
  },
  {
    name: "BurnerLoans_InvalidBatch",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoans_InvalidBps",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "bps",
      },
    ],
  },
  {
    name: "BurnerLoans_InvalidCap",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoans_InvalidCollateralAsset",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
    ],
  },
  {
    name: "BurnerLoans_InvalidEnablerData",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoans_InvalidFeeConfig",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoans_InvalidMarketConfigData",
    type: "error",
    inputs: [
      {
        type: "uint32",
        name: "marketId",
      },
      {
        type: "uint256",
        name: "length",
      },
    ],
  },
  {
    name: "BurnerLoans_InvalidModuleVersion",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoans_InvalidParam",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoans_InvalidPrice",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoans_InvalidPriceCache",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "priceCache",
      },
    ],
  },
  {
    name: "BurnerLoans_InvalidRecipient",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "recipient",
      },
    ],
  },
  {
    name: "BurnerLoans_InvalidRescueDestination",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "destination",
      },
    ],
  },
  {
    name: "BurnerLoans_InvalidRevenueDistributor",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "distributor",
      },
    ],
  },
  {
    name: "BurnerLoans_MaturityHorizonExceeded",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "requested",
      },
      {
        type: "uint256",
        name: "maximum",
      },
    ],
  },
  {
    name: "BurnerLoans_NoCollateral",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoans_PolicyNotActive",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "policy",
      },
    ],
  },
  {
    name: "BurnerLoans_PositionExpired",
    type: "error",
    inputs: [
      {
        type: "uint48",
        name: "maturity",
      },
    ],
  },
  {
    name: "BurnerLoans_PositionNotLiquidatable",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "borrower",
      },
    ],
  },
  {
    name: "BurnerLoans_PriceSnapshotUnavailable",
    type: "error",
    inputs: [
      {
        type: "bytes",
        name: "reason",
      },
    ],
  },
  {
    name: "BurnerLoans_RepayExceedsDebt",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "requested",
      },
      {
        type: "uint256",
        name: "debt",
      },
    ],
  },
  {
    name: "BurnerLoans_RevenueDistributorRequired",
    type: "error",
    inputs: [],
  },
  {
    name: "BurnerLoans_SameBlockRepay",
    type: "error",
    inputs: [
      {
        type: "uint48",
        name: "borrowBlock",
      },
    ],
  },
  {
    name: "BurnerLoans_UnchangedAddress",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "candidate",
      },
    ],
  },
  {
    name: "BurnerLoans_UnhealthyFinalPosition",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "healthFactor",
      },
    ],
  },
  {
    name: "BurnerLoans_UnhealthyPosition",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "healthFactor",
      },
    ],
  },
  {
    name: "BurnerLoans_ZeroAddress",
    type: "error",
    inputs: [],
  },
  {
    name: "ConfigOperator_Unauthorized",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "caller_",
      },
    ],
  },
  {
    name: "ConfigOperator_Unchanged",
    type: "error",
    inputs: [],
  },
  {
    name: "DepositManagerConfigTimelock_InvalidData",
    type: "error",
    inputs: [],
  },
  {
    name: "DepositManagerConfigTimelock_InvalidDepositManager",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "depositManager",
      },
    ],
  },
  {
    name: "DepositManagerConfigTimelock_InvalidModuleVersion",
    type: "error",
    inputs: [],
  },
  {
    name: "DepositManagerConfigTimelock_PolicyInactive",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "policy",
      },
    ],
  },
  {
    name: "DepositManagerConfigTimelock_ZeroAddress",
    type: "error",
    inputs: [],
  },
  {
    name: "DepositManager_AssetPeriodDisabled",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
      {
        type: "uint8",
        name: "depositPeriod",
      },
      {
        type: "address",
        name: "operator",
      },
    ],
  },
  {
    name: "DepositManager_AssetPeriodEnabled",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
      {
        type: "uint8",
        name: "depositPeriod",
      },
      {
        type: "address",
        name: "operator",
      },
    ],
  },
  {
    name: "DepositManager_AssetPeriodExists",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
      {
        type: "uint8",
        name: "depositPeriod",
      },
      {
        type: "address",
        name: "operator",
      },
    ],
  },
  {
    name: "DepositManager_BorrowedAmountExceeded",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
      {
        type: "address",
        name: "operator",
      },
      {
        type: "uint256",
        name: "amount",
      },
      {
        type: "uint256",
        name: "borrowed",
      },
    ],
  },
  {
    name: "DepositManager_BorrowingLimitExceeded",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
      {
        type: "address",
        name: "operator",
      },
      {
        type: "uint256",
        name: "requested",
      },
      {
        type: "uint256",
        name: "available",
      },
    ],
  },
  {
    name: "DepositManager_CannotRescueAsset",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "token",
      },
    ],
  },
  {
    name: "DepositManager_DepositOperatorRoleNotHeld",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "operator",
      },
    ],
  },
  {
    name: "DepositManager_Insolvent",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
      {
        type: "uint256",
        name: "requiredAssets",
      },
      {
        type: "uint256",
        name: "depositedSharesInAssets",
      },
      {
        type: "uint256",
        name: "borrowedAmount",
      },
    ],
  },
  {
    name: "DepositManager_InvalidAssetPeriod",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "asset",
      },
      {
        type: "uint8",
        name: "depositPeriod",
      },
      {
        type: "address",
        name: "operator",
      },
    ],
  },
  {
    name: "DepositManager_InvalidData",
    type: "error",
    inputs: [],
  },
  {
    name: "DepositManager_InvalidParams",
    type: "error",
    inputs: [
      {
        type: "string",
        name: "reason",
      },
    ],
  },
  {
    name: "DepositManager_InvalidRecipient",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "recipient",
      },
    ],
  },
  {
    name: "DepositManager_OperatorNameInUse",
    type: "error",
    inputs: [
      {
        type: "string",
        name: "name",
      },
    ],
  },
  {
    name: "DepositManager_OperatorNameInvalid",
    type: "error",
    inputs: [],
  },
  {
    name: "DepositManager_OperatorNameNotSet",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "operator",
      },
    ],
  },
  {
    name: "DepositManager_OperatorNameSet",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "operator",
      },
    ],
  },
  {
    name: "DepositManager_OutOfBounds",
    type: "error",
    inputs: [],
  },
  {
    name: "DepositManager_PolicyInactive",
    type: "error",
    inputs: [],
  },
  {
    name: "DepositManager_ZeroAddress",
    type: "error",
    inputs: [],
  },
  {
    name: "DepositManager_ZeroOutput",
    type: "error",
    inputs: [],
  },
  {
    name: "FLOAN_ActiveBorrowerIndexOutOfBounds",
    type: "error",
    inputs: [],
  },
  {
    name: "FLOAN_InvalidAmount",
    type: "error",
    inputs: [],
  },
  {
    name: "FLOAN_InvalidConfig",
    type: "error",
    inputs: [],
  },
  {
    name: "FLOAN_InvalidMarket",
    type: "error",
    inputs: [
      {
        type: "uint32",
        name: "marketId",
      },
    ],
  },
  {
    name: "FLOAN_InvalidMaturity",
    type: "error",
    inputs: [
      {
        type: "uint48",
        name: "expected",
      },
      {
        type: "uint48",
        name: "actual",
      },
    ],
  },
  {
    name: "FLOAN_InvalidPosition",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "positionId",
      },
    ],
  },
  {
    name: "FLOAN_MaturityHorizonExceeded",
    type: "error",
    inputs: [
      {
        type: "uint48",
        name: "requested",
      },
      {
        type: "uint48",
        name: "maximum",
      },
    ],
  },
  {
    name: "FLOAN_NotFacility",
    type: "error",
    inputs: [
      {
        type: "uint32",
        name: "marketId",
      },
      {
        type: "address",
        name: "caller",
      },
    ],
  },
  {
    name: "FLOAN_NotManager",
    type: "error",
    inputs: [
      {
        type: "uint32",
        name: "marketId",
      },
      {
        type: "address",
        name: "caller",
      },
    ],
  },
  {
    name: "FLOAN_OriginationsDisabled",
    type: "error",
    inputs: [
      {
        type: "uint32",
        name: "marketId",
      },
    ],
  },
  {
    name: "FLOAN_PrincipalCapExceeded",
    type: "error",
    inputs: [
      {
        type: "uint32",
        name: "marketId",
      },
      {
        type: "uint128",
        name: "principalCap",
      },
    ],
  },
  {
    name: "FLOAN_ZeroAddress",
    type: "error",
    inputs: [],
  },
  {
    name: "IConfigTimelockBatchQueue_ConfigDestinationChanged",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "actionId",
      },
      {
        type: "uint256",
        name: "index",
      },
      {
        type: "address",
        name: "expectedDestination",
      },
      {
        type: "address",
        name: "currentDestination",
      },
    ],
  },
  {
    name: "IConfigTimelockBatchQueue_ConfigDestinationZero",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "actionId",
      },
      {
        type: "uint256",
        name: "index",
      },
    ],
  },
  {
    name: "IConfigTimelockBatchQueue_ConfigKeyOwnershipInvalid",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "actionId",
      },
      {
        type: "uint256",
        name: "index",
      },
      {
        type: "bytes32",
        name: "key",
      },
      {
        type: "uint64",
        name: "pendingActionId",
      },
    ],
  },
  {
    name: "IConfigTimelockBatchQueue_ConfigKeyPending",
    type: "error",
    inputs: [
      {
        type: "bytes32",
        name: "key",
      },
      {
        type: "uint64",
        name: "pendingActionId",
      },
    ],
  },
  {
    name: "IConfigTimelockBatchQueue_ConfigKeyZero",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "actionId",
      },
      {
        type: "uint256",
        name: "index",
      },
      {
        type: "uint256",
        name: "configStateIndex",
      },
    ],
  },
  {
    name: "IConfigTimelockBatchQueue_ConfigKeysEmpty",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "actionId",
      },
      {
        type: "uint256",
        name: "index",
      },
    ],
  },
  {
    name: "IConfigTimelockBatchQueue_ConfigKeysTooMany",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "length",
      },
      {
        type: "uint256",
        name: "maximum",
      },
    ],
  },
  {
    name: "IConfigTimelockBatchQueue_ConfigStateChanged",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "actionId",
      },
      {
        type: "uint256",
        name: "index",
      },
      {
        type: "bytes32",
        name: "key",
      },
      {
        type: "bytes32",
        name: "expectedStateHash",
      },
      {
        type: "bytes32",
        name: "currentStateHash",
      },
    ],
  },
  {
    name: "IConfigTimelockBatchQueue_ConfigStateIndexOutOfBounds",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "actionId",
      },
      {
        type: "uint256",
        name: "index",
      },
      {
        type: "uint256",
        name: "configStateIndex",
      },
      {
        type: "uint256",
        name: "length",
      },
    ],
  },
  {
    name: "ITimelockBatchQueue_ActionAlreadyExecuted",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "actionId",
      },
    ],
  },
  {
    name: "ITimelockBatchQueue_ActionCancelled",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "actionId",
      },
    ],
  },
  {
    name: "ITimelockBatchQueue_ActionExpired",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "actionId",
      },
      {
        type: "uint48",
        name: "expiresAt",
      },
    ],
  },
  {
    name: "ITimelockBatchQueue_ActionInvalid",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "target",
      },
      {
        type: "bytes4",
        name: "selector",
      },
    ],
  },
  {
    name: "ITimelockBatchQueue_ActionNotFound",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "actionId",
      },
    ],
  },
  {
    name: "ITimelockBatchQueue_ActionNotReady",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "actionId",
      },
      {
        type: "uint48",
        name: "executableAt",
      },
    ],
  },
  {
    name: "ITimelockBatchQueue_BatchEmpty",
    type: "error",
    inputs: [],
  },
  {
    name: "ITimelockBatchQueue_BatchTooLarge",
    type: "error",
    inputs: [
      {
        type: "uint256",
        name: "length",
      },
      {
        type: "uint256",
        name: "maximum",
      },
    ],
  },
  {
    name: "ITimelockBatchQueue_SubActionIndexOutOfBounds",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "actionId",
      },
      {
        type: "uint256",
        name: "index",
      },
      {
        type: "uint256",
        name: "length",
      },
    ],
  },
  {
    name: "ITimelockBatchQueue_TimelockDelayInvalid",
    type: "error",
    inputs: [
      {
        type: "uint48",
        name: "delay",
      },
      {
        type: "uint48",
        name: "minimum",
      },
      {
        type: "uint48",
        name: "maximum",
      },
    ],
  },
  {
    name: "ITimelockQueue_ActionAlreadyExecuted",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "actionId",
      },
    ],
  },
  {
    name: "ITimelockQueue_ActionCancelled",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "actionId",
      },
    ],
  },
  {
    name: "ITimelockQueue_ActionExpired",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "actionId",
      },
      {
        type: "uint48",
        name: "expiresAt",
      },
    ],
  },
  {
    name: "ITimelockQueue_ActionInvalid",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "target",
      },
      {
        type: "bytes4",
        name: "selector",
      },
    ],
  },
  {
    name: "ITimelockQueue_ActionNotFound",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "actionId",
      },
    ],
  },
  {
    name: "ITimelockQueue_ActionNotReady",
    type: "error",
    inputs: [
      {
        type: "uint64",
        name: "actionId",
      },
      {
        type: "uint48",
        name: "executableAt",
      },
    ],
  },
  {
    name: "ITimelockQueue_TimelockDelayInvalid",
    type: "error",
    inputs: [
      {
        type: "uint48",
        name: "delay",
      },
      {
        type: "uint48",
        name: "minimum",
      },
      {
        type: "uint48",
        name: "maximum",
      },
    ],
  },
  {
    name: "LoanMath_UnsupportedDecimals",
    type: "error",
    inputs: [
      {
        type: "uint8",
        name: "decimals",
      },
    ],
  },
  {
    name: "NotAuthorised",
    type: "error",
    inputs: [],
  },
  {
    name: "NotDisabled",
    type: "error",
    inputs: [],
  },
  {
    name: "NotEnabled",
    type: "error",
    inputs: [],
  },
  {
    name: "OperatorAuth_EpochExhausted",
    type: "error",
    inputs: [],
  },
  {
    name: "OperatorAuth_ExpiredGrant",
    type: "error",
    inputs: [
      {
        type: "uint48",
        name: "deadline",
      },
    ],
  },
  {
    name: "OperatorAuth_InvalidAction",
    type: "error",
    inputs: [
      {
        type: "uint8",
        name: "action",
      },
    ],
  },
  {
    name: "OperatorAuth_InvalidActions",
    type: "error",
    inputs: [
      {
        type: "uint8",
        name: "actions",
      },
    ],
  },
  {
    name: "OperatorAuth_InvalidContext",
    type: "error",
    inputs: [],
  },
  {
    name: "OperatorAuth_InvalidEpoch",
    type: "error",
    inputs: [],
  },
  {
    name: "OperatorAuth_InvalidIdentity",
    type: "error",
    inputs: [],
  },
  {
    name: "OperatorAuth_InvalidSignature",
    type: "error",
    inputs: [],
  },
  {
    name: "OperatorAuth_SelfGrant",
    type: "error",
    inputs: [],
  },
  {
    name: "OperatorAuth_UnsupportedSignatureData",
    type: "error",
    inputs: [],
  },
  {
    name: "SafeERC20Exact_InexactTransferFrom",
    type: "error",
    inputs: [
      {
        type: "address",
        name: "token",
      },
      {
        type: "address",
        name: "recipient",
      },
      {
        type: "uint256",
        name: "expectedAmount",
      },
      {
        type: "uint256",
        name: "receivedAmount",
      },
    ],
  },
] as const;
