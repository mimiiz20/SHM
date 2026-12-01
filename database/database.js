
import * as SQLite from 'expo-sqlite';

// ======================================================
// ESTADO DO BANCO
// ======================================================

let db = null;
let dbPromise = null;
let inicializacaoPromise = null;

// ======================================================
// ABRIR BANCO
// ======================================================

export async function getDatabase() {
  if (db) return db;

  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('sunny_health.db')
      .then(database => {
        db = database;
        return database;
      })
      .catch(error => {
        dbPromise = null;
        console.error('Erro ao abrir banco:', error);
        throw error;
      });
  }

  return dbPromise;
}

// ======================================================
// UTILITÁRIOS
// ======================================================

function numeroOuNull(valor) {
  if (valor === null || valor === undefined || valor === '') {
    return null;
  }

  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : null;
}

function obterBPMValido(valor) {
  const bpm = numeroOuNull(valor);

  if (bpm === null || bpm <= 0 || bpm > 255) {
    return null;
  }

  return Math.round(bpm);
}

function obterDataValida(dados = {}) {
  let data = null;

  if (dados.recebido_em_timestamp != null) {
    const timestamp = Number(dados.recebido_em_timestamp);

    if (Number.isFinite(timestamp)) {
      data = new Date(timestamp);
    }
  }

  if ((!data || Number.isNaN(data.getTime())) && dados.recebido_em) {
    const tentativa = new Date(dados.recebido_em);

    if (!Number.isNaN(tentativa.getTime())) {
      data = tentativa;
    }
  }

  if (!data || Number.isNaN(data.getTime())) {
    data = new Date();
  }

  return data.toISOString();
}

function validarUsuarioId(usuarioId) {
  const id = Number(usuarioId);

  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }

  return id;
}

function validarLimite(limite = 100) {
  return Math.max(
    1,
    Math.min(1000, Math.floor(Number(limite) || 100))
  );
}

// ======================================================
// MIGRAÇÃO DE COLUNAS
// ======================================================

async function adicionarColunaSeNecessario(
  database,
  tabela,
  coluna,
  tipo
) {
  const identificadorValido = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

  const tiposPermitidos = [
    'INTEGER',
    'REAL',
    'TEXT',
    "TEXT DEFAULT 'paciente'",
    "TEXT DEFAULT 'experimental'",
    'INTEGER DEFAULT 0',
  ];

  if (
    !identificadorValido.test(tabela) ||
    !identificadorValido.test(coluna) ||
    !tiposPermitidos.includes(tipo)
  ) {
    throw new Error('Identificador ou tipo inválido na migração SQLite.');
  }

  const colunas = await database.getAllAsync(
    `PRAGMA table_info(${tabela})`
  );

  if (!colunas.some(item => item.name === coluna)) {
    await database.execAsync(
      `ALTER TABLE ${tabela} ADD COLUMN ${coluna} ${tipo}`
    );

    console.log(`Coluna adicionada: ${tabela}.${coluna}`);
  }
}

// ======================================================
// MIGRAÇÃO DOS QUESTIONÁRIOS
// ======================================================

async function migrarQuestionarios(database) {
  const colunas = [
    ['horas_sono', 'INTEGER'],
    ['qualidade_sono', 'INTEGER'],
    ['despertares', 'INTEGER'],
    ['dificuldade_dormir', 'INTEGER'],
    ['descanso', 'INTEGER'],
    ['refeicoes_dia', 'INTEGER'],
    ['frutas', 'INTEGER'],
    ['verduras', 'INTEGER'],
    ['ultraprocessados', 'INTEGER'],
    ['agua', 'INTEGER'],
    ['humor', 'INTEGER'],
    ['estresse', 'INTEGER'],
    ['relaxamento', 'INTEGER'],
    ['disposicao', 'INTEGER'],
    ['atividade_minutos', 'INTEGER'],
    ['atividade_frequencia', 'INTEGER'],
    ['tipo_sanguineo', 'TEXT'],
    ['fator_rh', 'TEXT'],
    ['tipagem_confirmada', 'TEXT'],
    ['dificuldade_atividades', 'INTEGER'],
    ['criado_em', 'TEXT'],
  ];

  for (const [coluna, tipo] of colunas) {
    await adicionarColunaSeNecessario(
      database,
      'questionarios',
      coluna,
      tipo
    );
  }
}

// ======================================================
// PREPARAR TABELAS APOLLO
// ======================================================

