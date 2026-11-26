-- Schema do Sistema de Chamados de TI (Helpdesk)
-- Execute este script no SQL Editor do Neon (PostgreSQL)

CREATE TABLE IF NOT EXISTS clientes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  email_login TEXT UNIQUE NOT NULL,
  senha_hash TEXT NOT NULL,
  ativo BOOLEAN NOT NULL DEFAULT true,
  anydesk TEXT,
  gabinete_patrimonio TEXT,
  gabinete_numero_serie TEXT,
  monitor_patrimonio TEXT,
  monitor_numero_serie TEXT,
  teclado_patrimonio TEXT,
  teclado_numero_serie TEXT,
  mouse_patrimonio TEXT,
  mouse_numero_serie TEXT,
  criado_em TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Migração idempotente para colunas de equipamentos na tabela clientes
ALTER TABLE clientes
  ADD COLUMN IF NOT EXISTS anydesk TEXT,
  ADD COLUMN IF NOT EXISTS gabinete_patrimonio TEXT,
  ADD COLUMN IF NOT EXISTS gabinete_numero_serie TEXT,
  ADD COLUMN IF NOT EXISTS monitor_patrimonio TEXT,
  ADD COLUMN IF NOT EXISTS monitor_numero_serie TEXT,
  ADD COLUMN IF NOT EXISTS teclado_patrimonio TEXT,
  ADD COLUMN IF NOT EXISTS teclado_numero_serie TEXT,
  ADD COLUMN IF NOT EXISTS mouse_patrimonio TEXT,
  ADD COLUMN IF NOT EXISTS mouse_numero_serie TEXT;

CREATE TABLE IF NOT EXISTS cliente_computadores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  setor TEXT,
  gabinete_patrimonio TEXT,
  gabinete_numero_serie TEXT,
  monitor_patrimonio TEXT,
  monitor_numero_serie TEXT,
  teclado_patrimonio TEXT,
  teclado_numero_serie TEXT,
  mouse_patrimonio TEXT,
  mouse_numero_serie TEXT,
  criado_em TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_cliente_computadores_cliente_id
  ON cliente_computadores (cliente_id, criado_em ASC);

-- Migração idempotente de equipamentos legados em clientes para cliente_computadores
INSERT INTO cliente_computadores (
  cliente_id,
  setor,
  gabinete_patrimonio,
  gabinete_numero_serie,
  monitor_patrimonio,
  monitor_numero_serie,
  teclado_patrimonio,
  teclado_numero_serie,
  mouse_patrimonio,
  mouse_numero_serie
)
SELECT
  cl.id,
  NULL,
  cl.gabinete_patrimonio,
  cl.gabinete_numero_serie,
  cl.monitor_patrimonio,
  cl.monitor_numero_serie,
  cl.teclado_patrimonio,
  cl.teclado_numero_serie,
  cl.mouse_patrimonio,
  cl.mouse_numero_serie
FROM clientes cl
WHERE (
  NULLIF(TRIM(cl.gabinete_patrimonio), '') IS NOT NULL OR
  NULLIF(TRIM(cl.gabinete_numero_serie), '') IS NOT NULL OR
  NULLIF(TRIM(cl.monitor_patrimonio), '') IS NOT NULL OR
  NULLIF(TRIM(cl.monitor_numero_serie), '') IS NOT NULL OR
  NULLIF(TRIM(cl.teclado_patrimonio), '') IS NOT NULL OR
  NULLIF(TRIM(cl.teclado_numero_serie), '') IS NOT NULL OR
  NULLIF(TRIM(cl.mouse_patrimonio), '') IS NOT NULL OR
  NULLIF(TRIM(cl.mouse_numero_serie), '') IS NOT NULL
)
AND NOT EXISTS (
  SELECT 1 FROM cliente_computadores cc WHERE cc.cliente_id = cl.id
);

