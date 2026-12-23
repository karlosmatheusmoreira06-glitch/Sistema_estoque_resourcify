import { Request, Response } from "express";
import { FinanceiroDao } from "../dao/Financeiro.dao";
import { ListaComprasDao } from "../dao/ListaCompras.dao";
import { FinanceiroServico } from "../servico/Financeiro.servico";

export class FinanceiroControle {
    private financeiroServico: FinanceiroServico

    constructor() {
        const financeiroDao = new FinanceiroDao()
        const listaComprasDao = new ListaComprasDao()
        this.financeiroServico = new FinanceiroServico(financeiroDao, listaComprasDao)
    }

    public async resumo(req: Request, res: Response) {
        try {
            const dados = await this.financeiroServico.gerarResumo()
            return res.status(200).json(dados)
        }
        catch (error) {
            console.log("Erro ao gerar resumo financeiro:", error)
            return res.status(500).json({
                mensagem: "Erro ao gerar resumo financeiro"
            })
        }
    }
}
