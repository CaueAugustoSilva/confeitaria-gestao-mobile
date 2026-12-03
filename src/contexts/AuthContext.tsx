import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as cloud from '../services/cloudAuthService';
import * as local from '../services/localAuthService';
import { sessionStore } from '../services/storage';
import { supabase, supabaseConfigurado } from '../services/supabase';
import type { User } from '../types';

type AuthValue = {
  user: User | null;
  loading: boolean;
  signIn: (email: string, senha: string) => Promise<void>;
  signUp: (dados: { nome: string; negocio: string; email: string; senha: string }) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (dados: { nome: string; negocio: string; email: string }) => Promise<void>;
  changePassword: (senhaAtual: string, novaSenha: string) => Promise<void>;
};
const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const operando = useRef(false);

  useEffect(() => {
    let ativo = true;
    const inicializar = async () => {
      try {
        if (supabaseConfigurado) {
          const { data, error } = await supabase.auth.getSession();
          if (error) throw error;
          if (ativo) setUser(data.session ? cloud.paraUsuario(data.session.user) : null);
        } else {
          await local.garantirContaDemo();
          const id = await sessionStore.get();
          const salvo = id ? await local.obterUsuario(id) : null;
          if (id && !salvo) await sessionStore.clear();
          if (ativo) setUser(salvo);
        }
      } catch {
        if (ativo) setUser(null);
      } finally {
        if (ativo) setLoading(false);
      }
    };
    void inicializar();
    if (!supabaseConfigurado) return () => { ativo = false; };
    const { data: assinatura } = supabase.auth.onAuthStateChange((_evento, sessao) => {
      if (ativo && !operando.current) setUser(sessao ? cloud.paraUsuario(sessao.user) : null);
    });
    return () => { ativo = false; assinatura.subscription.unsubscribe(); };
  }, []);

  const signIn = useCallback(async (email: string, senha: string) => {
    operando.current = true;
    try {
      const novo = supabaseConfigurado ? await cloud.entrar(email, senha) : await local.entrar(email, senha);
      if (!supabaseConfigurado) await sessionStore.set(novo.id);
      setUser(novo);
    } finally { operando.current = false; }
  }, []);

  const signUp = useCallback(async (dados: { nome: string; negocio: string; email: string; senha: string }) => {
    operando.current = true;
    try {
      const novo = supabaseConfigurado ? await cloud.cadastrar(dados) : await local.cadastrar(dados);
      if (!supabaseConfigurado) await sessionStore.set(novo.id);
      setUser(novo);
    } finally { operando.current = false; }
  }, []);

  const signOut = useCallback(async () => {
    operando.current = true;
    try {
      if (supabaseConfigurado) await cloud.sair();
      else await sessionStore.clear();
      setUser(null);
    } finally { operando.current = false; }
  }, []);

  const updateProfile = useCallback(async (dados: { nome: string; negocio: string; email: string }) => {
    if (!user) throw new Error('Você precisa entrar novamente.');
    const atualizado = supabaseConfigurado
      ? await cloud.atualizarPerfil(dados)
      : await local.atualizarPerfil(user.id, dados);
    setUser(atualizado);
  }, [user]);

  const changePassword = useCallback(async (senhaAtual: string, novaSenha: string) => {
    if (!user) throw new Error('Você precisa entrar novamente.');
    if (supabaseConfigurado) await cloud.alterarSenha(user.email, senhaAtual, novaSenha);
    else await local.alterarSenha(user.id, senhaAtual, novaSenha);
  }, [user]);

  const value = useMemo(() => ({ user, loading, signIn, signUp, signOut, updateProfile, changePassword }), [user, loading, signIn, signUp, signOut, updateProfile, changePassword]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return value;
}
