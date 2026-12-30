import type { Address } from "viem";

export type ChainId = number;

import {
  mainnet,
  arbitrum,
  polygon,
  optimism,
  avalanche,
  boba,
  fantom,
  base,
  berachain,
  robinhood,
  sepolia,
  baseSepolia,
} from "@/lib/chains";

/**
 * Registry of all known contract names.
 * Add new contracts here as the app grows.
 */
export enum ContractName {
  // Core
  OHM = "OHM",
  SOHM = "SOHM",
  GOHM = "GOHM",
  STAKING = "STAKING",
  WSOHM = "WSOHM",
  V1_OHM = "V1_OHM",
  V1_SOHM = "V1_SOHM",
  OHM_V1_MIGRATOR = "OHM_V1_MIGRATOR",
  STAKING_V1 = "STAKING_V1",

  // Cooler
  COOLER_CLEARING_HOUSE_V3 = "COOLER_CLEARING_HOUSE_V3",
  COOLER_V2_MONOCOOLER = "COOLER_V2_MONOCOOLER",
  COOLER_V2_COMPOSITES = "COOLER_V2_COMPOSITES",
  COOLER_V2_MIGRATOR = "COOLER_V2_MIGRATOR",
  COOLER_CLEARING_HOUSE_V1 = "COOLER_CLEARING_HOUSE_V1",
  COOLER_CLEARING_HOUSE_V2 = "COOLER_CLEARING_HOUSE_V2",
  COOLER_FACTORY_V1 = "COOLER_FACTORY_V1",
  COOLER_FACTORY_V2 = "COOLER_FACTORY_V2",

  // Convertible Deposits
  CONVERTIBLE_DEPOSIT_FACILITY = "CONVERTIBLE_DEPOSIT_FACILITY",
  CONVERTIBLE_DEPOSIT_AUCTIONEER = "CONVERTIBLE_DEPOSIT_AUCTIONEER",
  CONVERTIBLE_DEPOSIT_POSITION_MANAGER = "CONVERTIBLE_DEPOSIT_POSITION_MANAGER",
  RECEIPT_TOKEN_MANAGER = "RECEIPT_TOKEN_MANAGER",
  DEPOSIT_REDEMPTION_VAULT = "DEPOSIT_REDEMPTION_VAULT",
  LIMIT_ORDERS = "LIMIT_ORDERS",
  PRICE = "PRICE",
  EMISSION_MANAGER = "EMISSION_MANAGER",

  // Burner Loans
  BURNER_LOANS_CORE = "BURNER_LOANS_CORE",
  BURNER_LOANS_COLLATERAL = "BURNER_LOANS_COLLATERAL",
  BURNER_LOANS_DEBT = "BURNER_LOANS_DEBT",
  BURNER_LOANS_LENS = "BURNER_LOANS_LENS",
  BURNER_LOANS_CONFIG = "BURNER_LOANS_CONFIG",
  BURNER_LOANS_INVENTORY = "BURNER_LOANS_INVENTORY",
  BURNER_LOANS_RISK = "BURNER_LOANS_RISK",
  BURNER_LOANS_COMPOSITES = "BURNER_LOANS_COMPOSITES",
  BURNER_LOANS_AUTH = "BURNER_LOANS_AUTH",

  // Governance
  GOVERNOR_BRAVO = "GOVERNOR_BRAVO",

  // Treasury
  DAO_TREASURY = "DAO_TREASURY",
  SUSDS = "SUSDS",

  // Bridge
  CROSS_CHAIN_BRIDGE = "CROSS_CHAIN_BRIDGE",
  CCIP_BRIDGE = "CCIP_BRIDGE",
  CCIP_TOKEN_POOL = "CCIP_TOKEN_POOL",
  CCIP_TOKEN_ADMIN_REGISTRY = "CCIP_TOKEN_ADMIN_REGISTRY",
}

type ContractAddresses = {
  [K in ContractName]: Partial<Record<number, Address>>;
};

/**
 * Contract addresses by chain.
 * When adding a new contract, add it to the ContractName enum and this map.
 */
