const memoria = new Map();
export function olvidarPreferenciaGuia(perfil) { memoria.delete(perfil); }

export function leerPreferenciaGuia(storage, perfil, ceguera) {
  if (memoria.has(perfil)) return memoria.get(perfil);
  try {
    const valor = storage.getItem(`vozpropia-guia-voz:${perfil}`);
    return { activa: valor === 'true' ? true : valor === 'false' ? false : ceguera, error: false };
  } catch { return { activa: ceguera, error: true }; }
}

export function guardarPreferenciaGuia(storage, perfil, activa) {
  try { storage.setItem(`vozpropia-guia-voz:${perfil}`, String(activa)); memoria.set(perfil, { activa, error: false }); return true; }
  catch { memoria.set(perfil, { activa, error: true }); return false; }
}
