export const discapacidades = ['Cognitiva', 'TDAH', 'Movilidad reducida', 'Auditiva', 'Del habla', 'Visual', 'Baja visión', 'Ceguera'];

export function leerDiscapacidades(value) {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter(item => discapacidades.includes(item)) : [];
  } catch { return []; }
}

export function guardarDiscapacidades(values) {
  return JSON.stringify(discapacidades.filter(value => values.includes(value)));
}

export function cambiarSeleccionVisual(values, visual) {
  const otras = values.filter(value => !['Visual', 'Baja visión', 'Ceguera'].includes(value));
  return visual ? [...otras, visual] : otras;
}