export const CONTRACTS: ContractAddresses = {
  // ── Core ──────────────────────────────────────────────
  [ContractName.OHM]: {
    [mainnet.id]: "0x64aa3364f17a4d01c6f1751fd97c2bd3d7e7f1d5",
    [arbitrum.id]: "0xf0cb2dc0db5e6c66B9a70Ac27B06b878da017028",
    [base.id]: "0x060cb087a9730E13aa191f31A6d86bFF8DfcdCC0",
    [berachain.id]: "0x18878df23e2a36f81e820e4b47b4a40576d3159c",
    [sepolia.id]: "0x784cA0C006b8651BAB183829A99fA46BeCe50dBc",
  },
  [ContractName.SOHM]: {
    [mainnet.id]: "0x04906695D6D12CF5459975d7C3C03356E4Ccd460",
    [sepolia.id]: "0x7aEe38DbB5465a05EE809d00d1C34dB76F8c5B72",
  },
  [ContractName.GOHM]: {
    [mainnet.id]: "0x0ab87046fBb341D058F17CBC4c1133F25a20a52f",
    [arbitrum.id]: "0x8D9bA570D6cb60C7e3e0F31343Efe75AB8E65FB1",
    [avalanche.id]: "0x321e7092a180bb43555132ec53aaa65a5bf84251",
    [polygon.id]: "0xd8cA34fd379d9ca3C6Ee3b3905678320F5b45195",
    [fantom.id]: "0x91fa20244fb509e8289ca630e5db3e9166233fdc",
    [optimism.id]: "0x0b5740c6b4a97f90eF2F0220651Cca420B868FfB",
    [boba.id]: "0xd22C0a4Af486C7FA08e282E9eB5f30F9AaA62C95",
    [sepolia.id]: "0x0f7F33f915B29476ca2b2606C8A3e06A5FC7e896",
  },
  [ContractName.STAKING]: {
    [mainnet.id]: "0xB63cac384247597756545b500253ff8E607a8020",
    [sepolia.id]: "0xbC2778f2F24864D35D806AA968A1DB445988A5E9",
  },
  [ContractName.WSOHM]: {
    [mainnet.id]: "0xCa76543Cf381ebBB277bE79574059e32108e3E65",
    [arbitrum.id]: "0x739ca6D71365a08f584c8FC4e1029021FcefBD18",
    [avalanche.id]: "0x8CD309e14575203535EF120b5b0Ab4DDeD0C2073",
  },
  [ContractName.V1_OHM]: {
    // Canonical OHM v1 ERC20 (matches TOKENS.V1_OHM in tokens.ts).
    [mainnet.id]: "0x383518188c0c6d7730d91b2c03a03c837814a899",
  },
  [ContractName.V1_SOHM]: {
    [mainnet.id]: "0x04F2694C8fcee23e8Fd0dfEA1d4f5Bb8c352111F",
  },
  [ContractName.OHM_V1_MIGRATOR]: {
    [mainnet.id]: "0x5131654eFCd63f7b797e00118792e0d0dD90B8B0",
  },
  // Legacy Olympus v1 staking — used to unstake sOHM v1 back to OHM v1 before migrating.
  [ContractName.STAKING_V1]: {
    [mainnet.id]: "0xFd31c7d00Ca47653c6Ce64Af53c1571f9C36566a",
  },

  // ── Cooler ────────────────────────────────────────────
  [ContractName.COOLER_CLEARING_HOUSE_V3]: {
    [mainnet.id]: "0x1e094fE00E13Fd06D64EeA4FB3cD912893606fE0",
  },
  [ContractName.COOLER_V2_MONOCOOLER]: {
    [mainnet.id]: "0xdb591Ea2e5Db886dA872654D58f6cc584b68e7cC",
    [sepolia.id]: "0x8bEB701EBaf8CD68B7E8f04BFA4fC7387cF711E0",
  },
  [ContractName.COOLER_V2_COMPOSITES]: {
    [mainnet.id]: "0x6593768feBF9C95aC857Fb7Ef244D5738D1C57Fd",
    [sepolia.id]: "0x992ea219636777de4b99b63bbb0b08b90a3d57da",
  },
  [ContractName.COOLER_V2_MIGRATOR]: {
    [mainnet.id]: "0xE045BD0A0d85E980AA152064C06EAe6B6aE358D2",
    [sepolia.id]: "0x70233D8F47042d3A5813026e2157B5181C608cD0",
  },
  [ContractName.COOLER_CLEARING_HOUSE_V1]: {
    [mainnet.id]: "0xD6A6E8d9e82534bD65821142fcCd91ec9cF31880",
  },
  [ContractName.COOLER_CLEARING_HOUSE_V2]: {
    [mainnet.id]: "0xE6343ad0675C9b8D3f32679ae6aDbA0766A2ab4c",
  },
  [ContractName.COOLER_FACTORY_V1]: {
    [mainnet.id]: "0x30Ce56e80aA96EbbA1E1a74bC5c0FEB5B0dB4589",
  },
  [ContractName.COOLER_FACTORY_V2]: {
    [mainnet.id]: "0x2916427F46d33fE2bF68Ee7D3C168CF57f109541",
  },

  // ── Convertible Deposits ──────────────────────────────
  [ContractName.CONVERTIBLE_DEPOSIT_FACILITY]: {
    [mainnet.id]: "0xEBDe552D851DD6Dfd3D360C596D3F4aF6e5F9678",
    [sepolia.id]: "0x0bE69702E83f06A027E6841B614f6946d1265441",
  },
  [ContractName.CONVERTIBLE_DEPOSIT_AUCTIONEER]: {
    [mainnet.id]: "0xF35193DA8C10e44aF10853Ba5a3a1a6F7529E39a",
    [sepolia.id]: "0x247f1989aDc0F63D07b91Bf645De879b9de06fbB",
  },
  [ContractName.CONVERTIBLE_DEPOSIT_POSITION_MANAGER]: {
    [mainnet.id]: "0x02331A4c97a4841084dF54d7c0eC04DD3f1A9F1c",
    [sepolia.id]: "0xEF928e9ed1083636e34230543D4ad3B6270Fa986",
  },
  [ContractName.RECEIPT_TOKEN_MANAGER]: {
    [mainnet.id]: "0xD98B5b2E4D5d6Cd554115DE19EfB7A9084BEddd1",
    [sepolia.id]: "0x95F6CfFFCbdaecB76f1cA335Ceda4247c45B45E4",
  },
  [ContractName.DEPOSIT_REDEMPTION_VAULT]: {
    [mainnet.id]: "0x20a3d8510f2e1176E8Db4CeA9883a8287a9029Db",
    [sepolia.id]: "0x93AcaDa86ad23C85e96869D46945fA6FFb7a4036",
  },
  [ContractName.LIMIT_ORDERS]: {
    [mainnet.id]: "0x7d8f82A0D5B67d5FDd1B77A899FF517818FaFc2e",
    [sepolia.id]: "0xeF64baB08c3431BbC527B063354b95D1C5b549B0",
  },
  [ContractName.PRICE]: {
    [mainnet.id]: "0xd6C4D723fdadCf0D171eF9A2a3Bfa870675b282f",
    [sepolia.id]: "0x3bD25E292dC36b674BBF1EEecaAB4565bf2eF241",
  },
  [ContractName.EMISSION_MANAGER]: {
    [mainnet.id]: "0xA61b846D5D8b757e3d541E0e4F80390E28f0B6Ff",
    [sepolia.id]: "0x84785E392BfD02F97A9b84F85d86DEc11933ef81",
  },

  // ── Burner Loans ─────────────────────────────────────
  // Sepolia from olympus-v3 PR #380 (src/scripts/env.json). Mainnet isn't deployed yet; for local
  // fork testing, set VITE_CONTRACT_OVERRIDES in a dev build (see scripts/fork-testing.md).
  [ContractName.BURNER_LOANS_CORE]: {
    [sepolia.id]: "0xAF11C130A234331a8FE249D02eA2cee0a5c29DAF",
  },
  [ContractName.BURNER_LOANS_COLLATERAL]: {
    [sepolia.id]: "0xcD613B9689659a575B09fDcE94B2D69e5cB6C6e3",
  },
  [ContractName.BURNER_LOANS_DEBT]: {
    [sepolia.id]: "0x0cC87D3a68ccE62274FD3BE70dF89f9Ae5A76655",
  },
  [ContractName.BURNER_LOANS_LENS]: {
    [sepolia.id]: "0x60Ee7722ecE45871384416A99E4D3ED726d68C60",
  },
  [ContractName.BURNER_LOANS_CONFIG]: {
    [sepolia.id]: "0x0cD26fd28bbCDa9d697912c96A24DE5b9421F81d",
  },
  [ContractName.BURNER_LOANS_INVENTORY]: {
    [sepolia.id]: "0xBEf803ea1b0a4502608fA7dCC618fff4bB985361",
  },
  [ContractName.BURNER_LOANS_RISK]: {
    [sepolia.id]: "0x6B62bAd479643b998CF41D1B0aa6568F73A18215",
  },
  [ContractName.BURNER_LOANS_COMPOSITES]: {
    [sepolia.id]: "0x38d8fc4f435c31bEFAa432A24D4FF7FED635ce9E",
  },
  [ContractName.BURNER_LOANS_AUTH]: {
    [sepolia.id]: "0xb41D0a236A8653AB1Ba2aF4ea58e857dAC6AF991",
  },

  // ── Governance ───────────────────────────────────────
  [ContractName.GOVERNOR_BRAVO]: {
    [mainnet.id]: "0x0941233c964e7d7Efeb05D253176E5E634cEFfcD",
  },

  // ── Treasury ────────────────────────────────────────
  [ContractName.DAO_TREASURY]: {
    [mainnet.id]: "0xa8687A15D4BE32CC8F0a8a7B9704a4C3993D9613",
    [sepolia.id]: "0xC48abD1431f17212379557397Dd603912174131E",
  },
  [ContractName.SUSDS]: {
    [mainnet.id]: "0xa3931d71877C0E7a3148CB7Eb4463524FEc27fbD",
    [sepolia.id]: "0x74Ca575601aa47a1aa44bD6786F3C0be36afA079",
  },

  // ── Bridge ──────────────────────────────────────────
  [ContractName.CCIP_BRIDGE]: {
    [mainnet.id]: "0xFbf6383dC3F6010d403Ecdf12DDC1311701D143D",
    [arbitrum.id]: "0xb4f620c39F3BA4a1E7aD264fEd6239B0C618DB50",
    [base.id]: "0xEBDe552D851DD6Dfd3D360C596D3F4aF6e5F9678",
    [berachain.id]: "0xF35193DA8C10e44aF10853Ba5a3a1a6F7529E39a",
    [optimism.id]: "0xcb4E21Eb404d80F3e1dB781aAd9AD6A1217fbbf2",
    [robinhood.id]: "0x5261fBA7B50aA22B19B9edF939b771D109dE991F",
    [sepolia.id]: "0xCfe75Cca2b7A9354F7c25e889b1216F977DEC6a5",
    [baseSepolia.id]: "0xD28D3910191900699558c9d8066080DF644d9DB3",
  },
  [ContractName.CCIP_TOKEN_POOL]: {
    [mainnet.id]: "0xa5588e518CE5ee0e4628C005E4edAbD5e87de3aD",
    [arbitrum.id]: "0xF35193DA8C10e44aF10853Ba5a3a1a6F7529E39a",
    [base.id]: "0x20a3d8510f2e1176E8Db4CeA9883a8287a9029Db",
    [berachain.id]: "0xEBDe552D851DD6Dfd3D360C596D3F4aF6e5F9678",
    [optimism.id]: "0xD98B5b2E4D5d6Cd554115DE19EfB7A9084BEddd1",
    [robinhood.id]: "0x5824850D8A6E46a473445a5AF214C7EbD46c5ECB",
    [sepolia.id]: "0xF166375E8Ee42565F93e244C606b8c09b9F67dbc",
    [baseSepolia.id]: "0x6577CFD3B625A6bD0b708dA1f066855C19ac8360",
  },
  [ContractName.CCIP_TOKEN_ADMIN_REGISTRY]: {
    [mainnet.id]: "0xb22764f98dD05c789929716D677382Df22C05Cb6",
    [arbitrum.id]: "0x39AE1032cF4B334a1Ed41cdD0833bdD7c7E7751E",
    [base.id]: "0x6f6C373d09C07425BaAE72317863d7F6bb731e37",
    [berachain.id]: "0x0944C3Fb1dB7D165336569221995B31cBE6c8A55",
    [optimism.id]: "0x657c42abE4CD8aa731Aec322f871B5b90cf6274F",
    [robinhood.id]: "0x1912C3cFafE8A76A32a92861d815aC2837F237Ca",
    [sepolia.id]: "0x95F29FEE11c5C55d26cCcf1DB6772DE953B37B82",
    [baseSepolia.id]: "0x736D0bBb318c1B27Ff686cd19804094E66250e17",
  },
  [ContractName.CROSS_CHAIN_BRIDGE]: {
    [mainnet.id]: "0x45e563c39cddba8699a90078f42353a57509543a",
    [arbitrum.id]: "0x20B3834091f038Ce04D8686FAC99CA44A0FB285c",
    [base.id]: "0x6CA1a916e883c7ce2BFBcF59dc70F2c1EF9dac6e",
    [berachain.id]: "0xBA42BE149e5260EbA4B82418A6306f55D532eA47",
  },
};

