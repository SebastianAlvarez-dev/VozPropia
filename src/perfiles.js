export const emptyDraft = { nombre: '', apellido: '', rol: '', discapacidad: 'No especificada', acceso: 'Por definir', apoyo: '' };
export const nombreCompleto = user => [user.nombre, user.apellido].filter(Boolean).join(' ');

export function perfilIncompleto(data, error) {
  return !error && (!data?.nombre?.trim() || !data?.apellido?.trim() || !data?.rol?.trim());
}

export function proximoCambioRol(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + 7);
  date.setUTCDate(0);
  date.setUTCDate(Math.min(day, date.getUTCDate()));
  return date;
}
