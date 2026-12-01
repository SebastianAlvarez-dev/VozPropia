export function normalizarTablero(value) {
  if (!Array.isArray(value)) return [];
  return value.filter(group => group && typeof group.name === 'string' && Array.isArray(group.items)).map(group => ({ name: group.name, items: group.items.filter(item => item && typeof item.text === 'string' && typeof item.icon === 'string').map(item => ({ text: item.text, icon: item.icon, ...(imagenValida(item.image) ? { image: item.image } : {}) })) }));
}

export function imagenValida(value) {
  return typeof value === 'string' && value.length <= 140000 && /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value);
}

export const esMisFrases = name => name.trim().toLocaleLowerCase('es') === 'mis frases';

export function categoriaActiva(category, groups, ready) {
  if (category.startsWith('personal:') && esMisFrases(category.slice(9))) return 'Mis frases';
  if (category.startsWith('personal:') && ready && !groups.some(group => `personal:${group.name}` === category)) return 'Palabras';
  return category;
}

export function tarjetasCategoria(category, groups, categories, phrases) {
  if (category === 'Mis frases') return [...phrases.map(text => ({ icon: '💬', text })), ...groups.filter(group => esMisFrases(group.name)).flatMap(group => group.items.map(item => ({ ...item, personal: true })))];
  if (category.startsWith('personal:')) return groups.find(group => `personal:${group.name}` === category)?.items || [];
  return (categories[category] || []).map(([icon, text]) => ({ icon, text }));
}
