export function normalizarTablero(value) {
  if (!Array.isArray(value)) return [];
  return value.filter(group => group && typeof group.name === 'string' && Array.isArray(group.items)).map(group => ({ name: group.name, items: group.items.filter(item => item && typeof item.text === 'string' && typeof item.icon === 'string').map(item => ({ text: item.text, icon: item.icon, ...(imagenValida(item.image) ? { image: item.image } : {}) })) }));
}

export function imagenValida(value) {
  return typeof value === 'string' && value.length <= 140000 && /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value);
}

export const esMisFrases = name => name.trim().toLocaleLowerCase('es') === 'mis frases';

export function categoriasDisponibles(base, groups, phrases) {
  const personales = groups.filter(group => !esMisFrases(group.name)).map(group => `personal:${group.name}`);
  const tieneFrases = phrases.length > 0 || groups.some(group => esMisFrases(group.name));
  return [...base, ...(tieneFrases ? ['Mis frases'] : []), ...personales];
}

export function categoriaActiva(category, groups, ready) {
  if (category.startsWith('personal:') && esMisFrases(category.slice(9))) return 'Mis frases';
  if (category.startsWith('personal:') && ready && !groups.some(group => `personal:${group.name}` === category)) return 'Palabras';
  return category;
}

export function tarjetasCategoria(category, groups, categories, phrases) {
  if (category === 'Mis frases') {
    const items = groups.filter(group => esMisFrases(group.name)).flatMap(group => group.items.map(item => ({ ...item, personal: true })));
    return [...phrases.filter(text => !items.some(item => item.text === text)).map(text => ({ icon: '💬', text })), ...items];
  }
  if (category.startsWith('personal:')) return groups.find(group => `personal:${group.name}` === category)?.items || [];
  return (categories[category] || []).map(([icon, text]) => ({ icon, text }));
}

export function importarFrasesTablero(groups, phrases) {
  const next = structuredClone(groups);
  let group = next.find(item => esMisFrases(item.name));
  if (!group) { group = { name: 'Mis frases', items: [] }; next.push(group); }
  for (const text of phrases) {
    if (typeof text === 'string' && text.trim() && !next.some(g => esMisFrases(g.name) && g.items.some(item => item.text === text))) group.items.push({ text, icon: '💬' });
  }
  return next;
}

export function frasesPendientes(groups, phrases) {
  const existing = new Set(groups.filter(group => esMisFrases(group.name)).flatMap(group => group.items.map(item => item.text)));
  return [...new Set(phrases.filter(text => typeof text === 'string' && text.trim() && !existing.has(text)))];
}

export function destinoCategoria(groups, index, direction) {
  if (!groups[index] || esMisFrases(groups[index].name) || ![-1, 1].includes(direction)) return -1;
  let target = index + direction;
  while (target >= 0 && target < groups.length && esMisFrases(groups[target].name)) target += direction;
  return target >= 0 && target < groups.length ? target : -1;
}

export function moverCategoria(groups, index, direction) {
  const target = destinoCategoria(groups, index, direction);
  if (target === -1) return groups;
  const next = [...groups];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export const puedeOrdenarCategorias = groups => groups.filter(group => !esMisFrases(group.name)).length >= 2;
