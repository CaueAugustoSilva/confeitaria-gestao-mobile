import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../components/Button';
import { FormScreen } from '../components/FormScreen';
import { TextField } from '../components/TextField';
import { colors } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { haptico } from '../utils/feedback';
import { validarCadastro, type ErrosCampos } from '../utils/validation';

export default function CadastroScreen() {
  const { signUp } = useAuth();
  const [nome, setNome] = useState('');
  const [negocio, setNegocio] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [erros, setErros] = useState<ErrosCampos>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function cadastrar() {
    setErroGeral(null);
    const validacao = validarCadastro(nome, negocio, email, senha, confirmar);
    setErros(validacao);
    if (Object.keys(validacao).length > 0) {
      haptico.erro();
      return;
    }
    setCarregando(true);
    try {
      await signUp({ nome, negocio, email, senha });
      haptico.sucesso();
    } catch (e) {
      haptico.erro();
      setErroGeral(e instanceof Error ? e.message : 'Não foi possível criar a conta.');
      setCarregando(false);
    }
  }

  return (
    <FormScreen semCabecalho larguraMaxima={440}>
      <Text style={styles.titulo}>Criar conta de vendedor</Text>
      <Text style={styles.subtitulo}>Cadastre sua confeitaria para montar o catálogo e controlar seus custos.</Text>

      {erroGeral ? <Text style={styles.erroGeral}>{erroGeral}</Text> : null}

      <TextField label="Seu nome" value={nome} onChangeText={setNome} error={erros.nome} autoCapitalize="words" />
      <TextField label="Nome da confeitaria" value={negocio} onChangeText={setNegocio} error={erros.negocio} autoCapitalize="words" />
      <TextField
        label="E-mail"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        value={email}
        onChangeText={setEmail}
        error={erros.email}
      />
      <TextField label="Senha" secureTextEntry autoCapitalize="none" value={senha} onChangeText={setSenha} error={erros.senha} hint="Mínimo de 6 caracteres." />
      <TextField
        label="Confirmar senha"
        secureTextEntry
        autoCapitalize="none"
        value={confirmar}
        onChangeText={setConfirmar}
        onSubmitEditing={cadastrar}
        error={erros.confirmar}
      />

      <Button title="Criar conta" onPress={cadastrar} loading={carregando} />

      <View style={styles.rodape}>
        <Text style={styles.rodapeTexto}>Já tem conta? </Text>
        <Link href="/login" style={styles.link}>
          Entrar
        </Link>
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  titulo: { fontSize: 24, fontWeight: '800', color: colors.choco, marginTop: 12 },
  subtitulo: { color: colors.muted, marginTop: 4, marginBottom: 20 },
  erroGeral: {
    backgroundColor: colors.dangerSoft,
    color: colors.danger,
    padding: 12,
    borderRadius: 10,
    marginBottom: 14,
  },
  rodape: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  rodapeTexto: { color: colors.muted },
  link: { color: colors.primary, fontWeight: '700' },
});
