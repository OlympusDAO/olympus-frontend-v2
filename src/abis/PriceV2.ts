export default [
  {
    name: "getPriceIn",
    type: "function",
    stateMutability: "view",
    inputs: [
      {
        type: "address",
        name: "asset_",
      },
      {
        type: "address",
        name: "base_",
      },
    ],
    outputs: [
      {
        type: "uint256",
      },
    ],
  },
] as const;
