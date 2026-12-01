export const emptyDraft = { nombre: '', apellido: '', rol: '', discapacidad: 'No especificada', acceso: 'Por definir', apoyo: '' };
export const nombreCompleto = user => [user.nombre, user.apellido].filter(Boolean).join(' ');

export function perfilIncompleto(data, error) {
  return !error && (!data?.nombre?.trim() || !data?.apellido?.trim());
}
