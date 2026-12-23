import { conexao } from "../util/conexao";

export type MovimentacaoPorDia = {
    data: string
    entradas: number
    saidas: number
    quantidade_entradas: number
    quantidade_saidas: number
    valor_entradas: number
    valor_saidas: number
}

export type ItemMaisMovimentado = {
    item_id: number
    nome: string
    unidade_medida: string
    entradas: number
    saidas: number
    quantidade_entradas: number
    quantidade_saidas: number
}

export class RelatoriosDao {

    public async movimentacoesPorDia(
        inicio: string,
        fim: string
    ): Promise<MovimentacaoPorDia[]> {
        try {
            const [rows]: any = await conexao.query(
                `select
                    date_format(data_movimentacao, '%Y-%m-%d') as data,
                    sum(case when tipo = 'ENTRADA' then 1 else 0 end) as entradas,
                    sum(case when tipo = 'SAIDA' then 1 else 0 end) as saidas,
                    coalesce(sum(case when tipo = 'ENTRADA' then quantidade else 0 end), 0) as quantidade_entradas,
                    coalesce(sum(case when tipo = 'SAIDA' then quantidade else 0 end), 0) as quantidade_saidas,
                    coalesce(sum(case when tipo = 'ENTRADA' then quantidade * preco_unitario else 0 end), 0) as valor_entradas,
                    coalesce(sum(case when tipo = 'SAIDA' then quantidade * preco_unitario else 0 end), 0) as valor_saidas
                 from movimentacoes
                 where data_movimentacao >= ? and data_movimentacao <= ?
                 group by date_format(data_movimentacao, '%Y-%m-%d')
                 order by data asc`,
                [inicio, fim]
            )

            return rows.map((r: any) => ({
                data: String(r.data),
                entradas: Number(r.entradas || 0),
                saidas: Number(r.saidas || 0),
                quantidade_entradas: Number(r.quantidade_entradas || 0),
                quantidade_saidas: Number(r.quantidade_saidas || 0),
                valor_entradas: Number(r.valor_entradas || 0),
                valor_saidas: Number(r.valor_saidas || 0)
            }))
        }
        catch (error) {
            console.log("Erro ao buscar movimentações por dia:", error)
            throw new Error("Erro ao buscar movimentações por dia")
        }
    }

    public async itensMaisMovimentados(
        inicio: string,
        fim: string,
        limite = 8
    ): Promise<ItemMaisMovimentado[]> {
        try {
            const [rows]: any = await conexao.query(
                `select
                    m.item_id,
                    i.nome,
                    i.unidade_medida,
                    sum(case when m.tipo = 'ENTRADA' then 1 else 0 end) as entradas,
                    sum(case when m.tipo = 'SAIDA' then 1 else 0 end) as saidas,
                    coalesce(sum(case when m.tipo = 'ENTRADA' then m.quantidade else 0 end), 0) as quantidade_entradas,
                    coalesce(sum(case when m.tipo = 'SAIDA' then m.quantidade else 0 end), 0) as quantidade_saidas
                 from movimentacoes m
                 inner join itens i on i.id = m.item_id
                 where m.data_movimentacao >= ? and m.data_movimentacao <= ?
                 group by m.item_id, i.nome, i.unidade_medida
                 order by (entradas + saidas) desc, (quantidade_entradas + quantidade_saidas) desc
                 limit ?`,
                [inicio, fim, limite]
            )

            return rows.map((r: any) => ({
                item_id: Number(r.item_id),
                nome: r.nome,
                unidade_medida: r.unidade_medida,
                entradas: Number(r.entradas || 0),
                saidas: Number(r.saidas || 0),
                quantidade_entradas: Number(r.quantidade_entradas || 0),
                quantidade_saidas: Number(r.quantidade_saidas || 0)
            }))
        }
        catch (error) {
            console.log("Erro ao buscar itens mais movimentados:", error)
            throw new Error("Erro ao buscar itens mais movimentados")
        }
    }

    public async totalItensMovimentados(
        inicio: string,
        fim: string
    ): Promise<number> {
        try {
            const [rows]: any = await conexao.query(
                `select count(distinct item_id) as total
                 from movimentacoes
                 where data_movimentacao >= ? and data_movimentacao <= ?`,
                [inicio, fim]
            )

            return Number(rows[0]?.total || 0)
        }
        catch (error) {
            console.log("Erro ao contar itens movimentados:", error)
            throw new Error("Erro ao contar itens movimentados")
        }
    }
}
