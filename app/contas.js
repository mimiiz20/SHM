
import React, { useEffect, useState } from 'react';

import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

import {
  initializeDatabase,
  buscarContasPacientes,
  buscarPacientePorId,
  buscarUltimoQuestionarioPaciente,
  buscarUltimaMedicaoApolloPaciente,
  buscarUltimaFrequenciaCardiacaPaciente,
  buscarResumoEpisodiosPaciente,
  buscarEpisodiosMovimentoPaciente,
} from '../database/database';

// ==========================================
// CORES
// ==========================================

const C = {
  fundo: '#B8C5E8',
  branco: '#FFFFFF',
  texto: '#30364D',
  secundario: '#65708F',
  azul: '#5574B8',
  azulClaro: '#E9EDFA',
  rosa: '#C65B69',
  borda: '#E7EAF4',
  roxo: '#7A6BB5',
};

// ==========================================
// FUNÇÕES AUXILIARES
// ==========================================

function formatarData(data) {
  if (!data) return 'Não informado';

  const tentativa = new Date(data);

  if (Number.isNaN(tentativa.getTime())) {
    return String(data);
  }

  return tentativa.toLocaleString('pt-BR');
}

function formatarValor(valor, unidade = '') {
  if (valor === null || valor === undefined || valor === '') {
    return 'Não informado';
  }

  return `${valor}${unidade}`;
}

function Campo({ titulo, valor }) {
  return (
    <View style={styles.campo}>
      <Text style={styles.campoTitulo}>{titulo}</Text>
      <Text style={styles.campoValor}>
        {valor === null || valor === undefined || valor === ''
          ? 'Não informado'
          : String(valor)}
      </Text>
    </View>
  );
}

// ==========================================
// TELA PRINCIPAL
// ==========================================

