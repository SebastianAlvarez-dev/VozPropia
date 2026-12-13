export function destinoRecorrido(key, shift, index, count) {
  if (key === 'Escape') return 'categoria';
  if (key !== 'Tab' || !count) return null;
  if (shift && index === 0) return 'ultimo';
  if (!shift && index === count - 1) return 'primero';
  return null;
}
