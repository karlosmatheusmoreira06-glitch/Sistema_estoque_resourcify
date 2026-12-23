import { MovimentacaoPorDia, RelatoriosDao } from "../dao/Relatorios.dao";
import { ErroRegra } from "../util/ErroRegra";

const UM_DIA_MS = 24 * 60 * 60 * 1000

function converterData(data: string): Date | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
        return null
    }

    const [ano, mes, dia] = data.split("-").map(Number)
    const dataUtc = new Date(Date.UTC(ano, mes - 1, dia))

    if (
        dataUtc.getUTCFullYear() !== ano ||
        dataUtc.getUTCMonth() !== mes - 1 ||
        dataUtc.getUTCDate() !== dia
    ) {
        return null
    }

    return dataUtc
}

function formatarData(data: Date): string {
    const ano = data.getUTCFullYear()
    const mes = String(data.getUTCMonth() + 1).padStart(2, "0")
    const dia = String(data.getUTCDate()).padStart(2, "0")
    return `${ano}-${mes}-${dia}`
}

function arredondar(valor: number): number {
    return Number((Number(valor) || 0).toFixed(2))
}

function diaVazio(data: string): MovimentacaoPorDia {
    return {
        data,
        entradas: 0,
        saidas: 0,
        quantidade_entradas: 0,
        quantidade_saidas: 0,
        valor_entradas: 0,
        valor_saidas: 0
    }
}

export class RelatoriosServico {

    constructor(
        private readonly relatoriosDao: RelatoriosDao
    ) {}

    public async gerar(data_inicio: string, data_fim: string) {
        const inicio = converterData(data_inicio)
        const fim = converterData(data_fim)

        if (!inicio || !fim) {
            throw new ErroRegra("Informe datas válidas no formato AAAA-MM-DD")
        }

        if (inicio.getTime() > fim.getTime()) {
            throw new ErroRegra("A data inicial não pode ser maior que a data final")
        }

        const totalDias = Math.floor((fim.getTime() - inicio.getTime()) / UM_DIA_MS) + 1

        if (totalDias > 366) {
            throw new ErroRegra("O período máximo do relatório é de 366 dias")
        }

        const inicioConsulta = `${data_inicio} 00:00:00`
        const fimConsulta = `${data_fim} 23:59:59`

        const [porDiaBanco, itensMaisMovimentados, itensMovimentados] = await Promise.all([
            this.relatoriosDao.movimentacoesPorDia(inicioConsulta, fimConsulta),
            this.relatoriosDao.itensMaisMovimentados(inicioConsulta, fimConsulta),
            this.relatoriosDao.totalItensMovimentados(inicioConsulta, fimConsulta)
        ])

        const mapa = new Map(porDiaBanco.map((dia) => [dia.data, dia]))

        const movimentacoes_por_dia: MovimentacaoPorDia[] = []

        for (let i = 0; i < totalDias; i++) {
            const dataAtual = new Date(inicio.getTime() + i * UM_DIA_MS)
            const chave = formatarData(dataAtual)
            const registro = mapa.get(chave)

            movimentacoes_por_dia.push(
                registro
                    ? {
                        data: registro.data,
                        entradas: registro.entradas,
                        saidas: registro.saidas,
                        quantidade_entradas: arredondar(registro.quantidade_entradas),
                        quantidade_saidas: arredondar(registro.quantidade_saidas),
                        valor_entradas: arredondar(registro.valor_entradas),
                        valor_saidas: arredondar(registro.valor_saidas)
                    }
                    : diaVazio(chave)
            )
        }

        let total_entradas = 0
        let total_saidas = 0
        let quantidade_entradas = 0
        let quantidade_saidas = 0
        let valor_entradas = 0
        let valor_saidas = 0

        for (const dia of movimentacoes_por_dia) {
            total_entradas += dia.entradas
            total_saidas += dia.saidas
            quantidade_entradas += dia.quantidade_entradas
            quantidade_saidas += dia.quantidade_saidas
            valor_entradas += dia.valor_entradas
            valor_saidas += dia.valor_saidas
        }

        return {
            periodo: {
                data_inicio,
                data_fim,
                dias: totalDias
            },
            resumo: {
                total_movimentacoes: total_entradas + total_saidas,
                total_entradas,
                total_saidas,
                quantidade_entradas: arredondar(quantidade_entradas),
                quantidade_saidas: arredondar(quantidade_saidas),
                saldo_quantidade: arredondar(quantidade_entradas - quantidade_saidas),
                valor_entradas: arredondar(valor_entradas),
                valor_saidas: arredondar(valor_saidas),
                itens_movimentados: itensMovimentados
            },
            movimentacoes_por_dia,
            itens_mais_movimentados: itensMaisMovimentados.map((item) => ({
                ...item,
                quantidade_entradas: arredondar(item.quantidade_entradas),
                quantidade_saidas: arredondar(item.quantidade_saidas)
            }))
        }
    }
}
