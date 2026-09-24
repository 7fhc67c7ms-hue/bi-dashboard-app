import type { ProductionData } from "../drizzle/schema";

export type ProductionFilters = { cliente?: string; tipoPlaca?: string; categoria?: "TODOS" | "OBRAS" | "COMUNS" };

export function filterProductionData(data: ProductionData[], input: ProductionFilters) {
  return data.filter((item) => {
    const clientMatches = !input.cliente || item.cliente === input.cliente;
    const plateMatches = !input.tipoPlaca || item.tipoPlaca === input.tipoPlaca;
    const isObras = item.cliente.toUpperCase().includes("OBRAS");
    const categoryMatches = !input.categoria || input.categoria === "TODOS" || (input.categoria === "OBRAS" ? isObras : !isObras);
    return clientMatches && plateMatches && categoryMatches;
  });
}

export function isOwnedByUser(record: Pick<ProductionData, "userId">, userId: number) {
  return record.userId === userId;
}
