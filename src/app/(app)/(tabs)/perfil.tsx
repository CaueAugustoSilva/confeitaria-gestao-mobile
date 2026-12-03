import { Ionicons } from '@expo/vector-icons';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEffect, useState } from 'react';

import { Button } from '../../../components/Button';
import { Card } from '../../../components/Card';
import { TextField } from '../../../components/TextField';
import { colors } from '../../../constants/theme';
import { useAuth } from '../../../contexts/AuthContext';
import { useData } from '../../../contexts/DataContext';
import { supabaseConfigurado } from '../../../services/supabase';
import { avisar, confirmar } from '../../../utils/dialogs';
import { haptico } from '../../../utils/feedback';

export default function PerfilScreen() {
  const { user, signOut, updateProfile, changePassword } = useAuth();
  const [nome, setNome] = useState(user?.nome ?? '');
  const [negocio, setNegocio] = useState(user?.negocio ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarNovaSenha, setConfirmarNovaSenha] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [salvandoSenha, setSalvandoSenha] = useState(false);
  const [erroPerfil, setErroPerfil] = useState('');
  const [erroSenha, setErroSenha] = useState('');

  useEffect(() => {
    setNome(user?.nome ?? '');
    setNegocio(user?.negocio ?? '');
    setEmail(user?.email ?? '');
  }, [user?.nome, user?.negocio, user?.email]);

  async function salvarPerfil() {
    setErroPerfil('');
    if (nome.trim().length < 2) return setErroPerfil('Informe um nome com pelo menos 2 caracteres.');
    if (negocio.trim().length < 2) return setErroPerfil('Informe o nome da confeitaria.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setErroPerfil('Informe um e-mail válido.');
    setSalvando(true);
    try {
      const emailAlterado = email.trim().toLowerCase() !== user?.email.toLowerCase();
      await updateProfile({ nome, negocio, email });
      haptico.sucesso();
      avisar('Perfil atualizado', emailAlterado && supabaseConfigurado
        ? 'Dados salvos. Confira seu e-mail: o Supabase pode solicitar confirmação do novo endereço.'
        : 'Seus dados foram salvos com sucesso.');
    } catch (e) {
      setErroPerfil(e instanceof Error ? e.message : 'Não foi possível salvar o perfil.');
    } finally { setSalvando(false); }
  }

  async function salvarSenha() {
    setErroSenha('');
    if (!senhaAtual) return setErroSenha('Digite sua senha atual.');
    if (novaSenha.length < 6) return setErroSenha('A nova senha deve ter pelo menos 6 caracteres.');
    if (novaSenha === senhaAtual) return setErroSenha('Escolha uma senha diferente da atual.');
    if (novaSenha !== confirmarNovaSenha) return setErroSenha('A confirmação não corresponde à nova senha.');
    setSalvandoSenha(true);
    try {
      await changePassword(senhaAtual, novaSenha);
      setSenhaAtual(''); setNovaSenha(''); setConfirmarNovaSenha('');
      haptico.sucesso();
      avisar('Senha alterada', 'Use sua nova senha no próximo login.');
    } catch (e) {
      setErroSenha(e instanceof Error ? e.message : 'Não foi possível alterar a senha.');
    } finally { setSalvandoSenha(false); }
  }
  const { produtos, ingredientes, lancamentos } = useData();

  function confirmarSaida() {
    haptico.toque();
    confirmar('Sair da conta', 'Deseja encerrar a sessão neste aparelho?', 'Sair', async () => {
      try {
        await signOut();
      } catch (e) {
        avisar('Não foi possível sair', e instanceof Error ? e.message : 'Tente novamente.');
      }
    });
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      <View style={styles.avatar}>
        <Ionicons name="person" size={40} color="#fff" />
      </View>
      <Text style={styles.nome}>{user?.nome}</Text>
      <Text style={styles.negocio}>{user?.negocio}</Text>
      <Text style={styles.email}>{user?.email}</Text>

      <Card style={styles.card}>
        <Text style={styles.sobreTitulo}>Editar minha conta</Text>
        <TextField label="Seu nome" value={nome} onChangeText={setNome} autoCapitalize="words" />
        <TextField label="Nome da confeitaria" value={negocio} onChangeText={setNegocio} />
        <TextField label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        {erroPerfil ? <Text style={styles.erro}>{erroPerfil}</Text> : null}
        <Button title="Salvar alterações" loading={salvando} onPress={() => void salvarPerfil()} />
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sobreTitulo}>Alterar senha</Text>
        <TextField label="Senha atual" value={senhaAtual} onChangeText={setSenhaAtual} secureTextEntry autoCapitalize="none" />
        <TextField label="Nova senha" value={novaSenha} onChangeText={setNovaSenha} secureTextEntry autoCapitalize="none" hint="Mínimo de 6 caracteres" />
        <TextField label="Confirmar nova senha" value={confirmarNovaSenha} onChangeText={setConfirmarNovaSenha} secureTextEntry autoCapitalize="none" />
        {erroSenha ? <Text style={styles.erro}>{erroSenha}</Text> : null}
        <Button title="Atualizar senha" variant="secondary" loading={salvandoSenha} onPress={() => void salvarSenha()} />
      </Card>

      <Card style={styles.card}>
        <Linha rotulo="Produtos no catálogo" valor={produtos.items.length} />
        <Linha rotulo="Ingredientes cadastrados" valor={ingredientes.items.length} />
        <Linha rotulo="Lançamentos financeiros" valor={lancamentos.items.length} />
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sobreTitulo}>Seus dados</Text>
        <Text style={styles.sobre}>{supabaseConfigurado
          ? 'Modo nuvem: os registros são armazenados no Supabase com acesso restrito à sua conta.'
          : 'Modo local: seus dados e fotos ficam salvos neste aparelho, separados por usuário. Faça backup antes de desinstalar: a desinstalação pode apagá-los.'}</Text>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sobreTitulo}>Sobre os preços dos ingredientes</Text>
        <Text style={styles.sobre}>
          Ao incluir um ingrediente novo, o app busca um preço de referência. Esses valores são estimativas e variam por
          região e marca: ajuste para o preço que você realmente paga para ter custos exatos.
        </Text>
      </Card>

      <Button title="Sair da conta" variant="danger" onPress={confirmarSaida} style={{ marginTop: 8 }} />
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor: number }) {
  return (
    <View style={styles.linha}>
      <Text style={styles.linhaRotulo}>{rotulo}</Text>
      <Text style={styles.linhaValor}>{valor}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32, alignItems: 'stretch' },
  avatar: {
    alignSelf: 'center',
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  nome: { textAlign: 'center', fontSize: 22, fontWeight: '800', color: colors.choco, marginTop: 12 },
  negocio: { textAlign: 'center', color: colors.primaryDark, fontWeight: '600' },
  email: { textAlign: 'center', color: colors.muted, marginBottom: 20 },
  card: { marginBottom: 14 },
  linha: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  linhaRotulo: { color: colors.muted },
  linhaValor: { fontWeight: '800', color: colors.text },
  sobreTitulo: { fontWeight: '700', color: colors.choco, marginBottom: 6 },
  sobre: { color: colors.muted, lineHeight: 20 },
  erro: { color: colors.danger, marginBottom: 10, fontSize: 13 },
});