/**
 * Dev-only mainnet address overrides for contracts deployed on a local fork, e.g.
 * `VITE_CONTRACT_OVERRIDES='{"BURNER_LOANS_CORE":"0x…"}'`. Ignored in production builds.
 */
export function parseContractOverrides(
  raw: string | undefined,
): Partial<Record<ContractName, Address>> {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const overrides: Partial<Record<ContractName, Address>> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (key in CONTRACTS && typeof value === "string" && /^0x[0-9a-fA-F]{40}$/.test(value)) {
        overrides[key as ContractName] = value as Address;
      }
    }
    return overrides;
  } catch {
    return {};
  }
}

const DEV_MAINNET_OVERRIDES = import.meta.env.DEV
  ? parseContractOverrides(import.meta.env.VITE_CONTRACT_OVERRIDES)
  : {};

/**
 * Look up a contract address on a specific chain.
 */
export function getContractAddress(
  contractName: ContractName,
  chainId: number,
): Address | undefined {
  if (chainId === mainnet.id && DEV_MAINNET_OVERRIDES[contractName]) {
    return DEV_MAINNET_OVERRIDES[contractName];
  }
  return CONTRACTS[contractName][chainId];
}

/**
 * Look up a contract address, throwing if not found.
 */
export function requireContractAddress(contractName: ContractName, chainId: number): Address {
  const address = getContractAddress(contractName, chainId);
  if (!address) {
    throw new Error(`Contract ${contractName} not deployed on chain ${chainId}`);
  }
  return address;
}