async function prepararTabelaApolloInterno(database) {
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS medicoes_apollo (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER,
      aceleracao_x REAL,
      aceleracao_y REAL,
      aceleracao_z REAL,
      giroscopio_x REAL,
      giroscopio_y REAL,
      giroscopio_z REAL,
      intensidade_sonora REAL,
      frequencia_cardiaca INTEGER,
      recebido_em TEXT,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    );

    CREATE TABLE IF NOT EXISTS episodios_movimento (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER,
      inicio_em TEXT,
      fim_em TEXT,
      duracao_ms INTEGER,
      frequencia_hz REAL,
      amplitude REAL,
      regularidade REAL,
      quantidade_amostras INTEGER,
      classificacao TEXT DEFAULT 'experimental',
      criado_em TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    );
  `);

  const colunasMedicoes = [
    ['usuario_id', 'INTEGER'],
    ['aceleracao_x', 'REAL'],
    ['aceleracao_y', 'REAL'],
    ['aceleracao_z', 'REAL'],
    ['giroscopio_x', 'REAL'],
    ['giroscopio_y', 'REAL'],
    ['giroscopio_z', 'REAL'],
    ['intensidade_sonora', 'REAL'],
    ['frequencia_cardiaca', 'INTEGER'],
    ['recebido_em', 'TEXT'],
  ];

  for (const [coluna, tipo] of colunasMedicoes) {
    await adicionarColunaSeNecessario(
      database,
      'medicoes_apollo',
      coluna,
      tipo
    );
  }

  const colunasEpisodios = [
    ['usuario_id', 'INTEGER'],
    ['inicio_em', 'TEXT'],
    ['fim_em', 'TEXT'],
    ['duracao_ms', 'INTEGER'],
    ['frequencia_hz', 'REAL'],
    ['amplitude', 'REAL'],
    ['regularidade', 'REAL'],
    ['quantidade_amostras', 'INTEGER'],
    ['classificacao', 'TEXT'],
    ['criado_em', 'TEXT'],
  ];

  for (const [coluna, tipo] of colunasEpisodios) {
    await adicionarColunaSeNecessario(
      database,
      'episodios_movimento',
      coluna,
      tipo
    );
  }

  await database.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_medicoes_usuario
    ON medicoes_apollo(usuario_id);

    CREATE INDEX IF NOT EXISTS idx_medicoes_recebido
    ON medicoes_apollo(recebido_em);

    CREATE INDEX IF NOT EXISTS idx_medicoes_bpm
    ON medicoes_apollo(usuario_id, frequencia_cardiaca);

    CREATE INDEX IF NOT EXISTS idx_episodios_usuario
    ON episodios_movimento(usuario_id);

    CREATE INDEX IF NOT EXISTS idx_episodios_inicio
    ON episodios_movimento(inicio_em);
  `);
}

// ======================================================
// INICIALIZAR BANCO
// ======================================================

export async function initializeDatabase() {
  if (!inicializacaoPromise) {
    inicializacaoPromise = (async () => {
      const database = await getDatabase();

      await database.execAsync(`
        CREATE TABLE IF NOT EXISTS usuarios (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          nome TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          senha TEXT NOT NULL,
          tipo_usuario TEXT NOT NULL DEFAULT 'paciente',
          criado_em TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS sessao (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          usuario_id INTEGER,
          onboarding_concluido INTEGER DEFAULT 0,
          FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        );

        CREATE TABLE IF NOT EXISTS questionarios (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          usuario_id INTEGER NOT NULL,
          horas_sono INTEGER,
          qualidade_sono INTEGER,
          despertares INTEGER,
          dificuldade_dormir INTEGER,
          descanso INTEGER,
          refeicoes_dia INTEGER,
          frutas INTEGER,
          verduras INTEGER,
          ultraprocessados INTEGER,
          agua INTEGER,
          humor INTEGER,
          estresse INTEGER,
          relaxamento INTEGER,
          disposicao INTEGER,
          atividade_minutos INTEGER,
          atividade_frequencia INTEGER,
          tipo_sanguineo TEXT,
          fator_rh TEXT,
          tipagem_confirmada TEXT,
          dificuldade_atividades INTEGER,
          criado_em TEXT DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        );
      `);

      // Compatibilidade com bancos já existentes.
      await adicionarColunaSeNecessario(
        database,
        'usuarios',
        'tipo_usuario',
        "TEXT DEFAULT 'paciente'"
      );

      await migrarQuestionarios(database);
      await prepararTabelaApolloInterno(database);

      // Corrige eventuais valores nulos ou vazios de contas antigas.
      await database.runAsync(`
        UPDATE usuarios
        SET tipo_usuario = 'paciente'
        WHERE tipo_usuario IS NULL OR TRIM(tipo_usuario) = ''
      `);

      console.log('Banco Sunny Health inicializado.');

      return database;
    })().catch(error => {
      inicializacaoPromise = null;
      console.error('Erro na inicialização do banco:', error);
      throw error;
    });
  }

  return inicializacaoPromise;
}

