import { conexao } from "../util/conexao";

export type StatusLista = "SALVA" | "ENVIADA_AO_FINANCEIRO";

export type ItemListaSalvo = {
    id?: number
    item_id?: number | null
    nome: string
    unidade_medida: string
    link_referencia?: string | null
    quantidade: number
    estoque_minimo: number
    status_estoque: string
    quantidade_compra: number
}

export type ListaSalva = {
    id: number
    usuario_id?: number | null
    usuario_nome?: string | null
    status: StatusLista
    data_criacao?: string | Date
    data_envio_financeiro?: string | Date | null
    itens: ItemListaSalvo[]
}

export type ResumoListaSalva = {
    id: number
    usuario_id?: number | null
    usuario_nome?: string | null
    status: StatusLista
    data_criacao?: string | Date
    data_envio_financeiro?: string | Date | null
    total_itens: number
}

export class ListaComprasDao {

    public async salvar(
        usuarioId: number | null,
        itens: ItemListaSalvo[]
    ): Promise<number> {
        const conexaoBanco = await conexao.getConnection()

        try {
            await conexaoBanco.beginTransaction()

            const [resultadoLista]: any = await conexaoBanco.query(
                `insert into listas_compras (usuario_id, status) values (?, 'SALVA')`,
                [usuarioId]
            )

            const listaId = Number(resultadoLista.insertId)

            for (const item of itens) {
                await conexaoBanco.query(
                    `insert into listas_compras_itens
                    (lista_id, item_id, nome, unidade_medida, link_referencia,
                     quantidade_estoque, estoque_minimo, status_estoque, quantidade_compra)
                    values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        listaId,
                        item.item_id ?? null,
                        item.nome,
                        item.unidade_medida,
                        item.link_referencia ?? null,
                        item.quantidade,
                        item.estoque_minimo,
                        item.status_estoque,
                        item.quantidade_compra
                    ]
                )
            }

            await conexaoBanco.commit()
            return listaId
        }
        catch (error) {
            await conexaoBanco.rollback()
            console.log("Erro ao salvar lista de compras:", error)
            throw new Error("Erro ao salvar lista de compras")
        }
        finally {
            conexaoBanco.release()
        }
    }

    public async listar(): Promise<ResumoListaSalva[]> {
        try {
            const [rows]: any = await conexao.query(
                `select
                    l.id,
                    l.usuario_id,
                    u.nome as usuario_nome,
                    l.status,
                    l.data_criacao,
                    l.data_envio_financeiro,
                    (select count(*) from listas_compras_itens li where li.lista_id = l.id) as total_itens
                 from listas_compras l
                 left join usuarios u on u.id = l.usuario_id
                 order by l.data_criacao desc, l.id desc`
            )

            return rows.map((r: any) => ({
                id: Number(r.id),
                usuario_id: r.usuario_id ?? null,
                usuario_nome: r.usuario_nome ?? null,
                status: r.status,
                data_criacao: r.data_criacao,
                data_envio_financeiro: r.data_envio_financeiro,
                total_itens: Number(r.total_itens || 0)
            }))
        }
        catch (error) {
            console.log("Erro ao listar listas de compras:", error)
            throw new Error("Erro ao listar listas de compras")
        }
    }

    public async buscarPorId(id: number): Promise<ListaSalva | null> {
        try {
            const [rowsLista]: any = await conexao.query(
                `select
                    l.id,
                    l.usuario_id,
                    u.nome as usuario_nome,
                    l.status,
                    l.data_criacao,
                    l.data_envio_financeiro
                 from listas_compras l
                 left join usuarios u on u.id = l.usuario_id
                 where l.id = ?`,
                [id]
            )

            if (rowsLista.length === 0) {
                return null
            }

            const [rowsItens]: any = await conexao.query(
                `select
                    id,
                    item_id,
                    nome,
                    unidade_medida,
                    link_referencia,
                    quantidade_estoque as quantidade,
                    estoque_minimo,
                    status_estoque,
                    quantidade_compra
                 from listas_compras_itens
                 where lista_id = ?
                 order by id asc`,
                [id]
            )

            const lista = rowsLista[0]

            return {
                id: Number(lista.id),
                usuario_id: lista.usuario_id ?? null,
                usuario_nome: lista.usuario_nome ?? null,
                status: lista.status,
                data_criacao: lista.data_criacao,
                data_envio_financeiro: lista.data_envio_financeiro,
                itens: rowsItens.map((r: any) => ({
                    id: Number(r.id),
                    item_id: r.item_id ?? null,
                    nome: r.nome,
                    unidade_medida: r.unidade_medida,
                    link_referencia: r.link_referencia ?? null,
                    quantidade: Number(r.quantidade || 0),
                    estoque_minimo: Number(r.estoque_minimo || 0),
                    status_estoque: r.status_estoque,
                    quantidade_compra: Number(r.quantidade_compra || 0)
                }))
            }
        }
        catch (error) {
            console.log("Erro ao buscar lista de compras:", error)
            throw new Error("Erro ao buscar lista de compras")
        }
    }

    public async atualizarStatus(id: number, status: StatusLista): Promise<void> {
        try {
            if (status === "ENVIADA_AO_FINANCEIRO") {
                await conexao.query(
                    `update listas_compras
                     set status = ?, data_envio_financeiro = now()
                     where id = ?`,
                    [status, id]
                )
                return
            }

            await conexao.query(
                `update listas_compras
                 set status = ?, data_envio_financeiro = null
                 where id = ?`,
                [status, id]
            )
        }
        catch (error) {
            console.log("Erro ao atualizar status da lista de compras:", error)
            throw new Error("Erro ao atualizar status da lista de compras")
        }
    }
}
