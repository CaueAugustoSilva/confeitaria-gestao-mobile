const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailValido(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

export type ErrosCampos = Record<string, string>;

export function validarLogin(email: string, senha: string): ErrosCampos {
  const erros: ErrosCampos = {};
  if (!email.trim()) erros.email = 'Informe o e-mail.';
  else if (!emailValido(email)) erros.email = 'E-mail inválido.';
  if (!senha) erros.senha = 'Informe a senha.';
  return erros;
}

export function validarCadastro(
  nome: string,
  negocio: string,
  email: string,
  senha: string,
  confirmar: string,
): ErrosCampos {
  const erros: ErrosCampos = {};
  if (nome.trim().length < 2) erros.nome = 'Informe seu nome.';
  if (negocio.trim().length < 2) erros.negocio = 'Informe o nome da confeitaria.';
  if (!email.trim()) erros.email = 'Informe o e-mail.';
  else if (!emailValido(email)) erros.email = 'E-mail inválido.';
  if (senha.length < 6) erros.senha = 'A senha deve ter ao menos 6 caracteres.';
  if (confirmar !== senha) erros.confirmar = 'As senhas não conferem.';
  return erros;
}