// ======================================================
// CADASTRO DE USUÁRIOS
// ======================================================

// Cadastro comum: sempre cria uma conta de paciente.
export async function cadastrarPaciente({ nome, email, senha }) {
  return cadastrarUsuario({
    nome,
    email,
    senha,
    tipo_usuario: 'paciente',
  });
}

// Cadastro de médico.
// Use somente em um processo administrativo confiável.
// Não disponibilize essa função diretamente ao público.
export async function cadastrarMedico({ nome, email, senha }) {
  return cadastrarUsuario({
    nome,
    email,
    senha,
    tipo_usuario: 'medico',
  });
}

async function cadastrarUsuario({
  nome,
  email,
  senha,
  tipo_usuario,
}) {
  const database = await initializeDatabase();

  const nomeFinal = String(nome || '').trim();
  const emailFinal = String(email || '').trim().toLowerCase();
  const senhaFinal = String(senha || '');

  if (!nomeFinal || !emailFinal || !senhaFinal) {
    throw new Error('Preencha nome, e-mail e senha.');
  }

  if (!['paciente', 'medico'].includes(tipo_usuario)) {
    throw new Error('Tipo de usuário inválido.');
  }

  const resultado = await database.runAsync(
    `INSERT INTO usuarios
      (nome, email, senha, tipo_usuario)
     VALUES (?, ?, ?, ?)`,
    nomeFinal,
    emailFinal,
    senhaFinal,
    tipo_usuario
  );

  return {
    id: Number(resultado.lastInsertRowId),
    nome: nomeFinal,
    email: emailFinal,
    tipo_usuario,
  };
}

// ======================================================
// SESSÃO DO USUÁRIO
// ======================================================

export async function definirUsuarioLogado(
  usuarioId,
  onboardingConcluido = 0
) {
  const database = await initializeDatabase();
  const id = validarUsuarioId(usuarioId);

  if (!id) {
    throw new Error('ID de usuário inválido.');
  }

  const usuario = await database.getFirstAsync(
    `SELECT id FROM usuarios WHERE id = ?`,
    id
  );

  if (!usuario) {
    throw new Error('Usuário não encontrado.');
  }

  await database.runAsync(
    `INSERT OR REPLACE INTO sessao
      (id, usuario_id, onboarding_concluido)
     VALUES (1, ?, ?)`,
    id,
    onboardingConcluido ? 1 : 0
  );

  return id;
}

export async function getUsuarioLogado() {
  const database = await initializeDatabase();

  const sessao = await database.getFirstAsync(`
    SELECT usuario_id
    FROM sessao
    WHERE id = 1
    LIMIT 1
  `);

  return sessao?.usuario_id ?? null;
}

export async function buscarUsuarioLogado() {
  const database = await initializeDatabase();
  const usuarioId = await getUsuarioLogado();

  if (!usuarioId) return null;

  return database.getFirstAsync(
    `SELECT id, nome, email, tipo_usuario, criado_em
     FROM usuarios
     WHERE id = ?
     LIMIT 1`,
    usuarioId
  );
}

export async function encerrarSessao() {
  const database = await initializeDatabase();

  await database.runAsync(
    `DELETE FROM sessao WHERE id = 1`
  );
}

// ======================================================
// CONSULTAS DE USUÁRIOS
// ======================================================

export async function buscarContasPacientes() {
  const database = await initializeDatabase();

  return database.getAllAsync(`
    SELECT id, nome, email, criado_em
    FROM usuarios
    WHERE tipo_usuario = 'paciente'
    ORDER BY nome COLLATE NOCASE ASC
  `);
}

export async function buscarContasMedicos() {
  const database = await initializeDatabase();

  return database.getAllAsync(`
    SELECT id, nome, email, criado_em
    FROM usuarios
    WHERE tipo_usuario = 'medico'
    ORDER BY nome COLLATE NOCASE ASC
  `);
}

export async function buscarPacientePorId(usuarioId) {
  const database = await initializeDatabase();
  const id = validarUsuarioId(usuarioId);

  if (!id) return null;

  return database.getFirstAsync(
    `SELECT id, nome, email, criado_em
     FROM usuarios
     WHERE id = ? AND tipo_usuario = 'paciente'
     LIMIT 1`,
    id
  );
}

