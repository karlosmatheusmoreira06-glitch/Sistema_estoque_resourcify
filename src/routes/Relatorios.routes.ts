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

export default relatoriosRoutes
