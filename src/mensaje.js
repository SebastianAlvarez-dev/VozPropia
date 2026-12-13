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

export function cambiarPalabra(texto, index, action) {
  const words = texto.trim().split(/\s+/u).filter(Boolean);
  if (!Number.isInteger(index) || index < 0 || index >= words.length) return texto;
  if (action === 'remove') return words.filter((_, i) => i !== index).join(' ');
  if (action === -1 || action === 1) return moverElemento(words, index, action).join(' ');
  return texto;
}
