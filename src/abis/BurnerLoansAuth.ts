// Generated from olympus-v3 feat/burner-loans-sepolia (PR #380) forge output.
// Only the members the frontend calls, plus custom errors for revert decoding.
export default [
  {
    type: "function",
    name: "DOMAIN_SEPARATOR",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "bytes32",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "accountEpochs",
    inputs: [
      {
        name: "",
        type: "address",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "approveGrant",
    inputs: [
      {
        name: "grant_",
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
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "authorizationContext",
    inputs: [
      {
        name: "account_",
        type: "address",
      },
      {
        name: "operator_",
        type: "address",
      },
    ],
    outputs: [
      {
        name: "",
        type: "bytes32",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "cancelAllGrants",
    inputs: [],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "cancelGrant",
    inputs: [
      {
        name: "operator_",
        type: "address",
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "getGrant",
    inputs: [
      {
        name: "account_",
        type: "address",
      },
      {
        name: "operator_",
        type: "address",
      },
    ],
    outputs: [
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
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "grantDigest",
    inputs: [
      {
        name: "grant_",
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
        name: "signatureData_",
        type: "bytes",
      },
    ],
    outputs: [
      {
        name: "digest",
        type: "bytes32",
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "pairEpochs",
    inputs: [
      {
        name: "",
        type: "address",
      },
      {
        name: "",
        type: "address",
      },
    ],
    outputs: [
      {
        name: "",
        type: "uint256",
      },
    ],
    stateMutability: "view",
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
] as const;
