import { conexao } from "../util/conexao";

export type ResumoEstoqueFinanceiro = {
    total_itens: number
    quantidade_total_estoque: number
    valor_total_estoque: number
}

export type ResumoMovimentacoesFinanceiro = {
    total_entradas: number
    total_saidas: number
    valor_entradas: number
    valor_saidas: number
}

export class FinanceiroDao {

    public async buscarResumoEstoque(): Promise<ResumoEstoqueFinanceiro> {
        try {
            const [rows]: any = await conexao.query(
                `select
                    count(*) as total_itens,
                    coalesce(sum(quantidade), 0) as quantidade_total_estoque,
                    coalesce(sum(quantidade * preco_unitario), 0) as valor_total_estoque
                 from itens`
            )

            const r = rows[0] ?? {}

            return {
                total_itens: Number(r.total_itens || 0),
                quantidade_total_estoque: Number(r.quantidade_total_estoque || 0),
                valor_total_estoque: Number(r.valor_total_estoque || 0)
            }
        }
        catch (error) {
            console.log("Erro ao buscar resumo de estoque:", error)
            throw new Error("Erro ao buscar resumo de estoque")
        }
    }

    public async buscarResumoMovimentacoes(): Promise<ResumoMovimentacoesFinanceiro> {
        try {
            const [rows]: any = await conexao.query(
                `select
                    coalesce(sum(case when tipo = 'ENTRADA' then 1 else 0 end), 0) as total_entradas,
                    coalesce(sum(case when tipo = 'SAIDA' then 1 else 0 end), 0) as total_saidas,
                    coalesce(sum(case when tipo = 'ENTRADA' then quantidade * preco_unitario else 0 end), 0) as valor_entradas,
                    coalesce(sum(case when tipo = 'SAIDA' then quantidade * preco_unitario else 0 end), 0) as valor_saidas
                 from movimentacoes`
            )

            const r = rows[0] ?? {}

            return {
                total_entradas: Number(r.total_entradas || 0),
                total_saidas: Number(r.total_saidas || 0),
                valor_entradas: Number(r.valor_entradas || 0),
                valor_saidas: Number(r.valor_saidas || 0)
            }
        }
        catch (error) {
            console.log("Erro ao buscar resumo financeiro das movimentações:", error)
            throw new Error("Erro ao buscar resumo financeiro das movimentações")
        }
    }
}
