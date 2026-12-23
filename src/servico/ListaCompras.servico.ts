import { ItensServico } from "./Itens.servico";
import {
    ItemListaSalvo,
    ListaComprasDao,
    ListaSalva,
    ResumoListaSalva,
    StatusLista
} from "../dao/ListaCompras.dao";
import { ErroRegra } from "../util/ErroRegra";

export class ListaComprasServico {

    constructor(
        private readonly listaComprasDao: ListaComprasDao,
        private readonly itensServico: ItensServico
    ) {}

    public async salvar(
        quantidades: Map<number, number>,
        usuarioId: number | null
    ): Promise<ListaSalva> {
        const listaAtual = await this.itensServico.gerarListaCompras()

        const itens: ItemListaSalvo[] = listaAtual.itens
            .map((item) => ({
                item_id: Number(item.id),
                nome: item.nome,
                unidade_medida: item.unidade_medida,
                link_referencia: item.link_referencia ?? null,
                quantidade: Number(item.quantidade || 0),
                estoque_minimo: Number(item.estoque_minimo || 0),
                status_estoque: item.status_estoque,
                quantidade_compra: quantidades.get(Number(item.id)) ?? 0
            }))
            .filter((item) => item.quantidade_compra > 0)

        if (itens.length === 0) {
            throw new ErroRegra("Informe a quantidade de compra de pelo menos um item")
        }

        const id = await this.listaComprasDao.salvar(usuarioId, itens)
        const listaSalva = await this.listaComprasDao.buscarPorId(id)

        if (!listaSalva) {
            throw new Error("Erro ao salvar lista de compras")
        }

        return listaSalva
    }

    public async listar(): Promise<ResumoListaSalva[]> {
        return await this.listaComprasDao.listar()
    }

    public async buscarPorId(id: number): Promise<ListaSalva | null> {
        return await this.listaComprasDao.buscarPorId(id)
    }

    public async atualizarStatus(id: number, status: StatusLista): Promise<void> {
        await this.listaComprasDao.atualizarStatus(id, status)
    }
}
