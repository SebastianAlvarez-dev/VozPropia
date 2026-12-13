import { leerDiscapacidades } from './discapacidades.js';
export const emptyDraft = { nombre: '', apellido: '', rol: '', discapacidad: 'No especificada', acceso: 'Por definir', apoyo: '' };
export const nombreCompleto = user => [user.nombre, user.apellido].filter(Boolean).join(' ');

export function perfilIncompleto(data, error) {
  if (error) return false;
  if (![data?.nombre, data?.apellido, data?.rol].every(value => typeof value === 'string' && value.trim())) return true;
  if (!['Persona usuaria del comunicador', 'Familiar o cuidador de apoyo', 'Profesional de apoyo en comunicación'].includes(data.rol)) return true;
  if (data.rol !== 'Persona usuaria del comunicador') return false;
  const opciones = leerDiscapacidades(data.discapacidad);
  return !opciones.length || (opciones.includes('Del habla') && !['No hablo', 'Hablo con dificultad'].includes(data.habla));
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
