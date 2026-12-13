export function limitarDictado(recognition, alAgotar, programar = setTimeout, cancelar = clearTimeout) {
  let terminado = false;
  const timer = programar(() => { alAgotar(); terminar(); }, 60000);
  function limpiar() { terminado = true; cancelar(timer); }
  function terminar() {
    if (terminado) return;
    limpiar();
    try { recognition.stop(); } catch { recognition.abort(); }
  }
  return { terminar, limpiar };
}

export function nuevosResultados(event, procesados) {
  const textos = [];
  for (let i = event.resultIndex; i < event.results.length; i++) {
    const resultado = event.results[i];
    if (!resultado.isFinal || procesados.has(i)) continue;
    procesados.add(i);
    const texto = resultado[0]?.transcript?.trim();
    if (texto) textos.push(texto);
  }
  return textos;
}
