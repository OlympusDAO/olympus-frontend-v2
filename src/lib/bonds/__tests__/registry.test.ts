import { describe, expect, it } from "vitest";
import { mainnet } from "viem/chains";
import { ContractName, getContractAddress } from "@/lib/contracts";
import { NAV_SECTIONS } from "@/lib/navigation";
import { RESERVE_BOND_OWNERS } from "@/lib/bonds/constants";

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

  it("only allows the DAO multisig as a market owner", () => {
    expect(RESERVE_BOND_OWNERS).toEqual(["0x245cc372C84B3645Bf0Ffe6538620B04a217988B"]);
  });

  it("lists Bonds right after Bridge in the OHM nav", () => {
    const ohm = NAV_SECTIONS.find((s) => s.id === "ohm");
    const labels = ohm?.items.map((i) => i.label) ?? [];
    expect(labels.indexOf("Bonds")).toBe(labels.indexOf("Bridge") + 1);
    expect(ohm?.items.find((i) => i.label === "Bonds")?.path).toBe("/ohm/bonds");
  });
});
