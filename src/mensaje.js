export function agregarFrase(actual, frase) {
  return actual.trimEnd() ? `${actual.trimEnd()} ${frase}` : frase;
}

export function moverElemento(items, index, direction) {
  const target = index + direction;
  if (!Number.isInteger(index) || ![-1, 1].includes(direction) || index < 0 || index >= items.length || target < 0 || target >= items.length) return items;
  const result = [...items];
  [result[index], result[target]] = [result[target], result[index]];
  return result;
}

// Las sugerencias son reglas locales y nunca representan una predicción de IA.
export function sugerenciasPara(texto, vocabulario = []) {
  const value = texto.trim().toLocaleLowerCase('es');
  const propias = Array.isArray(vocabulario) ? vocabulario.filter(item => typeof item === 'string' && item.trim()).map(item => item.trim()) : [];
  if (/\b(quiero|necesito)\s*$/.test(value)) return [...new Set(['agua', 'descansar', 'ayuda', ...propias])].slice(0, 6);
  if (/\bme siento\s*$/.test(value)) return ['bien', 'triste', 'preocupado'];
  if (!value) return [...new Set(['Hola', 'Necesito ayuda', 'Quiero descansar', ...propias])].slice(0, 6);
  return [];
}

export function cambiarPalabra(texto, index, action) {
  const words = texto.trim().split(/\s+/u).filter(Boolean);
  if (!Number.isInteger(index) || index < 0 || index >= words.length) return texto;
  if (action === 'remove') return words.filter((_, i) => i !== index).join(' ');
  if (action === -1 || action === 1) return moverElemento(words, index, action).join(' ');
  return texto;
}