export default function Contas() {
  const insets = useSafeAreaInsets();

  const [pacientes, setPacientes] = useState([]);
  const [busca, setBusca] = useState('');

  const [pacienteSelecionado, setPacienteSelecionado] = useState(null);
  const [questionario, setQuestionario] = useState(null);
  const [ultimaMedicao, setUltimaMedicao] = useState(null);
  const [frequenciaCardiaca, setFrequenciaCardiaca] = useState(null);
  const [resumoMovimentos, setResumoMovimentos] = useState(null);
  const [episodios, setEpisodios] = useState([]);

  const [carregando, setCarregando] = useState(true);
  const [carregandoDetalhes, setCarregandoDetalhes] = useState(false);
  const [erro, setErro] = useState('');

  // ==========================================
  // VOLTAR
  // ==========================================

  function voltar() {
    if (pacienteSelecionado) {
      limparPacienteSelecionado();
      return;
    }

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/batisono');
    }
  }

  // ==========================================
  // CARREGAR PACIENTES
  // ==========================================

  async function carregarPacientes() {
    try {
      setCarregando(true);
      setErro('');

      await initializeDatabase();

      const resultado = await buscarContasPacientes();

      setPacientes(resultado || []);
    } catch (error) {
      console.error('Erro ao carregar pacientes:', error);
      setErro('Não foi possível carregar as contas cadastradas.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarPacientes();
  }, []);

  // ==========================================
  // CARREGAR DADOS DO PACIENTE
  // ==========================================

  async function selecionarPaciente(paciente) {
    try {
      setCarregandoDetalhes(true);
      setErro('');

      setPacienteSelecionado(paciente);

      const pacienteBanco = await buscarPacientePorId(paciente.id);

      if (!pacienteBanco) {
        throw new Error('Paciente não encontrado.');
      }

      const [
        dadosQuestionario,
        dadosMedicao,
        dadosBPM,
        dadosResumo,
        dadosEpisodios,
      ] = await Promise.all([
        buscarUltimoQuestionarioPaciente(paciente.id),
        buscarUltimaMedicaoApolloPaciente(paciente.id),
        buscarUltimaFrequenciaCardiacaPaciente(paciente.id),
        buscarResumoEpisodiosPaciente(paciente.id),
        buscarEpisodiosMovimentoPaciente(paciente.id, 20),
      ]);

      setPacienteSelecionado(pacienteBanco);
      setQuestionario(dadosQuestionario);
      setUltimaMedicao(dadosMedicao);
      setFrequenciaCardiaca(dadosBPM);
      setResumoMovimentos(dadosResumo);
      setEpisodios(dadosEpisodios || []);
    } catch (error) {
      console.error('Erro ao carregar dados do paciente:', error);
      setErro('Não foi possível carregar os dados deste paciente.');
    } finally {
      setCarregandoDetalhes(false);
    }
  }

  // ==========================================
  // LIMPAR SELEÇÃO
  // ==========================================

  function limparPacienteSelecionado() {
    setPacienteSelecionado(null);
    setQuestionario(null);
    setUltimaMedicao(null);
    setFrequenciaCardiaca(null);
    setResumoMovimentos(null);
    setEpisodios([]);
    setErro('');
  }

  // ==========================================
  // FILTRAR PACIENTES
  // ==========================================

  const pacientesFiltrados = pacientes.filter(paciente => {
    const termo = busca.toLowerCase().trim();

    return (
      paciente.nome?.toLowerCase().includes(termo) ||
      paciente.email?.toLowerCase().includes(termo)
    );
  });

  // ==========================================
  // CABEÇALHO / NAVBAR SUPERIOR
  // ==========================================

  function Cabecalho() {
    return (
      <View
        style={[
          styles.topSafeArea,
          { paddingTop: insets.top },
        ]}
      >
        <View style={styles.navbar}>
          <TouchableOpacity
            style={styles.botaoVoltar}
            onPress={voltar}
            activeOpacity={0.75}
          >
            <Ionicons
              name="arrow-back"
              size={25}
              color={C.texto}
            />
          </TouchableOpacity>

          <View style={styles.navbarTexto}>
            <Text style={styles.navbarTitulo}>
              {pacienteSelecionado
                ? 'Dados do paciente'
                : 'Contas de pacientes'}
            </Text>

            <Text style={styles.navbarSubtitulo}>
              {pacienteSelecionado
                ? 'Informações e acompanhamento'
                : 'Gerenciamento de pacientes'}
            </Text>
          </View>

          {!pacienteSelecionado && (
            <TouchableOpacity
              style={styles.botaoAtualizar}
              onPress={carregarPacientes}
              activeOpacity={0.75}
            >
              <Ionicons
                name="refresh-outline"
                size={22}
                color={C.azul}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  // ==========================================
  // CARD DO PACIENTE
  // ==========================================

  function CardPaciente({ paciente }) {
    return (
      <TouchableOpacity
        style={styles.cardPaciente}
        onPress={() => selecionarPaciente(paciente)}
        activeOpacity={0.75}
      >
        <View style={styles.avatar}>
          <Ionicons
            name="person-outline"
            size={27}
            color={C.azul}
          />
        </View>

        <View style={styles.infoPaciente}>
          <Text style={styles.nomePaciente}>
            {paciente.nome}
          </Text>

          <Text style={styles.emailPaciente}>
            {paciente.email}
          </Text>

          <Text style={styles.idPaciente}>
            Paciente #{paciente.id}
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={22}
          color={C.secundario}
        />
      </TouchableOpacity>
    );
  }

  // ==========================================
  // LISTA DE PACIENTES
  // ==========================================

  function renderListaPacientes() {
    return (
      <>
        <View style={styles.introducao}>
          <Text style={styles.tituloSecao}>
            Pacientes cadastrados
          </Text>

          <Text style={styles.descricao}>
            Consulte as contas registradas no Sunny Health.
          </Text>
        </View>

        <View style={styles.buscaContainer}>
          <Ionicons
            name="search-outline"
            size={21}
            color={C.secundario}
          />

          <TextInput
            style={styles.inputBusca}
            placeholder="Pesquisar por nome ou e-mail"
            placeholderTextColor={C.secundario}
            value={busca}
            onChangeText={setBusca}
            autoCapitalize="none"
          />

          {busca.length > 0 && (
            <TouchableOpacity onPress={() => setBusca('')}>
              <Ionicons
                name="close-circle"
                size={20}
                color={C.secundario}
              />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.contagemContainer}>
          <Text style={styles.contagemTexto}>
            {pacientesFiltrados.length} paciente(s)
          </Text>
        </View>

        {pacientesFiltrados.length === 0 ? (
          <View style={styles.vazio}>
            <Ionicons
              name="people-outline"
              size={42}
              color={C.secundario}
            />

            <Text style={styles.vazioTitulo}>
              Nenhum paciente encontrado
            </Text>

            <Text style={styles.vazioDescricao}>
              {busca
                ? 'Tente pesquisar por outro nome ou e-mail.'
                : 'Ainda não existem contas de pacientes cadastradas.'}
            </Text>
          </View>
        ) : (
          pacientesFiltrados.map(paciente => (
            <CardPaciente
              key={paciente.id}
              paciente={paciente}
            />
          ))
        )}
      </>
    );
  }

  // ==========================================
  // DADOS DO PACIENTE
  // ==========================================

  function renderDetalhesPaciente() {
    if (carregandoDetalhes) {
      return (
        <View style={styles.carregandoDetalhes}>
          <ActivityIndicator size="large" color={C.azul} />
          <Text style={styles.carregandoTexto}>
            Carregando informações...
          </Text>
        </View>
      );
    }

    if (!pacienteSelecionado) return null;

    return (
      <>
        <View style={styles.perfilCard}>
          <View style={styles.avatarGrande}>
            <Ionicons
              name="person-outline"
              size={36}
              color={C.azul}
            />
          </View>

          <Text style={styles.perfilNome}>
            {pacienteSelecionado.nome}
          </Text>

          <Text style={styles.perfilEmail}>
            {pacienteSelecionado.email}
          </Text>

          <Text style={styles.perfilId}>
            Paciente #{pacienteSelecionado.id}
          </Text>
        </View>

        <View style={styles.cardSecao}>
          <Text style={styles.tituloCard}>
            <Ionicons name="person-circle-outline" size={19} />
            {' '}Informações da conta
          </Text>

          <Campo
            titulo="Nome"
            valor={pacienteSelecionado.nome}
          />

          <Campo
            titulo="E-mail"
            valor={pacienteSelecionado.email}
          />

          <Campo
            titulo="Data de cadastro"
            valor={formatarData(pacienteSelecionado.criado_em)}
          />
        </View>

        <View style={styles.cardSecao}>
          <Text style={styles.tituloCard}>
            <Ionicons name="clipboard-outline" size={19} />
            {' '}Questionário
          </Text>

          {questionario ? (
            <>
              <Campo
                titulo="Horas de sono"
                valor={formatarValor(questionario.horas_sono, ' horas')}
              />

              <Campo
                titulo="Qualidade do sono"
                valor={questionario.qualidade_sono}
              />

              <Campo
                titulo="Despertares"
                valor={questionario.despertares}
              />

              <Campo
                titulo="Dificuldade para dormir"
                valor={questionario.dificuldade_dormir}
              />

              <Campo
                titulo="Sensação de descanso"
                valor={questionario.descanso}
              />

              <Campo
                titulo="Refeições por dia"
                valor={questionario.refeicoes_dia}
              />

              <Campo
                titulo="Consumo de água"
                valor={questionario.agua}
              />

              <Campo
                titulo="Humor"
                valor={questionario.humor}
              />

              <Campo
                titulo="Estresse"
                valor={questionario.estresse}
              />

              <Campo
                titulo="Disposição"
                valor={questionario.disposicao}
              />

              <Campo
                titulo="Atividade física"
                valor={formatarValor(questionario.atividade_minutos, ' minutos')}
              />

              <Campo
                titulo="Frequência de atividade"
                valor={questionario.atividade_frequencia}
              />

              <Campo
                titulo="Tipo sanguíneo"
                valor={
                  questionario.tipo_sanguineo
                    ? `${questionario.tipo_sanguineo}${questionario.fator_rh || ''}`
                    : 'Não informado'
                }
              />

              <Campo
                titulo="Dificuldade nas atividades"
                valor={questionario.dificuldade_atividades}
              />

              <Campo
                titulo="Preenchido em"
                valor={formatarData(questionario.criado_em)}
              />
            </>
          ) : (
            <Text style={styles.semDados}>
              Este paciente ainda não possui questionários registrados.
            </Text>
          )}
        </View>

        <View style={styles.cardSecao}>
          <Text style={styles.tituloCard}>
            <Ionicons name="heart-outline" size={19} />
            {' '}Frequência cardíaca
          </Text>

          {frequenciaCardiaca ? (
            <>
              <Text style={styles.bpmNumero}>
                {frequenciaCardiaca.frequencia_cardiaca}
                <Text style={styles.bpmUnidade}> BPM</Text>
              </Text>

              <Text style={styles.dataMedicao}>
                Último registro: {formatarData(frequenciaCardiaca.recebido_em)}
              </Text>
            </>
          ) : (
            <Text style={styles.semDados}>
              Nenhuma frequência cardíaca válida foi registrada.
            </Text>
          )}
        </View>

        <View style={styles.cardSecao}>
          <Text style={styles.tituloCard}>
            <Ionicons name="watch-outline" size={19} />
            {' '}Registros Apollo
          </Text>

          {ultimaMedicao ? (
            <>
              <Campo
                titulo="Última medição"
                valor={formatarData(ultimaMedicao.recebido_em)}
              />

              <Campo
                titulo="Intensidade sonora registrada"
                valor={ultimaMedicao.intensidade_sonora}
              />

              <Campo
                titulo="Total de episódios de movimento"
                valor={resumoMovimentos?.quantidade ?? 0}
              />

              <Campo
                titulo="Duração total dos episódios"
                valor={formatarValor(
                  resumoMovimentos?.duracao_total_ms != null
                    ? (resumoMovimentos.duracao_total_ms / 1000).toFixed(1)
                    : null,
                  ' segundos'
                )}
              />

              <Campo
                titulo="Frequência média dos episódios"
                valor={formatarValor(
                  resumoMovimentos?.frequencia_media?.toFixed?.(2),
                  ' Hz'
                )}
              />

              <Campo
                titulo="Amplitude média"
                valor={resumoMovimentos?.amplitude_media?.toFixed?.(2)}
              />
            </>
          ) : (
            <Text style={styles.semDados}>
              Nenhuma medição Apollo foi registrada para este paciente.
            </Text>
          )}
        </View>

        <View style={styles.cardSecao}>
          <Text style={styles.tituloCard}>
            <Ionicons name="pulse-outline" size={19} />
            {' '}Histórico de episódios
          </Text>

          {episodios.length > 0 ? (
            episodios.map((episodio, index) => (
              <View
                key={episodio.id}
                style={styles.episodio}
              >
                <Text style={styles.episodioTitulo}>
                  Episódio {index + 1}
                </Text>

                <Campo
                  titulo="Início"
                  valor={formatarData(episodio.inicio_em)}
                />

                <Campo
                  titulo="Fim"
                  valor={formatarData(episodio.fim_em)}
                />

                <Campo
                  titulo="Duração"
                  valor={formatarValor(
                    episodio.duracao_ms != null
                      ? (episodio.duracao_ms / 1000).toFixed(1)
                      : null,
                    ' segundos'
                  )}
                />

                <Campo
                  titulo="Classificação"
                  valor={episodio.classificacao}
                />
              </View>
            ))
          ) : (
            <Text style={styles.semDados}>
              Nenhum episódio de movimento foi registrado.
            </Text>
          )}
        </View>
      </>
    );
  }

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <View style={styles.safeArea}>
      <View style={styles.container}>
        <Cabecalho />

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.conteudo}
          showsVerticalScrollIndicator={false}
        >
          {carregando ? (
            <View style={styles.carregando}>
              <ActivityIndicator size="large" color={C.azul} />
              <Text style={styles.carregandoTexto}>
                Carregando contas...
              </Text>
            </View>
          ) : erro ? (
            <View style={styles.erroContainer}>
              <Ionicons
                name="alert-circle-outline"
                size={35}
                color={C.rosa}
              />

              <Text style={styles.erroTexto}>{erro}</Text>

              <TouchableOpacity
                style={styles.botaoTentar}
                onPress={
                  pacienteSelecionado
                    ? () => selecionarPaciente(pacienteSelecionado)
                    : carregarPacientes
                }
              >
                <Text style={styles.botaoTentarTexto}>
                  Tentar novamente
                </Text>
              </TouchableOpacity>
            </View>
          ) : pacienteSelecionado ? (
            renderDetalhesPaciente()
          ) : (
            renderListaPacientes()
          )}
        </ScrollView>
      </View>
    </View>
  );
}

// ==========================================
// ESTILOS
// ==========================================

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.branco,
  },

  container: {
    flex: 1,
    backgroundColor: C.fundo,
    overflow: 'hidden',
  },

  // NAVBAR SUPERIOR

  topSafeArea: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
    zIndex: 2,
    marginHorizontal: -17,
  },

  navbar: {
    minHeight: 75,
    paddingHorizontal: 30,
    flexDirection: 'row',
    alignItems: 'center',
  },

  botaoVoltar: {
    width: 48,
    height: 48,
    borderRadius: 17,
    backgroundColor: '#C9C3E6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },

  navbarTexto: {
    flex: 1,
  },

  navbarTitulo: {
    color: C.texto,
    fontSize: 17,
    fontWeight: '800',
  },

  navbarSubtitulo: {
    color: C.secundario,
    fontSize: 11,
    marginTop: 3,
  },

  botaoAtualizar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: C.azulClaro,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  // CONTEÚDO

  scroll: {
    flex: 1,
  },

  conteudo: {
    paddingHorizontal: 17,
    paddingTop: 25,
    paddingBottom: 35,
  },

  introducao: {
    marginBottom: 20,
  },

  tituloSecao: {
    color: C.texto,
    fontSize: 21,
    fontWeight: '800',
  },

  descricao: {
    color: C.secundario,
    fontSize: 13,
    marginTop: 6,
    lineHeight: 19,
  },

  buscaContainer: {
    height: 52,
    backgroundColor: C.branco,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    gap: 10,
    borderWidth: 1,
    borderColor: C.borda,
  },

  inputBusca: {
    flex: 1,
    color: C.texto,
    fontSize: 13,
  },

  contagemContainer: {
    marginTop: 20,
    marginBottom: 12,
  },

  contagemTexto: {
    color: C.secundario,
    fontSize: 12,
    fontWeight: '700',
  },

  // CARD DO PACIENTE

  cardPaciente: {
    backgroundColor: C.branco,
    borderRadius: 19,
    padding: 15,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.borda,
  },

  avatar: {
    width: 51,
    height: 51,
    borderRadius: 17,
    backgroundColor: C.azulClaro,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },

  infoPaciente: {
    flex: 1,
  },

  nomePaciente: {
    color: C.texto,
    fontSize: 14,
    fontWeight: '800',
  },

  emailPaciente: {
    color: C.secundario,
    fontSize: 11,
    marginTop: 4,
  },

  idPaciente: {
    color: C.azul,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 5,
  },

  // ESTADO VAZIO

  vazio: {
    backgroundColor: C.branco,
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    marginTop: 15,
  },

  vazioTitulo: {
    color: C.texto,
    fontWeight: '800',
    fontSize: 15,
    marginTop: 15,
  },

  vazioDescricao: {
    color: C.secundario,
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 8,
  },

  // PERFIL DO PACIENTE

  perfilCard: {
    backgroundColor: C.branco,
    borderRadius: 22,
    padding: 23,
    alignItems: 'center',
    marginBottom: 17,
  },

  avatarGrande: {
    width: 76,
    height: 76,
    borderRadius: 25,
    backgroundColor: C.azulClaro,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },

  perfilNome: {
    color: C.texto,
    fontSize: 19,
    fontWeight: '800',
  },

  perfilEmail: {
    color: C.secundario,
    fontSize: 12,
    marginTop: 5,
  },

  perfilId: {
    color: C.azul,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 8,
  },

  // SEÇÕES

  cardSecao: {
    backgroundColor: C.branco,
    borderRadius: 19,
    padding: 17,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: C.borda,
  },

  tituloCard: {
    color: C.texto,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 17,
  },

  campo: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.borda,
  },

  campoTitulo: {
    color: C.secundario,
    fontSize: 11,
    marginBottom: 5,
  },

  campoValor: {
    color: C.texto,
    fontSize: 13,
    fontWeight: '600',
  },

  semDados: {
    color: C.secundario,
    fontSize: 12,
    lineHeight: 19,
  },

  // FREQUÊNCIA CARDÍACA

  bpmNumero: {
    color: C.rosa,
    fontSize: 35,
    fontWeight: '800',
  },

  bpmUnidade: {
    fontSize: 15,
    fontWeight: '600',
  },

  dataMedicao: {
    color: C.secundario,
    fontSize: 11,
    marginTop: 5,
  },

  // EPISÓDIOS

  episodio: {
    borderTopWidth: 1,
    borderTopColor: C.borda,
    paddingTop: 12,
    marginTop: 10,
  },

  episodioTitulo: {
    color: C.azul,
    fontWeight: '800',
    fontSize: 13,
    marginBottom: 5,
  },

  // CARREGAMENTO

  carregando: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 70,
  },

  carregandoDetalhes: {
    paddingVertical: 60,
    alignItems: 'center',
  },

  carregandoTexto: {
    color: C.secundario,
    fontSize: 12,
    marginTop: 12,
  },

  // ERROS

  erroContainer: {
    alignItems: 'center',
    padding: 25,
    backgroundColor: C.branco,
    borderRadius: 20,
  },

  erroTexto: {
    color: C.texto,
    textAlign: 'center',
    marginTop: 10,
    fontSize: 13,
  },

  botaoTentar: {
    backgroundColor: C.azul,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 11,
    marginTop: 17,
  },

  botaoTentarTexto: {
    color: C.branco,
    fontSize: 12,
    fontWeight: '700',
  },
});
