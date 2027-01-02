const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-PT');

/** Pesquisa sem distinguir maiúsculas nem acentos; todas as palavras têm de aparecer. */
export function matches(text: string, query: string): boolean {
  const haystack = plain(text);
  return plain(query).split(/\s+/).every((word) => haystack.includes(word));
}
