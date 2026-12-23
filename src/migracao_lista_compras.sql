USE controle_estoque_resourcify;

CREATE TABLE IF NOT EXISTS listas_compras (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'SALVA',
    data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_envio_financeiro TIMESTAMP NULL,
    CONSTRAINT fk_listas_compras_usuarios
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS listas_compras_itens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    lista_id INT NOT NULL,
    item_id INT NULL,
    nome VARCHAR(255) NOT NULL,
    unidade_medida VARCHAR(50) NOT NULL,
    link_referencia VARCHAR(500) NULL,
    quantidade_estoque DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    estoque_minimo DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    status_estoque VARCHAR(30) NOT NULL,
    quantidade_compra DECIMAL(10, 2) NOT NULL,
    CONSTRAINT fk_listas_compras_itens_lista
        FOREIGN KEY (lista_id) REFERENCES listas_compras(id) ON DELETE CASCADE,
    CONSTRAINT fk_listas_compras_itens_item
        FOREIGN KEY (item_id) REFERENCES itens(id) ON DELETE SET NULL
) ENGINE = InnoDB;
