import { describe, expect, it } from "vitest";
import { filterProductionData, isOwnedByUser } from "./filters";
import type { ProductionData } from "../drizzle/schema";

const rows = ([
  { id: 1, userId: 7, cliente: "ALFA", tipoPlaca: "OVAL", quantidade: 4, mes: "JANEIRO", ano: 2026 },
  { id: 2, userId: 7, cliente: "BETA OBRAS", tipoPlaca: "RETANGULAR", quantidade: 8, mes: "JANEIRO", ano: 2026 },
  { id: 3, userId: 8, cliente: "ALFA", tipoPlaca: "OVAL", quantidade: 2, mes: "FEVEREIRO", ano: 2026 },
] as unknown) as ProductionData[];

describe("Production filters", () => {
  it("separa clientes comuns e de obras", () => {
    expect(filterProductionData(rows, { categoria: "OBRAS" }).map((row) => row.cliente)).toEqual(["BETA OBRAS"]);
    expect(filterProductionData(rows, { categoria: "COMUNS" }).map((row) => row.cliente)).toEqual(["ALFA", "ALFA"]);
  });
  it("combina cliente e modelo", () => {
    expect(filterProductionData(rows, { cliente: "ALFA", tipoPlaca: "OVAL" })).toHaveLength(2);
  });
  it("não considera registros de outro utilizador como próprios", () => {
    expect(rows.filter((row) => isOwnedByUser(row, 7))).toHaveLength(2);
    expect(isOwnedByUser(rows[2], 7)).toBe(false);
  });
});
