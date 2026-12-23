import { FinanceiroDao } from "../dao/Financeiro.dao";
import { ListaComprasDao } from "../dao/ListaCompras.dao";

function arredondar(valor: number): number {
    return Number((Number(valor) || 0).toFixed(2))
}

export class FinanceiroServico {

    constructor(
        private readonly financeiroDao: FinanceiroDao,
        private readonly listaComprasDao: ListaComprasDao
    ) {}

    public async gerarResumo() {
        const [estoque, movimentacoes, listas] = await Promise.all([
            this.financeiroDao.buscarResumoEstoque(),
            this.financeiroDao.buscarResumoMovimentacoes(),
            this.listaComprasDao.listar()
        ])

        const listasEnviadas = listas.filter(
            (lista) => lista.status === "ENVIADA_AO_FINANCEIRO"
        )

        const listasSalvas = listas.filter(
            (lista) => lista.status === "SALVA"
        )

        const valor_entradas = arredondar(movimentacoes.valor_entradas)
        const valor_saidas = arredondar(movimentacoes.valor_saidas)

        return {
            estoque: {
                total_itens: estoque.total_itens,
                quantidade_total_estoque: arredondar(estoque.quantidade_total_estoque),
                valor_total_estoque: arredondar(estoque.valor_total_estoque)
            },
            movimentacoes: {
                total_entradas: movimentacoes.total_entradas,
                total_saidas: movimentacoes.total_saidas,
                valor_entradas,
                valor_saidas,
                saldo_valor: arredondar(valor_entradas - valor_saidas)
            },
            listas_compras: {
                total_salvas: listasSalvas.length,
                total_enviadas_financeiro: listasEnviadas.length,
                enviadas_ao_financeiro: listasEnviadas
            }
        }
    }
}
