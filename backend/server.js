const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('./db');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const CHAVE_AES = process.env.CHAVE_CRIPTOGRAFIA;
const JWT_SECRET = process.env.JWT_SECRET;

// Função auxiliar para gerar hash SHA-256 do CPF (para busca única sem expor o dado)
function hashCpf(cpfLimpo) {
  return crypto.createHash('sha256').update(cpfLimpo).digest('hex');
}

// Middleware para proteger rotas privadas com Token JWT
function autenticarToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ erro: 'Acesso negado.' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ erro: 'Token inválido.' });
    req.colaboradorId = user.id;
    next();
  });
}

// 1. ROTA DE CADASTRO (Colaborador + Contrato + Salário Criptografado)
app.post('/api/auth/register', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const {
      nome_completo, email, senha, cpf,
      salario_base, carga_horaria_mensal, carga_horaria_diaria_minutos,
      tolerancia_clt_ativa, empresa_paga_hora_extra, percentual_hora_extra,
      modo_intervalo, almoco_saida_padrao, almoco_volta_padrao
    } = req.body;

    const cpfLimpo = cpf.replace(/\D/g, '');
    const cpfHash = hashCpf(cpfLimpo);
    const senhaHash = await bcrypt.hash(senha, 10);

    await conn.beginTransaction();

    const [resUser] = await conn.query(
      `INSERT INTO colaboradores (nome_completo, email, senha_hash, cpf_hash, cpf_criptografado)
       VALUES (?, ?, ?, ?, AES_ENCRYPT(?, ?))`,
      [nome_completo, email, senhaHash, cpfHash, cpfLimpo, CHAVE_AES]
    );

    const colaboradorId = resUser.insertId;

    await conn.query(
      `INSERT INTO configuracoes_contrato (
        colaborador_id, salario_base_criptografado, carga_horaria_mensal,
        carga_horaria_diaria_minutos, tolerancia_clt_ativa, empresa_paga_hora_extra,
        percentual_hora_extra, modo_intervalo, almoco_saida_padrao, almoco_volta_padrao
      ) VALUES (?, AES_ENCRYPT(?, ?), ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        colaboradorId, String(salario_base), CHAVE_AES,
        carga_horaria_mensal || 220, carga_horaria_diaria_minutos || 480,
        tolerancia_clt_ativa ? 1 : 0, empresa_paga_hora_extra ? 1 : 0,
        percentual_hora_extra || 50, modo_intervalo || 'MANUAL',
        almoco_saida_padrao || '12:00:00', almoco_volta_padrao || '13:00:00'
      ]
    );

    await conn.commit();

    const token = jwt.sign({ id: colaboradorId }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ mensagem: 'Cadastro realizado com sucesso!', token, colaboradorId });
  } catch (error) {
    await conn.rollback();
    res.status(400).json({ erro: 'Erro ao cadastrar colaborador.', detalhe: error.message });
  } finally {
    conn.release();
  }
});

// 2. ROTA DE LOGIN
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, senha } = req.body;
    const [rows] = await pool.query('SELECT * FROM colaboradores WHERE email = ?', [email]);
    if (rows.length === 0) return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });

    const user = rows[0];
    const senhaValida = await bcrypt.compare(senha, user.senha_hash);
    if (!senhaValida) return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });

    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, colaboradorId: user.id, nome: user.nome_completo });
  } catch (error) {
    res.status(500).json({ erro: 'Erro no login.', detalhe: error.message });
  }
});

// 3. BUSCAR DADOS DO COLABORADOR + CONTRATO (Descriptografando apenas para o dono)
app.get('/api/me', autenticarToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT 
        c.id, c.nome_completo, c.email,
        CAST(AES_DECRYPT(c.cpf_criptografado, ?) AS CHAR) AS cpf,
        CAST(AES_DECRYPT(cfg.salario_base_criptografado, ?) AS DECIMAL(10,2)) AS salario_base,
        cfg.carga_horaria_mensal, cfg.carga_horaria_diaria_minutos,
        cfg.tolerancia_clt_ativa, cfg.empresa_paga_hora_extra,
        cfg.percentual_hora_extra, cfg.modo_intervalo,
        cfg.almoco_saida_padrao, cfg.almoco_volta_padrao
      FROM colaboradores c
      JOIN configuracoes_contrato cfg ON cfg.colaborador_id = c.id
      WHERE c.id = ?`,
      [CHAVE_AES, CHAVE_AES, req.colaboradorId]
    );
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao carregar dados.', detalhe: error.message });
  }
});

