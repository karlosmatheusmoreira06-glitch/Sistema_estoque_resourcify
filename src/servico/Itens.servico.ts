import { Itens } from "../modelo/Itens";
import { ItensDao } from "../dao/Itens.dao";

export type StatusEstoque = "repor_urgente" | "atencao" | "cheio" | "sem_minimo";

export class ItensServico{

    constructor(
        private readonly itensDao: ItensDao
    )
    {}

    private calcularStatus(quantidade: number, estoque_minimo: number) {
        let percentual = 0
        let status: StatusEstoque = "cheio"

        if(estoque_minimo > 0){
            percentual = (quantidade / estoque_minimo) * 100

            if(percentual < 40){
                status = "repor_urgente"
            }
            else if(percentual < 60){
                status = "atencao"
            }
            else{
                status = "cheio"
            }
        }
        else{
            status = "sem_minimo"
        }

        return {
            status,
            percentual: Number(percentual.toFixed(2))
        }
    }

    public async salvar(itens:Itens){
        return await this.itensDao.salvar(itens)
    }
    public async buscarPorId(id:number){
        return await this.itensDao.buscarPorId(id)
    }
    public async listar(){
        const itens = await this.itensDao.listar()
        const itensStatus = itens.map((item) => {
            const dados = item.toJSON()
            const quantidade = Number(dados.quantidade || 0)
            const estoque_minimo = Number(dados.estoque_minimo || 0)
            const { status, percentual } = this.calcularStatus(quantidade, estoque_minimo)

            return{
                ...dados,
                status_estoque: status,
                percentual_estoque: percentual
            }

        })

        return itensStatus
    }

    /**
     * Gera a lista de compras a partir dos alertas de baixo estoque.
     * Entram itens com status "repor_urgente" e "atencao".
     * A quantidade sugerida é o que falta para atingir o estoque mínimo.
     */
    public async gerarListaCompras(){
        const itens = await this.listar()

        const itensParaComprar = itens
            .filter((item) =>
                item.status_estoque === "repor_urgente" ||
                item.status_estoque === "atencao"
            )
            .map((item) => {
                const quantidade = Number(item.quantidade || 0)
                const estoque_minimo = Number(item.estoque_minimo || 0)
                const quantidade_sugerida = Math.max(
                    0,
                    Number((estoque_minimo - quantidade).toFixed(2))
                )
                const preco_unitario = Number(item.preco_unitario || 0)
                const valor_estimado = Number(
                    (quantidade_sugerida * preco_unitario).toFixed(2)
                )

                return {
                    id: item.id,
                    nome: item.nome,
                    unidade_medida: item.unidade_medida,
                    quantidade,
                    estoque_minimo,
                    quantidade_sugerida,
                    preco_unitario,
                    valor_estimado,
                    status_estoque: item.status_estoque,
                    percentual_estoque: item.percentual_estoque,
                    link_referencia: item.link_referencia,
                    imagem: item.imagem
                }
            })
            .sort((a, b) => {
                const urgencia = (status: string) =>
                    status === "repor_urgente" ? 0 : 1

                return (
                    urgencia(a.status_estoque) - urgencia(b.status_estoque) ||
                    a.percentual_estoque - b.percentual_estoque
                )
            })

        const valor_total_estimado = Number(
            itensParaComprar
                .reduce((total, item) => total + item.valor_estimado, 0)
                .toFixed(2)
        )

        return {
            total_itens: itensParaComprar.length,
            valor_total_estimado,
            itens: itensParaComprar
        }
    }

    public async atualizar(itens:Itens){
        return await this.itensDao.atualizar(itens)
    }
    public async deletar(id:number){
        return await this.itensDao.deletar(id)
    }
}
