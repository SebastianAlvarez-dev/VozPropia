export function normalizarTablero(value) {
  if (!Array.isArray(value)) return [];
  return value.filter(group => group && typeof group.name === 'string' && Array.isArray(group.items)).map(group => ({ name: group.name, items: group.items.filter(item => item && typeof item.text === 'string' && typeof item.icon === 'string').map(item => ({ text: item.text, icon: item.icon, ...(imagenValida(item.image) ? { image: item.image } : {}) })) }));
}

export function imagenValida(value) {
  return typeof value === 'string' && value.length <= 140000 && /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value);
}