// 4. LISTAR ESPELHO DE PONTO DO MÊS
app.get('/api/pontos', autenticarToken, async (req, res) => {
  try {
    const { mes } = req.query; // Formato YYYY-MM
    let query = 'SELECT * FROM registros_ponto WHERE colaborador_id = ?';
    const params = [req.colaboradorId];

    if (mes) {
      query += ' AND DATE_FORMAT(data_registro, "%Y-%m") = ?';
      params.push(mes);
    }
    query += ' ORDER BY data_registro ASC';

    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar pontos.', detalhe: error.message });
  }
});

// 5. SALVAR OU ATUALIZAR PONTO DO DIA
app.post('/api/pontos', autenticarToken, async (req, res) => {
  try {
    const {
      data_registro, status_dia, entrada_1, saida_1,
      entrada_2, saida_2, hora_extra_autorizada, observacao
    } = req.body;

    await pool.query(
      `INSERT INTO registros_ponto (
        colaborador_id, data_registro, status_dia, entrada_1, saida_1,
        entrada_2, saida_2, hora_extra_autorizada, observacao
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        status_dia = VALUES(status_dia),
        entrada_1 = VALUES(entrada_1),
        saida_1 = VALUES(saida_1),
        entrada_2 = VALUES(entrada_2),
        saida_2 = VALUES(saida_2),
        hora_extra_autorizada = VALUES(hora_extra_autorizada),
        observacao = VALUES(observacao)`,
      [
        req.colaboradorId, data_registro, status_dia,
        entrada_1 || null, saida_1 || null, entrada_2 || null, saida_2 || null,
        hora_extra_autorizada ? 1 : 0, observacao || null
      ]
    );

    res.json({ mensagem: 'Registro salvo com sucesso!' });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao salvar ponto.', detalhe: error.message });
  }
});

// 6. EXCLUIR REGISTRO DE PONTO
app.delete('/api/pontos/:id', autenticarToken, async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM registros_ponto WHERE id = ? AND colaborador_id = ?',
      [req.params.id, req.colaboradorId]
    );
    res.json({ mensagem: 'Registro removido.' });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao excluir ponto.', detalhe: error.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Servidor Backend rodando em http://localhost:${PORT}`);
});

// 7. ATUALIZAR CONFIGURAÇÕES CONTRATUAIS E SALÁRIO SECRETO
app.put('/api/contrato', autenticarToken, async (req, res) => {
  try {
    const {
      nome_completo, cpf, salario_base, carga_horaria_mensal,
      carga_horaria_diaria_minutos, tolerancia_clt_ativa,
      empresa_paga_hora_extra, percentual_hora_extra,
      modo_intervalo, almoco_saida_padrao, almoco_volta_padrao
    } = req.body;

    const cpfLimpo = cpf.replace(/\D/g, '');
    const cpfHash = hashCpf(cpfLimpo);

    await pool.query(
      `UPDATE colaboradores 
       SET nome_completo = ?, cpf_hash = ?, cpf_criptografado = AES_ENCRYPT(?, ?)
       WHERE id = ?`,
      [nome_completo, cpfHash, cpfLimpo, CHAVE_AES, req.colaboradorId]
    );

    await pool.query(
      `UPDATE configuracoes_contrato SET
        salario_base_criptografado = AES_ENCRYPT(?, ?),
        carga_horaria_mensal = ?,
        carga_horaria_diaria_minutos = ?,
        tolerancia_clt_ativa = ?,
        empresa_paga_hora_extra = ?,
        percentual_hora_extra = ?,
        modo_intervalo = ?,
        almoco_saida_padrao = ?,
        almoco_volta_padrao = ?
      WHERE colaborador_id = ?`,
      [
        String(salario_base), CHAVE_AES,
        carga_horaria_mensal, carga_horaria_diaria_minutos,
        tolerancia_clt_ativa ? 1 : 0, empresa_paga_hora_extra ? 1 : 0,
        percentual_hora_extra, modo_intervalo,
        almoco_saida_padrao || '12:00:00', almoco_volta_padrao || '13:00:00',
        req.colaboradorId
      ]
    );

    res.json({ mensagem: 'Contrato atualizado com sucesso!' });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao atualizar contrato.', detalhe: error.message });
  }
});