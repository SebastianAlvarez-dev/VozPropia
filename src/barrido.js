export const gruposBarrido = ['categorias', 'frases', 'acciones'];
export function normalizarOrden(orden) {
  if (!Array.isArray(orden) || orden.length !== gruposBarrido.length || new Set(orden).size !== gruposBarrido.length || orden.some(x => !gruposBarrido.includes(x))) return [...gruposBarrido];
  return [...orden];
}
export function ordenarObjetivos(objetivos, orden, reverse = false) {
  const groups = normalizarOrden(orden);
  const result = [...objetivos].sort((a, b) => groups.indexOf(a.dataset.scanGroup || 'frases') - groups.indexOf(b.dataset.scanGroup || 'frases'));
  return reverse ? result.reverse() : result;
}
export function siguienteObjetivo(objetivos, seleccionado) {
  if (!objetivos.length) return 0;
  const actual = objetivos.indexOf(seleccionado);
  if (seleccionado.dataset.scanGroup === 'categorias') {
    const frase = objetivos.findIndex(elemento => (elemento.dataset.scanGroup || 'frases') === 'frases');
    if (frase !== -1) return frase;
  }
  return actual < 0 ? 0 : (actual + 1) % objetivos.length;
}
