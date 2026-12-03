import type { AuthError as SupabaseAuthError, User as SupabaseUser } from '@supabase/supabase-js';

import type { User } from '../types';
import { semearDadosDemo } from './seedService';
import { supabase } from './supabase';

export const CONTA_DEMO = {
  nome: 'Confeiteira Demo',
  negocio: 'Doce Demo Confeitaria',
  email: 'demo@confeitaria.com',
  senha: '123456',
};

export class AuthError extends Error {}

function traduzir(erro: SupabaseAuthError): string {
  const codigo = erro.code ?? '';
  const msg = erro.message.toLowerCase();
  if (codigo === 'invalid_credentials' || msg.includes('invalid login')) return 'E-mail ou senha incorretos.';
  if (codigo === 'email_not_confirmed') return 'Confirme seu e-mail antes de entrar.';
  if (codigo === 'user_already_exists' || msg.includes('already registered')) return 'Já existe uma conta com este e-mail.';
  if (codigo === 'weak_password') return 'A senha é fraca demais. Use ao menos 6 caracteres.';
  if (codigo === 'over_request_rate_limit' || codigo === 'over_email_send_rate_limit' || erro.status === 429) {
    return 'Muitas tentativas. Aguarde um instante e tente de novo.';
  }
  if (erro.name === 'AuthRetryableFetchError' || msg.includes('network') || msg.includes('fetch')) {
    return 'Sem conexão com o servidor. Verifique a internet e tente de novo.';
  }
  return erro.message;
}

export function paraUsuario(u: SupabaseUser): User {
  const meta = (u.user_metadata ?? {}) as { nome?: string; negocio?: string };
  const email = u.email ?? '';
  return {
    id: u.id,
    email,
    nome: meta.nome ?? email.split('@')[0],
    negocio: meta.negocio ?? 'Minha confeitaria',
  };
}

export async function cadastrar(dados: { nome: string; negocio: string; email: string; senha: string }): Promise<User> {
  const { data, error } = await supabase.auth.signUp({
    email: dados.email.trim().toLowerCase(),
    password: dados.senha,
    options: { data: { nome: dados.nome.trim(), negocio: dados.negocio.trim() } },
  });
  if (error) throw new AuthError(traduzir(error));
  if (!data.user || !data.session) {
    // projeto com confirmação de e-mail ligada: a conta existe, mas ainda não há sessão
    throw new AuthError('Conta criada! Confirme o e-mail que enviamos para poder entrar.');
  }
  return paraUsuario(data.user);
}

export async function entrar(emailBruto: string, senha: string): Promise<User> {
  const email = emailBruto.trim().toLowerCase();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (!error && data.user) return paraUsuario(data.user);

  // A conta de demonstração é criada (com dados de exemplo) na primeira vez que alguém a usa
  const ehDemo = email === CONTA_DEMO.email && senha === CONTA_DEMO.senha;
  if (error && ehDemo && (error.code === 'invalid_credentials' || error.message.toLowerCase().includes('invalid login'))) {
    const novo = await cadastrar(CONTA_DEMO);
    try {
      await semearDadosDemo();
    } catch {
      // se o exemplo falhar, a conta continua utilizável (só começa vazia)
    }
    return novo;
  }
  throw new AuthError(error ? traduzir(error) : 'Não foi possível entrar.');
}

export async function sair(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw new AuthError(traduzir(error));
}

/** Metadados e e-mail da conta no Supabase Auth. */
export async function atualizarPerfil(dados: { nome: string; negocio: string; email: string }): Promise<User> {
  const { data: atual, error: erroAtual } = await supabase.auth.getUser();
  if (erroAtual || !atual.user) throw new AuthError('Sessão inválida. Entre novamente.');
  const novoEmail = dados.email.trim().toLowerCase();
  const alterouEmail = novoEmail !== (atual.user.email ?? '').toLowerCase();
  const { data, error } = await supabase.auth.updateUser({
    data: { nome: dados.nome.trim(), negocio: dados.negocio.trim() },
    ...(alterouEmail ? { email: novoEmail } : {}),
  });
  if (error) throw new AuthError(traduzir(error));
  if (!data.user) throw new AuthError('Não foi possível atualizar o perfil.');
  // O Supabase pode exigir confirmação do novo endereço antes de alterar o e-mail da sessão.
  return paraUsuario(data.user);
}

export async function alterarSenha(email: string, senhaAtual: string, novaSenha: string): Promise<void> {
  const { error: erroCredencial } = await supabase.auth.signInWithPassword({ email, password: senhaAtual });
  if (erroCredencial) throw new AuthError('Senha atual incorreta.');
  const { error } = await supabase.auth.updateUser({ password: novaSenha });
  if (error) throw new AuthError(traduzir(error));
}
