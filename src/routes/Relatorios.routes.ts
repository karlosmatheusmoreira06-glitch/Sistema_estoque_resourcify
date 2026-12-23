import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware";
import { RelatoriosControle } from "../controle/Relatorios.controle";

const relatoriosRoutes = Router()
const relatoriosControle = new RelatoriosControle()

relatoriosRoutes
.route("/")
.get(
    authMiddleware,
    async (req, res) => relatoriosControle.gerar(req, res)
)

relatoriosRoutes
.route("/pdf")
.get(
    authMiddleware,
    async (req, res) => relatoriosControle.gerarPdf(req, res)
)

export default relatoriosRoutes
