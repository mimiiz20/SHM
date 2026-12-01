
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Animated,
  Easing,
  TextInput,
  Pressable,
  Alert,
} from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import {
  initializeDatabase,
  cadastrarPaciente,
  definirUsuarioLogado,
} from '../database/database';

export default function Cadastro() {

  // ============================================================
  // DADOS DO USUÁRIO
  // ============================================================

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');

  // ============================================================
  // TERMOS E PRIVACIDADE
  // ============================================================

  const [aceitouTermos, setAceitouTermos] = useState(false);
  const [aceitouPrivacidade, setAceitouPrivacidade] = useState(false);

  // ============================================================
  // ESTADOS DO CADASTRO
  // ============================================================

  const [bancoPronto, setBancoPronto] = useState(false);
  const [cadastrando, setCadastrando] = useState(false);

  // ============================================================
  // ANIMAÇÃO DOS ARCOS
  // ============================================================

  const arc1 = useRef(new Animated.Value(0)).current;
  const arc2 = useRef(new Animated.Value(0)).current;
  const arc3 = useRef(new Animated.Value(0)).current;

  // ============================================================
  // ANIMAÇÃO DO TÍTULO
  // ============================================================

  const titleTranslate = useRef(new Animated.Value(-80)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleScale = useRef(new Animated.Value(0.88)).current;

  // ============================================================
  // ANIMAÇÃO DO CARD
  // ============================================================

  const cardTranslate = useRef(new Animated.Value(45)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;

  // ============================================================
  // INICIALIZAÇÃO DO BANCO
  // ============================================================

  useEffect(() => {
    let ativo = true;

    const prepararBanco = async () => {
      try {
        await initializeDatabase();

        if (ativo) {
          setBancoPronto(true);
          console.log('Banco pronto para cadastro.');
        }

      } catch (error) {
        console.error('Erro ao inicializar banco:', error);

        if (ativo) {
          Alert.alert(
            'Erro no banco de dados',
            'Não foi possível preparar o banco. Feche e abra o aplicativo novamente.'
          );
        }
      }
    };

    prepararBanco();

    return () => {
      ativo = false;
    };
  }, []);

  // ============================================================
  // INÍCIO DAS ANIMAÇÕES
  // ============================================================

  useEffect(() => {

    const animateArc = (animation, duration, delay = 0) => {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.delay(delay),

          Animated.timing(animation, {
            toValue: 1,
            duration: duration / 2,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),

          Animated.timing(animation, {
            toValue: 0,
            duration: duration / 2,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );

      loop.start();

      return loop;
    };

    const loop1 = animateArc(arc1, 9000);
    const loop2 = animateArc(arc2, 12000, 1000);
    const loop3 = animateArc(arc3, 15000, 2000);

    // TÍTULO

    const animacaoTitulo = Animated.parallel([
      Animated.timing(titleTranslate, {
        toValue: 0,
        duration: 900,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),

      Animated.timing(titleOpacity, {
        toValue: 1,
        duration: 650,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),

      Animated.sequence([
        Animated.timing(titleScale, {
          toValue: 1.06,
          duration: 550,
          easing: Easing.out(Easing.back(1.5)),
          useNativeDriver: true,
        }),

        Animated.spring(titleScale, {
          toValue: 1,
          friction: 6,
          tension: 80,
          useNativeDriver: true,
        }),
      ]),
    ]);

    animacaoTitulo.start();

    // CARD

    const animacaoCard = Animated.parallel([
      Animated.timing(cardTranslate, {
        toValue: 0,
        duration: 700,
        delay: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),

      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 600,
        delay: 500,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]);

    animacaoCard.start();

    return () => {
      loop1.stop();
      loop2.stop();
      loop3.stop();

      animacaoTitulo.stop();
      animacaoCard.stop();
    };

  }, []);

  // ============================================================
  // MOVIMENTO DOS ARCOS
  // ============================================================

  const moveArc1 = arc1.interpolate({
    inputRange: [0, 1],
    outputRange: [-20, 25],
  });

  const moveArc2 = arc2.interpolate({
    inputRange: [0, 1],
    outputRange: [25, -30],
  });

  const moveArc3 = arc3.interpolate({
    inputRange: [0, 1],
    outputRange: [-15, 35],
  });

  // ============================================================
  // CADASTRAR PACIENTE
  // ============================================================

  const cadastrarUsuario = async () => {

    if (cadastrando) return;

    try {

      // ----------------------------------------------------------
      // VERIFICAR INICIALIZAÇÃO
      // ----------------------------------------------------------

      if (!bancoPronto) {
        Alert.alert(
          'Aguarde',
          'O banco de dados ainda está sendo inicializado.'
        );

        return;
      }

      // ----------------------------------------------------------
      // VALIDAR CAMPOS
      // ----------------------------------------------------------

      const nomeFinal = nome.trim();
      const emailFinal = email.trim().toLowerCase();
      const senhaFinal = senha;

      if (!nomeFinal || !emailFinal || !senhaFinal.trim()) {
        Alert.alert(
          'Campos obrigatórios',
          'Preencha todos os campos.'
        );

        return;
      }

      if (!emailFinal.includes('@') || !emailFinal.includes('.')) {
        Alert.alert(
          'E-mail inválido',
          'Digite um endereço de e-mail válido.'
        );

        return;
      }

      if (!aceitouTermos || !aceitouPrivacidade) {
        Alert.alert(
          'Atenção',
          'É necessário aceitar os Termos de Uso e a Política de Privacidade.'
        );

        return;
      }

      setCadastrando(true);

      // ----------------------------------------------------------
      // GARANTIR QUE O BANCO ESTEJA INICIALIZADO
      // ----------------------------------------------------------

      await initializeDatabase();

      // ----------------------------------------------------------
      // CADASTRAR PACIENTE
      // ----------------------------------------------------------
      // A função cadastra automaticamente como:
      // tipo_usuario = 'paciente'
      // ----------------------------------------------------------

      const usuario = await cadastrarPaciente({
        nome: nomeFinal,
        email: emailFinal,
        senha: senhaFinal,
      });

      const usuarioId = usuario.id;

      console.log('Paciente cadastrado:', usuarioId);

      // ----------------------------------------------------------
      // CRIAR SESSÃO
      // ----------------------------------------------------------
      // onboarding_concluido = 0
      // ----------------------------------------------------------

      await definirUsuarioLogado(usuarioId, 0);

      console.log('Sessão criada:', usuarioId);
      console.log('Onboarding ainda não concluído.');

      // ----------------------------------------------------------
      // IR PARA O QUESTIONÁRIO
      // ----------------------------------------------------------

      router.push({
        pathname: '/batisono',
        params: {
          usuarioId: String(usuarioId),
        },
      });

    } catch (error) {

      console.error('Erro ao cadastrar usuário:', error);

      const mensagemErro = String(
        error?.message || ''
      );

      if (
        mensagemErro.includes('UNIQUE') ||
        mensagemErro.includes('usuarios.email')
      ) {
        Alert.alert(
          'E-mail já cadastrado',
          'Este e-mail já está sendo utilizado por outra conta.'
        );

      } else {
        Alert.alert(
          'Erro no cadastro',
          'Não foi possível realizar o cadastro. Verifique sua conexão com o banco de dados e tente novamente.'
        );
      }

    } finally {
      setCadastrando(false);
    }
  };

  // ============================================================
  // INTERFACE
  // ============================================================

  return (

    <View style={styles.container}>

      {/* ========================================================
          FUNDO
      ======================================================== */}

      <LinearGradient
        colors={[
          '#899EEB',
          '#AAB9EF',
          '#C8CFED',
          '#E3E1D2',
          '#FFF5B8',
        ]}
        locations={[0, 0.25, 0.52, 0.78, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* ========================================================
          ARCOS
      ======================================================== */}

      <Animated.View
        pointerEvents="none"
        style={[
          styles.arc,
          styles.arcOne,
          {
            transform: [
              { translateX: moveArc1 },
              { rotate: '18deg' },
            ],
          },
        ]}
      />

      <Animated.View
        pointerEvents="none"
        style={[
          styles.arc,
          styles.arcTwo,
          {
            transform: [
              { translateX: moveArc2 },
              { rotate: '-20deg' },
            ],
          },
        ]}
      />

      <Animated.View
        pointerEvents="none"
        style={[
          styles.arc,
          styles.arcThree,
          {
            transform: [
              { translateX: moveArc3 },
              { rotate: '12deg' },
            ],
          },
        ]}
      />

      {/* ========================================================
          CONTEÚDO
      ======================================================== */}

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >

        {/* ======================================================
            TÍTULO
        ====================================================== */}

        <Animated.View
          style={{
            opacity: titleOpacity,
            transform: [
              { translateX: titleTranslate },
              { scale: titleScale },
            ],
          }}
        >

          <Text style={styles.title}>
            CADASTRO
          </Text>

        </Animated.View>

        <Text style={styles.text}>
          Informe seus dados
        </Text>

        {/* ======================================================
            CARD
        ====================================================== */}

        <Animated.View
          style={[
            styles.card,
            {
              opacity: cardOpacity,
              transform: [
                { translateY: cardTranslate },
              ],
            },
          ]}
        >

          {/* NOME */}

          <Text style={styles.cardInfo}>
            NOME
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Digite seu nome"
            placeholderTextColor="#999"
            value={nome}
            onChangeText={setNome}
            autoCapitalize="words"
            editable={!cadastrando}
          />

          {/* EMAIL */}

          <Text style={styles.cardInfo}>
            EMAIL
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Digite seu email"
            placeholderTextColor="#999"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
            editable={!cadastrando}
          />

          {/* SENHA */}

          <Text style={styles.cardInfo}>
            SENHA
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Digite sua senha"
            placeholderTextColor="#999"
            secureTextEntry
            value={senha}
            onChangeText={setSenha}
            editable={!cadastrando}
          />

          {/* ====================================================
              PRIVACIDADE
          ==================================================== */}

          <View style={styles.privacyContainer}>

            {/* TERMOS */}

            <Pressable
              style={styles.checkRow}
              disabled={cadastrando}
              onPress={() => setAceitouTermos(valor => !valor)}
            >

              <View
                style={[
                  styles.checkbox,
                  aceitouTermos && styles.checkboxChecked,
                ]}
              >

                {aceitouTermos && (
                  <Text style={styles.check}>✓</Text>
                )}

              </View>

              <Text style={styles.privacyText}>
                Li e concordo com os Termos de Uso.
              </Text>

            </Pressable>

            {/* PRIVACIDADE */}

            <Pressable
              style={styles.checkRow}
              disabled={cadastrando}
              onPress={() => setAceitouPrivacidade(valor => !valor)}
            >

              <View
                style={[
                  styles.checkbox,
                  aceitouPrivacidade && styles.checkboxChecked,
                ]}
              >

                {aceitouPrivacidade && (
                  <Text style={styles.check}>✓</Text>
                )}

              </View>

              <Text style={styles.privacyText}>
                Li e concordo com a Política de Privacidade.
              </Text>

            </Pressable>

          </View>

          {/* ====================================================
              BOTÃO CONTINUAR
          ==================================================== */}

          <TouchableOpacity
            style={[
              styles.nextButton,

              (!aceitouTermos ||
                !aceitouPrivacidade ||
                !bancoPronto ||
                cadastrando) && styles.nextButtonDisabled,
            ]}
            activeOpacity={0.85}
            disabled={
              !aceitouTermos ||
              !aceitouPrivacidade ||
              !bancoPronto ||
              cadastrando
            }
            onPress={cadastrarUsuario}
          >

            <Text style={styles.nextButtonText}>
              {cadastrando
                ? 'CADASTRANDO...'
                : !bancoPronto
                  ? 'AGUARDE...'
                  : 'CONTINUAR'}
            </Text>

          </TouchableOpacity>

        </Animated.View>

      </ScrollView>

    </View>
  );
}

// ============================================================
// ESTILOS
// ============================================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    overflow: 'hidden',
  },

  scroll: {
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
    alignItems: 'center',
  },

  // ARCOS

  arc: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.20)',
    borderRadius: 300,
  },

  arcOne: {
    width: 480,
    height: 480,
    top: -210,
    right: -180,
  },

  arcTwo: {
    width: 390,
    height: 390,
    top: 180,
    left: -230,
    borderColor: 'rgba(255,255,255,0.14)',
  },

  arcThree: {
    width: 600,
    height: 600,
    bottom: -350,
    right: -280,
    borderColor: 'rgba(255,255,255,0.17)',
  },

  // TÍTULO

  title: {
    fontSize: 45,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 15,
  },

  text: {
    fontSize: 20,
    color: '#30364D',
    marginBottom: 30,
  },

  // CARD

  card: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: 20,
    padding: 24,

    shadowColor: '#30364D',
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.10,
    shadowRadius: 12,
    elevation: 4,
  },

  cardInfo: {
    fontSize: 22,
    fontWeight: '700',
    color: '#30364D',
    marginBottom: 14,
  },

  input: {
    width: '100%',
    height: 50,
    backgroundColor: '#F5F6FA',
    borderWidth: 1,
    borderColor: '#D8DCF0',
    borderRadius: 12,
    paddingHorizontal: 15,
    fontSize: 16,
    color: '#30364D',
    marginBottom: 18,
  },

  // PRIVACIDADE

  privacyContainer: {
    width: '100%',
    marginTop: 5,
    marginBottom: 20,
  },

  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },

  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 2,
    borderColor: '#899EEB',
    borderRadius: 6,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  checkboxChecked: {
    backgroundColor: '#899EEB',
  },

  check: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  privacyText: {
    flex: 1,
    fontSize: 13,
    color: '#555B72',
    lineHeight: 19,
  },

  // BOTÃO

  nextButton: {
    width: '100%',
    height: 64,
    backgroundColor: '#F0D060',
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },

  nextButtonDisabled: {
    backgroundColor: '#B8BDD0',
    opacity: 1,
  },

  nextButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 1,
  },

});