CREATE TABLE IF NOT EXISTS motivos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  categoria TEXT,
  prioridade_padrao TEXT NOT NULL DEFAULT 'Média' CHECK (
    prioridade_padrao IN ('Baixa', 'Média', 'Alta', 'Urgente')
  ),
  ativo BOOLEAN NOT NULL DEFAULT true,
  criado_em TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS chamados (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  protocolo SERIAL UNIQUE NOT NULL,
  cliente_id UUID REFERENCES clientes(id) ON DELETE SET NULL,
  motivo_id UUID REFERENCES motivos(id) ON DELETE SET NULL,
  solicitante TEXT NOT NULL,
  email TEXT NOT NULL,
  departamento TEXT NOT NULL,
  categoria TEXT NOT NULL CHECK (
    categoria IN (
      'Hardware',
      'Software',
      'Rede/Internet',
      'Acessos/Senhas',
      'Outros'
    )
  ),
  titulo TEXT NOT NULL,
  descricao TEXT NOT NULL,
  prioridade TEXT NOT NULL DEFAULT 'Média' CHECK (
    prioridade IN ('Baixa', 'Média', 'Alta', 'Urgente')
  ),
  status TEXT NOT NULL DEFAULT 'Aberto' CHECK (
    status IN ('Aberto', 'Em Andamento', 'Aguardando Peça', 'Concluído')
  ),
  criado_em TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Migrações idempotentes caso a tabela chamados já exista
ALTER TABLE chamados
  ADD COLUMN IF NOT EXISTS cliente_id UUID REFERENCES clientes(id) ON DELETE SET NULL;

ALTER TABLE chamados
  ADD COLUMN IF NOT EXISTS motivo_id UUID REFERENCES motivos(id) ON DELETE SET NULL;

ALTER TABLE chamados
  DROP CONSTRAINT IF EXISTS chamados_status_check;

ALTER TABLE chamados
  ADD CONSTRAINT chamados_status_check
  CHECK (status IN ('Aberto', 'Em Andamento', 'Aguardando Peça', 'Concluído'));

CREATE TABLE IF NOT EXISTS comentarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chamado_id UUID NOT NULL REFERENCES chamados(id) ON DELETE CASCADE,
  autor TEXT NOT NULL,
  mensagem TEXT NOT NULL,
  criado_em TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Índices para consultas rápidas
CREATE UNIQUE INDEX IF NOT EXISTS idx_clientes_email_login_lower
  ON clientes (LOWER(email_login));

CREATE UNIQUE INDEX IF NOT EXISTS idx_motivos_nome_lower
  ON motivos (LOWER(nome));

CREATE INDEX IF NOT EXISTS idx_chamados_cliente_id
  ON chamados (cliente_id);

CREATE INDEX IF NOT EXISTS idx_chamados_motivo_id
  ON chamados (motivo_id);

CREATE INDEX IF NOT EXISTS idx_chamados_email_lower
  ON chamados (LOWER(email));

CREATE INDEX IF NOT EXISTS idx_chamados_status
  ON chamados (status);

CREATE INDEX IF NOT EXISTS idx_comentarios_chamado_id_criado_em
  ON comentarios (chamado_id, criado_em ASC);

-- Motivos iniciais de exemplo (idempotente)
INSERT INTO motivos (nome, categoria, prioridade_padrao, ativo)
SELECT 'Sem internet', 'Rede/Internet', 'Alta', true
WHERE NOT EXISTS (SELECT 1 FROM motivos WHERE LOWER(nome) = LOWER('Sem internet'));

INSERT INTO motivos (nome, categoria, prioridade_padrao, ativo)
SELECT 'Impressora não liga', 'Hardware', 'Média', true
WHERE NOT EXISTS (SELECT 1 FROM motivos WHERE LOWER(nome) = LOWER('Impressora não liga'));

INSERT INTO motivos (nome, categoria, prioridade_padrao, ativo)
SELECT 'Computador não liga', 'Hardware', 'Urgente', true
WHERE NOT EXISTS (SELECT 1 FROM motivos WHERE LOWER(nome) = LOWER('Computador não liga'));

INSERT INTO motivos (nome, categoria, prioridade_padrao, ativo)
SELECT 'Erro no sistema', 'Software', 'Alta', true
WHERE NOT EXISTS (SELECT 1 FROM motivos WHERE LOWER(nome) = LOWER('Erro no sistema'));

INSERT INTO motivos (nome, categoria, prioridade_padrao, ativo)
SELECT 'Reset de senha', 'Acessos/Senhas', 'Média', true
WHERE NOT EXISTS (SELECT 1 FROM motivos WHERE LOWER(nome) = LOWER('Reset de senha'));

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  endpoint TEXT UNIQUE NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  criado_em TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_cliente_id
  ON push_subscriptions (cliente_id);
