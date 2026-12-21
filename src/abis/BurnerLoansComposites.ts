// Generated from olympus-v3 feat/burner-loans-sepolia (PR #380) forge output.
// Only the members the frontend calls, plus custom errors for revert decoding.
export default [
  {
    type: "function",
    name: "execute",
    inputs: [
      {
        name: "funding_",
        type: "tuple[]",
        components: [
          {
            name: "token",
            type: "address",
          },
          {
            name: "amount",
            type: "uint256",
          },
        ],
      },
      {
        name: "operations_",
        type: "tuple[]",
        components: [
          {
            name: "kind",
            type: "uint8",
          },
          {
            name: "data",
            type: "bytes",
          },
        ],
      },
      {
        name: "outputs_",
        type: "tuple[]",
        components: [
          {
            name: "token",
            type: "address",
          },
          {
            name: "minReturned",
            type: "uint256",
          },
        ],
      },
      {
        name: "flash_",
        type: "tuple",
        components: [
          {
            name: "amount",
            type: "uint256",
          },
          {
            name: "maxFee",
            type: "uint256",
          },
        ],
      },
      {
        name: "deadline_",
        type: "uint48",
      },
    ],
    outputs: [
      {
        name: "results",
        type: "bytes[]",
      },
    ],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "executeWithGrant",
    inputs: [
      {
        name: "funding_",
        type: "tuple[]",
        components: [
          {
            name: "token",
            type: "address",
          },
          {
            name: "amount",
            type: "uint256",
          },
        ],
      },
      {
        name: "operations_",
        type: "tuple[]",
        components: [
          {
            name: "kind",
            type: "uint8",
          },
          {
            name: "data",
            type: "bytes",
          },
        ],
      },
      {
        name: "outputs_",
        type: "tuple[]",
        components: [
          {
            name: "token",
            type: "address",
          },
          {
            name: "minReturned",
            type: "uint256",
          },
        ],
      },
      {
        name: "flash_",
        type: "tuple",
        components: [
          {
            name: "amount",
            type: "uint256",
          },
          {
            name: "maxFee",
            type: "uint256",
          },
        ],
      },
      {
        name: "deadline_",
        type: "uint48",
      },
      {
        name: "signedGrant_",
        type: "tuple",
        components: [
          {
            name: "grant",
            type: "tuple",
            components: [
              {
                name: "account",
                type: "address",
              },
              {
                name: "operator",
                type: "address",
              },
              {
                name: "accountEpoch",
                type: "uint256",
              },
              {
                name: "pairEpoch",
                type: "uint256",
              },
              {
                name: "deadline",
                type: "uint48",
              },
              {
                name: "multiple",
                type: "bool",
              },
              {
                name: "actions",
                type: "uint8",
              },
              {
                name: "context",
                type: "bytes32",
              },
              {
                name: "permissions",
                type: "bytes",
              },
            ],
          },
          {
            name: "signatureData",
            type: "bytes",
          },
          {
            name: "signature",
            type: "bytes",
          },
        ],
      },
    ],
    outputs: [
      {
        name: "results",
        type: "bytes[]",
      },
    ],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "isEnabled",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "bool",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "event",
    name: "OperationExecuted",
    inputs: [
      {
        name: "account",
        type: "address",
        indexed: true,
      },
      {
        name: "index",
        type: "uint256",
        indexed: true,
      },
      {
        name: "kind",
        type: "uint8",
        indexed: false,
      },
      {
        name: "result",
        type: "bytes",
        indexed: false,
      },
    ],
    anonymous: false,
  },
  {
    type: "error",
    name: "BurnerLoansComposites_AuthorityChanged",
    inputs: [],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_BatchExpired",
    inputs: [
      {
        name: "deadline",
        type: "uint48",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_DuplicateFunding",
    inputs: [
      {
        name: "token",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_DuplicateOutput",
    inputs: [
      {
        name: "token",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_EmptyOperations",
    inputs: [],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_ExchangeInputLimitExceeded",
    inputs: [
      {
        name: "token",
        type: "address",
      },
      {
        name: "maximum",
        type: "uint256",
      },
      {
        name: "actual",
        type: "uint256",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_FlashFeeTooHigh",
    inputs: [
      {
        name: "maximum",
        type: "uint256",
      },
      {
        name: "actual",
        type: "uint256",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_FlashRepaymentOverflow",
    inputs: [],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_IncompleteFlashLoan",
    inputs: [],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_InexactExchangeInput",
    inputs: [
      {
        name: "token",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_InexactFlashReceipt",
    inputs: [],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_InexactFlashRepayment",
    inputs: [],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_InsufficientFunds",
    inputs: [
      {
        name: "token",
        type: "address",
      },
      {
        name: "requested",
        type: "uint256",
      },
      {
        name: "available",
        type: "uint256",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_InsufficientOutput",
    inputs: [
      {
        name: "minimum",
        type: "uint256",
      },
      {
        name: "actual",
        type: "uint256",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_InsufficientReturn",
    inputs: [
      {
        name: "token",
        type: "address",
      },
      {
        name: "minimum",
        type: "uint256",
      },
      {
        name: "actual",
        type: "uint256",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_InvalidDependency",
    inputs: [
      {
        name: "dependency",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_InvalidEnablerData",
    inputs: [],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_InvalidExchangeAmount",
    inputs: [],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_InvalidExchangePair",
    inputs: [
      {
        name: "tokenIn",
        type: "address",
      },
      {
        name: "tokenOut",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_InvalidFlashAmount",
    inputs: [
      {
        name: "amount",
        type: "uint256",
      },
      {
        name: "capacity",
        type: "uint256",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_InvalidFlashCallback",
    inputs: [],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_InvalidGrant",
    inputs: [],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_InvalidRepaymentTarget",
    inputs: [],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_InvalidToken",
    inputs: [
      {
        name: "token",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_ProtectedBalance",
    inputs: [
      {
        name: "token",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_UnexpectedOutput",
    inputs: [
      {
        name: "expected",
        type: "address",
      },
      {
        name: "actual",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_UnsettledBalance",
    inputs: [
      {
        name: "token",
        type: "address",
      },
      {
        name: "amount",
        type: "uint256",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansComposites_UnsupportedOperation",
    inputs: [
      {
        name: "kind",
        type: "uint8",
      },
    ],
  },
  {
    type: "error",
    name: "NotDisabled",
    inputs: [],
  },
  {
    type: "error",
    name: "NotEnabled",
    inputs: [],
  },
  {
    type: "error",
    name: "OwnableInvalidOwner",
    inputs: [
      {
        name: "owner",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "OwnableUnauthorizedAccount",
    inputs: [
      {
        name: "account",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "ReentrancyGuardReentrantCall",
    inputs: [],
  },
  {
    type: "error",
    name: "SafeERC20Exact_InexactTransferFrom",
    inputs: [
      {
        name: "token",
        type: "address",
      },
      {
        name: "recipient",
        type: "address",
      },
      {
        name: "expectedAmount",
        type: "uint256",
      },
      {
        name: "receivedAmount",
        type: "uint256",
      },
    ],
  },
  {
    type: "error",
    name: "SafeERC20FailedOperation",
    inputs: [
      {
        name: "token",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansAction_InvalidCore",
    inputs: [
      {
        name: "core",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansAuth_AssetMismatch",
    inputs: [
      {
        name: "expected",
        type: "address",
      },
      {
        name: "actual",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansAuth_InvalidAsset",
    inputs: [
      {
        name: "asset",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansAuth_InvalidCore",
    inputs: [
      {
        name: "core",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansAuth_InvalidKernel",
    inputs: [
      {
        name: "kernel",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "BurnerLoansAuth_InvalidPermissions",
    inputs: [],
  },
  {
    type: "error",
    name: "BurnerLoansAuth_NotSelected",
    inputs: [],
  },
  {
    type: "error",
    name: "BurnerLoansAuth_RecipientMismatch",
    inputs: [
      {
        name: "expected",
        type: "address",
      },
      {
        name: "actual",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "OperatorAuth_EpochExhausted",
    inputs: [],
  },
  {
    type: "error",
    name: "OperatorAuth_ExpiredGrant",
    inputs: [
      {
        name: "deadline",
        type: "uint48",
      },
    ],
  },
  {
    type: "error",
    name: "OperatorAuth_InvalidAction",
    inputs: [
      {
        name: "action",
        type: "uint8",
      },
    ],
  },
  {
    type: "error",
    name: "OperatorAuth_InvalidActions",
    inputs: [
      {
        name: "actions",
        type: "uint8",
      },
    ],
  },
  {
    type: "error",
    name: "OperatorAuth_InvalidContext",
    inputs: [],
  },
  {
    type: "error",
    name: "OperatorAuth_InvalidEpoch",
    inputs: [],
  },
  {
    type: "error",
    name: "OperatorAuth_InvalidIdentity",
    inputs: [],
  },
  {
    type: "error",
    name: "OperatorAuth_InvalidSignature",
    inputs: [],
  },
  {
    type: "error",
    name: "OperatorAuth_SelfGrant",
    inputs: [],
  },
  {
    type: "error",
    name: "OperatorAuth_UnsupportedSignatureData",
    inputs: [],
  },
  {
    type: "error",
    name: "PolicyDependency_InvalidDependency",
    inputs: [
      {
        name: "dependency",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "PolicyDependency_KernelMismatch",
    inputs: [
      {
        name: "dependency",
        type: "address",
      },
      {
        name: "expectedKernel",
        type: "address",
      },
      {
        name: "reportedKernel",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "PolicyDependency_NotActive",
    inputs: [
      {
        name: "dependency",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "DeadlineExpired",
    inputs: [
      {
        name: "deadline",
        type: "uint256",
      },
    ],
  },
  {
    type: "error",
    name: "InputLimitExceeded",
    inputs: [
      {
        name: "maximum",
        type: "uint256",
      },
      {
        name: "actual",
        type: "uint256",
      },
    ],
  },
  {
    type: "error",
    name: "InsufficientOutput",
    inputs: [
      {
        name: "minimum",
        type: "uint256",
      },
      {
        name: "actual",
        type: "uint256",
      },
    ],
  },
  {
    type: "error",
    name: "InvalidAmount",
    inputs: [],
  },
  {
    type: "error",
    name: "InvalidRoute",
    inputs: [],
  },
  {
    type: "error",
    name: "InvalidRouter",
    inputs: [
      {
        name: "router",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "InvalidTokenPair",
    inputs: [
      {
        name: "tokenIn",
        type: "address",
      },
      {
        name: "tokenOut",
        type: "address",
      },
    ],
  },
  {
    type: "error",
    name: "UnsettledBalance",
    inputs: [
      {
        name: "token",
        type: "address",
      },
    ],
  },
] as const;
