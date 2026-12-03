import * as ImagePicker from 'expo-image-picker';
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { supabase, supabaseConfigurado } from './supabase';

export type OrigemFoto = 'camera' | 'galeria';

export class PermissaoNegadaError extends Error {}

/**
 * Recurso nativo do Expo: abre a câmera ou a galeria (expo-image-picker)
 * e devolve o URI local da foto, ou null se o usuário cancelar.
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
    allowsEditing: true,
    aspect: [4, 3],
    quality: 0.6,
  };
  const resultado =
    origem === 'camera'
      ? await ImagePicker.launchCameraAsync(opcoes)
      : await ImagePicker.launchImageLibraryAsync(opcoes);

  if (resultado.canceled || resultado.assets.length === 0) return null;
  const uri = resultado.assets[0].uri;
  if (supabaseConfigurado || Platform.OS === 'web') return uri;
  // ImagePicker devolve caminho temporário; copiar garante persistência após reiniciar o celular.
  const destino = new File(Paths.document, `bolo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`);
  new File(uri).copy(destino);
  return destino.uri;
}

/** Envia a foto para o bucket "fotos" do Supabase Storage e devolve a URL pública. */
export async function enviarFoto(uriLocal: string, userId: string): Promise<string> {
  if (!supabaseConfigurado) return uriLocal;
  const resposta = await fetch(uriLocal);
  const bytes = await resposta.arrayBuffer();
  const caminho = `${userId}/${Date.now()}.jpg`;
  const { error } = await supabase.storage.from('fotos').upload(caminho, bytes, { contentType: 'image/jpeg' });
  if (error) throw new Error('Não foi possível enviar a foto. Verifique a conexão e tente de novo.');
  return supabase.storage.from('fotos').getPublicUrl(caminho).data.publicUrl;
}
