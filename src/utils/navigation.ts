import type { useRouter } from 'expo-router';

/**
 * Volta para a tela anterior; se não houver (ex.: página recarregada na web ou link direto),
 * vai para a aba de destino em vez de ficar parado.
 */
export function voltar(router: ReturnType<typeof useRouter>, destino: '/' | '/produtos' | '/ingredientes' | '/financeiro' = '/'): void {
  if (router.canGoBack()) router.back();
  else router.replace(destino);
}