// ======================================================
// QUESTIONÁRIOS
// ======================================================

export async function buscarQuestionariosPaciente(usuarioId) {
  const database = await initializeDatabase();
  const id = validarUsuarioId(usuarioId);

  if (!id) return [];

  return database.getAllAsync(
    `SELECT *
     FROM questionarios
     WHERE usuario_id = ?
     ORDER BY criado_em DESC, id DESC`,
    id
  );
}

export async function buscarUltimoQuestionarioPaciente(usuarioId) {
  const database = await initializeDatabase();
  const id = validarUsuarioId(usuarioId);

  if (!id) return null;

  return database.getFirstAsync(
    `SELECT *
     FROM questionarios
     WHERE usuario_id = ?
     ORDER BY criado_em DESC, id DESC
     LIMIT 1`,
    id
  );
}

// ======================================================
// SALVAR MEDIÇÃO APOLLO
// ======================================================

export async function salvarMedicaoApollo(dados = {}) {
  const database = await initializeDatabase();
  const usuarioId = await getUsuarioLogado();

  if (usuarioId == null) {
    throw new Error(
      'Não existe usuário na sessão para salvar a medição Apollo.'
    );
  }

  const frequenciaCardiaca = obterBPMValido(
    dados.frequencia_cardiaca
  );

  const recebidoEm = obterDataValida(dados);

  const resultado = await database.runAsync(
    `INSERT INTO medicoes_apollo (
      usuario_id,
      aceleracao_x,
      aceleracao_y,
      aceleracao_z,
      giroscopio_x,
      giroscopio_y,
      giroscopio_z,
      intensidade_sonora,
      frequencia_cardiaca,
      recebido_em
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    usuarioId,
    numeroOuNull(dados.aceleracao_x),
    numeroOuNull(dados.aceleracao_y),
    numeroOuNull(dados.aceleracao_z),
    numeroOuNull(dados.giroscopio_x),
    numeroOuNull(dados.giroscopio_y),
    numeroOuNull(dados.giroscopio_z),
    numeroOuNull(dados.intensidade_sonora),
    frequenciaCardiaca,
    recebidoEm
  );

  return resultado.lastInsertRowId;
}

// ======================================================
// CONSULTAS APOLLO DO USUÁRIO DA SESSÃO
// ======================================================

export async function buscarUltimaMedicaoApollo() {
  const database = await initializeDatabase();
  const usuarioId = await getUsuarioLogado();

  if (usuarioId == null) return null;

  return database.getFirstAsync(
    `SELECT *
     FROM medicoes_apollo
     WHERE usuario_id = ?
     ORDER BY id DESC
     LIMIT 1`,
    usuarioId
  );
}

export async function buscarUltimaFrequenciaCardiaca() {
  const database = await initializeDatabase();
  const usuarioId = await getUsuarioLogado();

  if (usuarioId == null) return null;

  return database.getFirstAsync(
    `SELECT id, usuario_id, frequencia_cardiaca, recebido_em
     FROM medicoes_apollo
     WHERE usuario_id = ?
       AND frequencia_cardiaca BETWEEN 1 AND 255
     ORDER BY id DESC
     LIMIT 1`,
    usuarioId
  );
}

export async function buscarHistoricoApollo(limite = 100) {
  const database = await initializeDatabase();
  const usuarioId = await getUsuarioLogado();

  if (usuarioId == null) return [];

  return database.getAllAsync(
    `SELECT *
     FROM medicoes_apollo
     WHERE usuario_id = ?
     ORDER BY id DESC
     LIMIT ?`,
    usuarioId,
    validarLimite(limite)
  );
}

// ======================================================
// CONSULTAS APOLLO DE UM PACIENTE
// ======================================================

export async function buscarHistoricoApolloPaciente(
  usuarioId,
  limite = 100
) {
  const database = await initializeDatabase();
  const id = validarUsuarioId(usuarioId);

  if (!id) return [];

  return database.getAllAsync(
    `SELECT *
     FROM medicoes_apollo
     WHERE usuario_id = ?
     ORDER BY id DESC
     LIMIT ?`,
    id,
    validarLimite(limite)
  );
}

export async function buscarUltimaMedicaoApolloPaciente(usuarioId) {
  const database = await initializeDatabase();
  const id = validarUsuarioId(usuarioId);

  if (!id) return null;

  return database.getFirstAsync(
    `SELECT *
     FROM medicoes_apollo
     WHERE usuario_id = ?
     ORDER BY id DESC
     LIMIT 1`,
    id
  );
}

export async function buscarUltimaFrequenciaCardiacaPaciente(
  usuarioId
) {
  const database = await initializeDatabase();
  const id = validarUsuarioId(usuarioId);

  if (!id) return null;

  return database.getFirstAsync(
    `SELECT id, usuario_id, frequencia_cardiaca, recebido_em
     FROM medicoes_apollo
     WHERE usuario_id = ?
       AND frequencia_cardiaca BETWEEN 1 AND 255
     ORDER BY id DESC
     LIMIT 1`,
    id
  );
}

// ======================================================
// EPISÓDIOS DE MOVIMENTO
// ======================================================

export async function salvarEpisodioMovimento(dados = {}) {
  const database = await initializeDatabase();
  const usuarioId = await getUsuarioLogado();

  if (usuarioId == null) {
    throw new Error(
      'Não existe usuário na sessão para salvar o episódio.'
    );
  }

  const inicio = dados.inicio_em;
  const fim = dados.fim_em;
  const duracao = Number(dados.duracao_ms);

  if (
    !inicio ||
    !fim ||
    !Number.isFinite(duracao) ||
    duracao < 0
  ) {
    throw new Error('Dados inválidos para registrar o episódio.');
  }

  const resultado = await database.runAsync(
    `INSERT INTO episodios_movimento (
      usuario_id,
      inicio_em,
      fim_em,
      duracao_ms,
      frequencia_hz,
      amplitude,
      regularidade,
      quantidade_amostras,
      classificacao
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    usuarioId,
    String(inicio),
    String(fim),
    duracao,
    numeroOuNull(dados.frequencia_hz),
    numeroOuNull(dados.amplitude),
    numeroOuNull(dados.regularidade),
    numeroOuNull(dados.quantidade_amostras),
    dados.classificacao || 'experimental'
  );

  return resultado.lastInsertRowId;
}

export async function buscarEpisodiosMovimento(limite = 100) {
  const database = await initializeDatabase();
  const usuarioId = await getUsuarioLogado();

  if (usuarioId == null) return [];

  return database.getAllAsync(
    `SELECT *
     FROM episodios_movimento
     WHERE usuario_id = ?
     ORDER BY inicio_em DESC
     LIMIT ?`,
    usuarioId,
    validarLimite(limite)
  );
}

export async function buscarResumoEpisodiosMovimento() {
  const database = await initializeDatabase();
  const usuarioId = await getUsuarioLogado();

  const resumoVazio = {
    quantidade: 0,
    duracao_total_ms: 0,
    frequencia_media: null,
    amplitude_media: null,
    ultimo_episodio: null,
  };

  if (usuarioId == null) return resumoVazio;

  return buscarResumoEpisodiosPaciente(usuarioId);
}

// ======================================================
// CONSULTAS DE MOVIMENTO DE UM PACIENTE
// ======================================================

export async function buscarEpisodiosMovimentoPaciente(
  usuarioId,
  limite = 100
) {
  const database = await initializeDatabase();
  const id = validarUsuarioId(usuarioId);

  if (!id) return [];

  return database.getAllAsync(
    `SELECT *
     FROM episodios_movimento
     WHERE usuario_id = ?
     ORDER BY inicio_em DESC
     LIMIT ?`,
    id,
    validarLimite(limite)
  );
}

export async function buscarResumoEpisodiosPaciente(usuarioId) {
  const database = await initializeDatabase();
  const id = validarUsuarioId(usuarioId);

  const resumoVazio = {
    quantidade: 0,
    duracao_total_ms: 0,
    frequencia_media: null,
    amplitude_media: null,
    ultimo_episodio: null,
  };

  if (!id) return resumoVazio;

  const resumo = await database.getFirstAsync(
    `SELECT
       COUNT(*) AS quantidade,
       COALESCE(SUM(duracao_ms), 0) AS duracao_total_ms,
       AVG(frequencia_hz) AS frequencia_media,
       AVG(amplitude) AS amplitude_media
     FROM episodios_movimento
     WHERE usuario_id = ?`,
    id
  );

  const ultimoEpisodio = await database.getFirstAsync(
    `SELECT *
     FROM episodios_movimento
     WHERE usuario_id = ?
     ORDER BY inicio_em DESC
     LIMIT 1`,
    id
  );

  return {
    quantidade: resumo?.quantidade ?? 0,
    duracao_total_ms: resumo?.duracao_total_ms ?? 0,
    frequencia_media: resumo?.frequencia_media ?? null,
    amplitude_media: resumo?.amplitude_media ?? null,
    ultimo_episodio: ultimoEpisodio ?? null,
  };
}
