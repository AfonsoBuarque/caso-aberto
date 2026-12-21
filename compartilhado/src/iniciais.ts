// Iniciais da mesa (regra aprovada pela Zelda): primeira letra, única na sala; se repetir, 2 letras.
// O servidor recusa na entrada um apelido cujas iniciais ficariam iguais às de outra mesa.

/** Só letras e números, sem acento, em maiúsculas, separados por palavra. */
function palavras(apelido: string): string[] {
  return apelido
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toUpperCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/** Primeira letra do apelido, ou null se ele não tem letra nem número. */
export function primeiraLetra(apelido: string): string | null {
  return palavras(apelido)[0]?.[0] ?? null;
}

/** Duas letras: inicial da 1ª e da 2ª palavra ("Ana Paula" → AP) ou as duas primeiras letras ("Ana" → AN). */
export function duasLetras(apelido: string): string | null {
  const p = palavras(apelido);
  if (!p[0]) return null;
  if (p[1]) return p[0][0]! + p[1][0]!;
  return p[0].slice(0, 2);
}

/** Iniciais de cada apelido, na mesma ordem. */
export function calcularIniciais(apelidos: string[]): string[] {
  const contagem = new Map<string, number>();
  for (const a of apelidos) {
    const l = primeiraLetra(a);
    if (l) contagem.set(l, (contagem.get(l) ?? 0) + 1);
  }
  return apelidos.map((a) => {
    const l = primeiraLetra(a);
    if (!l) return "?";
    return contagem.get(l) === 1 ? l : (duasLetras(a) ?? l);
  });
}

/** Erro para um apelido novo numa sala com estes apelidos, ou null se pode entrar. */
export function conferirIniciais(novo: string, existentes: string[]): "apelido_sem_letra" | "iniciais_repetidas" | null {
  if (!primeiraLetra(novo)) return "apelido_sem_letra";
  const todos = [...existentes, novo];
  const iniciais = calcularIniciais(todos);
  return new Set(iniciais).size === iniciais.length ? null : "iniciais_repetidas";
}
