const UNIDADES_INTEIRAS = new Set([
    "unidade",
    "unidades",
    "un",
    "und",
    "unid",
    "par",
    "pares",
    "peca",
    "pecas",
    "pc",
    "pcs",
    "caixa",
    "caixas",
    "cx",
    "kit",
    "kits",
    "pacote",
    "pacotes",
    "pct",
    "saco",
    "sacos",
    "rolo",
    "rolos",
    "lata",
    "latas",
    "frasco",
    "frascos",
    "garrafa",
    "garrafas",
    "disco",
    "discos",
    "folha",
    "folhas",
    "placa",
    "placas"
])

function normalizar(unidade?: string | null): string {
    return String(unidade ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase()
}

/**
 * Unidades contáveis (Unidade, Par, Caixa, etc.) devem ser exibidas
 * como números inteiros, sem casas decimais.
 */
export function unidadeInteira(unidade?: string | null): boolean {
    return UNIDADES_INTEIRAS.has(normalizar(unidade))
}
