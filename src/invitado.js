export const claveInvitado = 'vozpropia-invitado-sesion-v1';

export function ajustesInvitado(opciones, habla) {
  const movilidad = opciones.includes('Movilidad reducida');
  const visual = opciones.some(item => ['Baja visión', 'Ceguera'].includes(item));
  return {
    botones: movilidad,
    ...(opciones.includes('Baja visión') ? { contraste: 'high', tamano: '150' } : {}),
    vistaComunicador: {
      categorias: ['Palabras', 'Personas', 'Necesidades', 'Sentimientos', 'Decisiones', 'Ayuda'],
      barrido: movilidad,
      mirada: movilidad,
      ceguera: opciones.includes('Ceguera'),
      dictado: !(opciones.includes('Del habla') && habla === 'No hablo') && (movilidad || visual || (opciones.includes('Del habla') && habla === 'Hablo con dificultad'))
    }
  };
}

export function leerInvitado(storage) {
  try { const data = JSON.parse(storage.getItem(claveInvitado)); return data?.profile && data?.accessibility ? data : null; } catch { return null; }
}

export function guardarInvitado(storage, data) {
  try { storage.setItem(claveInvitado, JSON.stringify(data)); return true; } catch { return false; }
}
