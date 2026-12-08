import { useChainId } from "wagmi";
import type { Address } from "viem";
import { ContractName, getContractAddress } from "@/lib/contracts";

export type BurnerLoansAddresses = {
  core?: Address;
  collateral?: Address;
  debt?: Address;
  lens?: Address;
  config?: Address;
  inventory?: Address;
  risk?: Address;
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
  return { chainId, ...addresses, isDeployed };
}
