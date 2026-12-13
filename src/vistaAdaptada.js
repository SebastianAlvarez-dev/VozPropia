const categoriasValidas = ['Palabras', 'Personas', 'Necesidades', 'Sentimientos', 'Decisiones', 'Ayuda'];

export function vistaAdaptada(accessibility) {
  const vista = accessibility?.vistaComunicador;
  if (!vista || !Array.isArray(vista.categorias)) return null;
  const categorias = categoriasValidas.filter(item => vista.categorias.includes(item));
  if (!categorias.length) return null;
  return { categorias, ceguera: vista.ceguera === true, barrido: vista.barrido === true, mirada: vista.mirada === true, dictado: vista.dictado === undefined ? vista.barrido === true : vista.dictado === true };
}
