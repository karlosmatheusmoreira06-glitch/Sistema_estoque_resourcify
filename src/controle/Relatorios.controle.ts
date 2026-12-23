import { Request, Response } from "express";
import { RelatoriosDao } from "../dao/Relatorios.dao";
import { RelatoriosServico } from "../servico/Relatorios.servico";
import { ErroRegra } from "../util/ErroRegra";

function formatarDataLocal(data: Date): string {
    const ano = data.getFullYear()
    const mes = String(data.getMonth() + 1).padStart(2, "0")
    const dia = String(data.getDate()).padStart(2, "0")
    return `${ano}-${mes}-${dia}`
}

export class RelatoriosControle {
    private relatoriosServico: RelatoriosServico

    constructor() {
        this.relatoriosServico = new RelatoriosServico(new RelatoriosDao())
    }

    public async gerar(req: Request, res: Response) {
        try {
            let data_inicio = typeof req.query.data_inicio === "string" ? req.query.data_inicio.trim() : ""
            let data_fim = typeof req.query.data_fim === "string" ? req.query.data_fim.trim() : ""

            // Sem filtro informado: considera os últimos 30 dias.
            if (!data_inicio && !data_fim) {
                const hoje = new Date()
                const inicio = new Date(hoje)
                inicio.setDate(inicio.getDate() - 29)
                data_inicio = formatarDataLocal(inicio)
                data_fim = formatarDataLocal(hoje)
            }

            if (!data_inicio || !data_fim) {
                return res.status(400).json({
                    mensagem: "Informe data_inicio e data_fim"
                })
            }

            const relatorio = await this.relatoriosServico.gerar(data_inicio, data_fim)

            return res.status(200).json(relatorio)
        }
        catch (error) {
            if (error instanceof ErroRegra) {
                return res.status(400).json({ mensagem: error.message })
            }
            console.log("Erro ao gerar relatório:", error)
            return res.status(500).json({ mensagem: "Erro ao gerar relatório" })
        }
    }
}
