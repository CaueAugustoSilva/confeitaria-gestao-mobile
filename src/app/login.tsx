import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../components/Button';
import { FormScreen } from '../components/FormScreen';
import { TextField } from '../components/TextField';
import { colors } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { CONTA_DEMO } from '../services/authService';
import { supabaseConfigurado } from '../services/supabase';
import { haptico } from '../utils/feedback';
import { validarLogin, type ErrosCampos } from '../utils/validation';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState<ErrosCampos>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function entrar(emailAlvo = email, senhaAlvo = senha) {
    if (carregando) return;
    setErroGeral(null);
    const validacao = validarLogin(emailAlvo, senhaAlvo);
    setErros(validacao);
    if (Object.keys(validacao).length > 0) {
      haptico.erro();
      setErroGeral('Preencha os campos corretamente.');
      return;
    }
    setCarregando(true);
    try {
      await signIn(emailAlvo, senhaAlvo);
      haptico.sucesso();
      // a rota protegida leva o usuário às telas internas assim que a sessão existe
    } catch (e) {
      haptico.erro();
      setErroGeral(e instanceof Error ? e.message : 'Não foi possível entrar.');
      setCarregando(false);
    }
  }

  return (
    <FormScreen semCabecalho larguraMaxima={440}>
      <View style={styles.header}>
        <View style={styles.logo}>
          <Ionicons name="cafe" size={40} color="#fff" />
        </View>
        <Text style={styles.titulo}>Confeitaria Gestão</Text>
        <Text style={styles.subtitulo}>Custos, preços e lucro dos seus bolos em um só lugar.</Text>
      </View>

      {erroGeral ? (
        <View style={styles.erroBox} accessibilityRole="alert">
          <Ionicons name="alert-circle" size={18} color={colors.danger} />
          <Text style={styles.erroTexto}>{erroGeral}</Text>
        </View>
      ) : null}

      <TextField
        label="E-mail"
        placeholder="voce@email.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        value={email}
        onChangeText={setEmail}
        error={erros.email}
      />
      <TextField
        label="Senha"
        placeholder="Sua senha"
        secureTextEntry
        autoCapitalize="none"
        value={senha}
        onChangeText={setSenha}
        onSubmitEditing={() => entrar()}
        error={erros.senha}
      />

      <Button title="Entrar" onPress={() => entrar()} loading={carregando} />
      <Button
        title="Entrar como demonstração"
        variant="ghost"
        onPress={() => {
          setEmail(CONTA_DEMO.email);
          setSenha(CONTA_DEMO.senha);
          setErros({});
          setErroGeral(null);
          void entrar(CONTA_DEMO.email, CONTA_DEMO.senha);
        }}
        loading={carregando}
        style={{ marginTop: 8 }}
      />
      <Text style={styles.dicaDemo}>{supabaseConfigurado ? 'Conta de teste no Supabase (necessita projeto configurado).' : 'Modo local · acesso imediato, inclusive sem internet.'}</Text>

      <View style={styles.rodape}>
        <Text style={styles.rodapeTexto}>Ainda não tem conta? </Text>
        <Link href="/cadastro" style={styles.link}>
          Cadastre-se
        </Link>
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', marginTop: 24, marginBottom: 28 },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  titulo: { fontSize: 26, fontWeight: '800', color: colors.choco },
  subtitulo: { color: colors.muted, textAlign: 'center', marginTop: 4 },
  erroBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.dangerSoft,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  erroTexto: { color: colors.danger, flex: 1 },
  dicaDemo: { textAlign: 'center', fontSize: 12, color: colors.muted, marginTop: 4 },
  rodape: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  rodapeTexto: { color: colors.muted },
  link: { color: colors.primary, fontWeight: '700' },
});
