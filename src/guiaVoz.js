export function crearGuiaVoz(synth, crearMensaje, alFallar) {
  let actual = null;

  function detener() {
    if (actual) {
      actual = null;
      synth.cancel();
    }
  }

  function leer(texto) {
    if (!texto || (!actual && (synth.speaking || synth.pending))) return;
    detener();
    const mensaje = crearMensaje(texto);
    mensaje.lang = 'es-ES';
    actual = mensaje;
    mensaje.onend = () => { if (actual === mensaje) actual = null; };
    mensaje.onerror = event => {
      if (actual !== mensaje) return;
      actual = null;
      if (!['canceled', 'interrupted'].includes(event.error)) alFallar(event.error);
    };
    try { synth.speak(mensaje); }
    catch (error) { actual = null; alFallar(error?.name === 'NotAllowedError' ? 'not-allowed' : 'error'); }
  }

  return { leer, detener };
}
