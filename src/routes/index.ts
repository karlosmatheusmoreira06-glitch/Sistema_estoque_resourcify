import { Router } from "express";
import usuarioroute from "./Usuario.routes";
import itensRouter from "./Itens.routes";
import movimentacaoRoutes from "./Movimentacao.routes";
import dashboardRoute from "./Dashboard.routes";
import listaComprasRoutes from "./ListaCompras.routes";
import relatoriosRoutes from "./Relatorios.routes";
import financeiroRoutes from "./Financeiro.routes";
const routes = Router()
routes.use("/usuarios",usuarioroute)
routes.use("/itens",itensRouter)
routes.use("/movimentacoes", movimentacaoRoutes)
routes.use("/dashboard",dashboardRoute)
routes.use("/listas-compras", listaComprasRoutes)
routes.use("/relatorios", relatoriosRoutes)
routes.use("/financeiro", financeiroRoutes)

export default routes