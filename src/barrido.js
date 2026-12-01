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
