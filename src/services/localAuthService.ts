import * as Crypto from 'expo-crypto';

import type { StoredUser, User } from '../types';
import { novoId } from '../utils/format';
import { semearDadosDemoLocal } from './localSeedService';
import { collectionKey, readJSON, USERS_KEY, writeJSON } from './storage';

export const CONTA_DEMO = {
  nome: 'Confeiteira Demo',
  negocio: 'Doce Demo Confeitaria',
  email: 'demo@confeitaria.com',
  senha: '123456',
};

export class AuthError extends Error {}

async function gerarHash(senha: string, salt: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${senha}`);
}

function publico(u: StoredUser): User {
  return { id: u.id, nome: u.nome, negocio: u.negocio, email: u.email };
}

async function lerUsuarios(): Promise<StoredUser[]> {
  return readJSON<StoredUser[]>(USERS_KEY, []);
}

export async function cadastrar(dados: {
  nome: string;
  negocio: string;
  email: string;
  senha: string;
}): Promise<User> {
  const usuarios = await lerUsuarios();
  const email = dados.email.trim().toLowerCase();
  if (usuarios.some((u) => u.email === email)) {
    throw new AuthError('Já existe uma conta com este e-mail.');
  }
  const salt = Crypto.randomUUID();
  const novo: StoredUser = {
    id: novoId(),
    nome: dados.nome.trim(),
    negocio: dados.negocio.trim(),
    email,
    salt,
    senhaHash: await gerarHash(dados.senha, salt),
  };
  await writeJSON(USERS_KEY, [...usuarios, novo]);
  return publico(novo);
}

export async function entrar(emailBruto: string, senha: string): Promise<User> {
  const email = emailBruto.trim().toLowerCase();
  const usuarios = await lerUsuarios();
  const encontrado = usuarios.find((u) => u.email === email);
  if (!encontrado) throw new AuthError('E-mail ou senha incorretos.');
  const hash = await gerarHash(senha, encontrado.salt);
  if (hash !== encontrado.senhaHash) throw new AuthError('E-mail ou senha incorretos.');
  return publico(encontrado);
}

export async function obterUsuario(id: string): Promise<User | null> {
  const usuarios = await lerUsuarios();
  const u = usuarios.find((x) => x.id === id);
  return u ? publico(u) : null;
}

/** Cria a conta de teste (com dados de exemplo) na primeira execução. */
export async function garantirContaDemo(): Promise<void> {
  const usuarios = await lerUsuarios();
  const demo = usuarios.find((u) => u.email === CONTA_DEMO.email);
  const user = demo ?? await cadastrar(CONTA_DEMO);
  // Marca de inicialização: se o professor excluir os dados na demo, não serão recriados ao reabrir.
  const chave = `@confeitaria:seed:${user.id}`;
  const semeado = await readJSON<boolean>(chave, false);
  if (!semeado) {
    const ingredientesAtuais = await readJSON<unknown[]>(collectionKey(user.id, 'ingredientes'), []);
    if (ingredientesAtuais.length === 0) await semearDadosDemoLocal(user.id);
    await writeJSON(chave, true);
  }
}

/** Altera os dados públicos da conta sem alterar o identificador das coleções. */
export async function atualizarPerfil(
  id: string,
  dados: { nome: string; negocio: string; email: string },
): Promise<User> {
  const usuarios = await lerUsuarios();
  const posicao = usuarios.findIndex((u) => u.id === id);
  if (posicao < 0) throw new AuthError('Conta não encontrada. Entre novamente.');
  const email = dados.email.trim().toLowerCase();
  if (usuarios.some((u) => u.email === email && u.id !== id)) {
    throw new AuthError('Esse e-mail já está cadastrado em outra conta.');
  }
  const atualizado = { ...usuarios[posicao], nome: dados.nome.trim(), negocio: dados.negocio.trim(), email };
  usuarios[posicao] = atualizado;
  await writeJSON(USERS_KEY, usuarios);
  return publico(atualizado);
}

export async function alterarSenha(id: string, senhaAtual: string, novaSenha: string): Promise<void> {
  const usuarios = await lerUsuarios();
  const posicao = usuarios.findIndex((u) => u.id === id);
  if (posicao < 0) throw new AuthError('Conta não encontrada. Entre novamente.');
  const usuario = usuarios[posicao];
  if (await gerarHash(senhaAtual, usuario.salt) !== usuario.senhaHash) {
    throw new AuthError('Senha atual incorreta.');
  }
  const salt = Crypto.randomUUID();
  usuarios[posicao] = { ...usuario, salt, senhaHash: await gerarHash(novaSenha, salt) };
  await writeJSON(USERS_KEY, usuarios);
}
