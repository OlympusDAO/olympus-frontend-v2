import { describe, expect, it } from "vitest";
import { mainnet, sepolia } from "viem/chains";
import { ContractName, getContractAddress } from "@/lib/contracts";
import { NAV_SECTIONS } from "@/lib/navigation";
import { RESERVE_BOND_OWNERS, isReserveBondOwner } from "@/lib/bonds/constants";

describe("reserve bonds registry", () => {
  it("has Bond Protocol and PRICE v1.2 addresses on mainnet", () => {
    expect(getContractAddress(ContractName.BOND_AGGREGATOR, mainnet.id)).toBe(
      "0x007A66A2a13415DB3613C1a4dd1C942A285902d1",
    );
    expect(getContractAddress(ContractName.BOND_FIXED_TERM_SDA, mainnet.id)).toBe(
      "0x007F7A1cb838A872515c8ebd16bE4b14Ef43a222",
    );
    expect(getContractAddress(ContractName.BOND_FIXED_TERM_TELLER, mainnet.id)).toBe(
      "0x007F7735baF391e207E3aA380bb53c4Bd9a5Fed6",
    );
    expect(getContractAddress(ContractName.PRICE_V2, mainnet.id)).toBe(
      "0x465cCc69d285415Bce199f855d3A68ea3537F8FE",
    );
  });

  it("has the Olympus bond deployment and PRICE on Sepolia", () => {
    expect(getContractAddress(ContractName.BOND_AGGREGATOR, sepolia.id)).toBe(
      "0xB801e93b6EDd128Cab823DAb75248f66b47C1Df4",
    );
    expect(getContractAddress(ContractName.BOND_FIXED_TERM_SDA, sepolia.id)).toBe(
      "0x8f0D5B3bD97fd8411E8B646436B10d1d6ad82c6C",
    );
    expect(getContractAddress(ContractName.BOND_FIXED_TERM_TELLER, sepolia.id)).toBe(
      "0x62f4000464F93F71C03b47b960b45929c21b967D",
    );
    expect(getContractAddress(ContractName.PRICE_V2, sepolia.id)).toBe(
      "0xF489F38BF8d98A5C10a030f8C16624f6764CD27A",
    );
  });

  it("only allows each chain's DAO Safe as a market owner", () => {
    expect(RESERVE_BOND_OWNERS).toEqual({
      [mainnet.id]: ["0x245cc372C84B3645Bf0Ffe6538620B04a217988B"],
      [sepolia.id]: ["0x9766A436275D62138e65e715167cF850A5d1D8cf"],
    });
  });

  it("doesn't accept one chain's Safe on the other chain", () => {
    expect(isReserveBondOwner("0x245cc372C84B3645Bf0Ffe6538620B04a217988B", mainnet.id)).toBe(true);
    expect(isReserveBondOwner("0x9766a436275d62138e65e715167cf850a5d1d8cf", sepolia.id)).toBe(true);
    expect(isReserveBondOwner("0x9766A436275D62138e65e715167cF850A5d1D8cf", mainnet.id)).toBe(
      false,
    );
    expect(isReserveBondOwner("0x245cc372C84B3645Bf0Ffe6538620B04a217988B", sepolia.id)).toBe(
      false,
    );
  });

  it("lists Bonds right after Bridge in the OHM nav", () => {
    const ohm = NAV_SECTIONS.find((s) => s.id === "ohm");
    const labels = ohm?.items.map((i) => i.label) ?? [];
    expect(labels.indexOf("Bonds")).toBe(labels.indexOf("Bridge") + 1);
    expect(ohm?.items.find((i) => i.label === "Bonds")?.path).toBe("/ohm/bonds");
  });
});
