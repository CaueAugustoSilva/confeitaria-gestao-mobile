export function formatBRL(valor: number): string {
  const negativo = valor < 0;
  const [inteiro, centavos] = Math.abs(valor).toFixed(2).split('.');
  const comMilhar = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negativo ? '-' : ''}R$ ${comMilhar},${centavos}`;
}

/** Converte texto digitado ("1,5" ou "1.5") em número; NaN se inválido. */
export function parseDecimal(texto: string): number {
  const semEspacos = texto.trim().replace(/\s/g, '');
  const limpo = semEspacos.includes(',') ? semEspacos.replace(/\./g, '').replace(',', '.') : semEspacos;
  if (limpo === '' || !/^-?\d*\.?\d+$/.test(limpo)) return NaN;
  return Number(limpo);
}

export function numeroParaTexto(n: number | undefined): string {
  if (n === undefined || Number.isNaN(n)) return '';
  return String(Math.round(n * 10000) / 10000).replace('.', ',');
}

export function hojeISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 2026-12-01 -> 01/12/2026 */
export function isoParaBR(iso: string): string {
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

/** 01/12/2026 -> 2026-12-01 (null se inválida) */
export function brParaISO(br: string): string | null {
  const m = br.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [, d, mes, a] = m;
  const data = new Date(Number(a), Number(mes) - 1, Number(d));
  if (data.getFullYear() !== Number(a) || data.getMonth() !== Number(mes) - 1 || data.getDate() !== Number(d)) {
    return null;
  }
  return `${a}-${mes}-${d}`;
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** 2026-12-01 -> "dezembro de 2026" */
export function mesAno(iso: string): string {
  const [a, m] = iso.split('-');
  return `${MESES[Number(m) - 1]} de ${a}`;
}

export function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function diasDesde(isoDateTime: string): number {
  const diff = Date.now() - new Date(isoDateTime).getTime();
  return Math.floor(diff / 86400000);
}

export function novoId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
