import * as ImagePicker from 'expo-image-picker';
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { supabase, supabaseConfigurado } from './supabase';

export type OrigemFoto = 'camera' | 'galeria';

export class PermissaoNegadaError extends Error {}

/**
 * Seleciona uma imagem sem abrir o recortador nativo do Android.
 * O recorte com allowsEditing=true pode deixar a seleção presa na tela "CROP".
 */
export async function escolherFoto(origem: OrigemFoto): Promise<string | null> {
  const permissao =
    origem === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permissao.granted) {
    throw new PermissaoNegadaError(
      origem === 'camera'
        ? 'Permita o acesso à câmera nas configurações do aparelho.'
        : 'Permita o acesso às fotos nas configurações do aparelho.',
    );
  }

  const opcoes: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 0.8,
    allowsMultipleSelection: false,
  };

  const resultado =
    origem === 'camera'
      ? await ImagePicker.launchCameraAsync(opcoes)
      : await ImagePicker.launchImageLibraryAsync(opcoes);

  if (resultado.canceled || !resultado.assets?.length) return null;
  const uri = resultado.assets[0].uri;
  if (!uri) throw new Error('O aparelho não devolveu o endereço da imagem. Tente outra foto.');

  // Na nuvem o arquivo será enviado imediatamente. No modo local a imagem deve
  // continuar disponível depois que o Android limpar a pasta temporária.
  if (supabaseConfigurado || Platform.OS === 'web') return uri;

  const extensao = obterExtensao(uri);
  const destino = new File(
    Paths.document,
    `produto-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extensao}`,
  );
  new File(uri).copy(destino);
  return destino.uri;
}

function obterExtensao(uri: string): string {
  const caminho = uri.split('?')[0].toLowerCase();
  const extensao = caminho.match(/\.([a-z0-9]+)$/)?.[1];
  if (extensao === 'jpeg') return 'jpg';
  return extensao && ['jpg', 'png', 'webp', 'heic', 'heif'].includes(extensao) ? extensao : 'jpg';
}

function tipoDaFoto(extensao: string): string {
  switch (extensao) {
    case 'png': return 'image/png';
    case 'webp': return 'image/webp';
    case 'heic': return 'image/heic';
    case 'heif': return 'image/heif';
    default: return 'image/jpeg';
  }
}

/**
 * Envia a imagem para o bucket "fotos" do Supabase Storage.
 * No celular, lê os bytes diretamente pelo expo-file-system, evitando
 * problemas de fetch(file://...) em algumas versões do React Native.
 */
export async function enviarFoto(uriLocal: string, userId: string): Promise<string> {
  if (!supabaseConfigurado) return uriLocal;

  const extensao = obterExtensao(uriLocal);
  const conteudo = Platform.OS === 'web'
    ? await fetch(uriLocal).then((resposta) => {
        if (!resposta.ok) throw new Error('Não foi possível ler a foto selecionada.');
        return resposta.arrayBuffer();
      })
    : await new File(uriLocal).arrayBuffer();

  if (!conteudo.byteLength) throw new Error('A imagem selecionada está vazia. Tente outra foto.');

  const caminho = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extensao}`;
  const { error } = await supabase.storage.from('fotos').upload(caminho, conteudo, {
    contentType: tipoDaFoto(extensao),
    upsert: false,
  });

  if (error) {
    throw new Error(`Falha ao salvar a foto no Supabase: ${error.message}`);
  }
  return supabase.storage.from('fotos').getPublicUrl(caminho).data.publicUrl;
}