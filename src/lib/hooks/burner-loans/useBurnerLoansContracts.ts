import { useChainId } from "wagmi";
import type { Address } from "viem";
import { ContractName, getContractAddress } from "@/lib/contracts";
import { getCompositesConfig } from "./composites-config";

export type BurnerLoansAddresses = {
  core?: Address;
  collateral?: Address;
  debt?: Address;
  lens?: Address;
  config?: Address;
  inventory?: Address;
  risk?: Address;
  composites?: Address;
  auth?: Address;
};

/** Burner Loans contract addresses on the connected chain. `isDeployed` once every one resolves. */
export function useBurnerLoansContracts() {
  const chainId = useChainId();
  const addresses: BurnerLoansAddresses = {
    core: getContractAddress(ContractName.BURNER_LOANS_CORE, chainId),
    collateral: getContractAddress(ContractName.BURNER_LOANS_COLLATERAL, chainId),
    debt: getContractAddress(ContractName.BURNER_LOANS_DEBT, chainId),
    lens: getContractAddress(ContractName.BURNER_LOANS_LENS, chainId),
    config: getContractAddress(ContractName.BURNER_LOANS_CONFIG, chainId),
    inventory: getContractAddress(ContractName.BURNER_LOANS_INVENTORY, chainId),
    risk: getContractAddress(ContractName.BURNER_LOANS_RISK, chainId),
  };
  const isDeployed = Object.values(addresses).every(Boolean);
  const composites = getContractAddress(ContractName.BURNER_LOANS_COMPOSITES, chainId);
  const auth = getContractAddress(ContractName.BURNER_LOANS_AUTH, chainId);
  const compositesConfig = getCompositesConfig(chainId);
  /** Swaps, flash loans and one-transaction batches are available on this chain. */
  const hasComposites = isDeployed && !!composites && !!auth && !!compositesConfig;
  return { chainId, ...addresses, isDeployed, composites, auth, compositesConfig, hasComposites };
}
