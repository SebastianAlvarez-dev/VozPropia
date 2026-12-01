import { useEffect, useRef, useState } from 'react';

export default function Dictado({ onText, visible, practice }) {
  const recognitionRef = useRef(null);
  const [listening, setListening] = useState(false);
  const [info, setInfo] = useState('');
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  useEffect(() => {
    if (!visible || practice) recognitionRef.current?.abort();
    return () => recognitionRef.current?.abort();
  }, [visible, practice]);

  function start() {
    if (!Recognition || listening || practice) return;
    const recognition = new Recognition();
    recognitionRef.current = recognition;
    recognition.lang = 'es-EC';
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = event => {
      const text = event.results[0]?.[0]?.transcript?.trim();
      if (text) { onText(text); setInfo('Texto agregado. Revísalo antes de reproducir.'); }
    };
    recognition.onerror = event => setInfo(event.error === 'not-allowed' ? 'El navegador no permitió el acceso al micrófono.' : 'No se pudo reconocer la voz. Puedes escribir tu mensaje.');
    recognition.onend = () => { setListening(false); recognitionRef.current = null; };
    try { recognition.start(); setListening(true); setInfo('Escuchando. Habla cuando estés listo.'); }
    catch { setInfo('No se pudo iniciar el micrófono.'); }
  }

  return <details className="board-details"><summary>Dictar un borrador</summary>
    <p>El navegador puede enviar el audio a un servicio externo para reconocerlo. Solo se usará el micrófono si inicias el dictado y autorizas su acceso. El resultado se agrega al mensaje para revisarlo.</p>
    {practice && <p>El dictado está desactivado en modo de prueba porque el navegador podría enviar audio a un servicio externo.</p>}
    {Recognition ? <div className="message-actions"><button className="button secondary" type="button" onClick={start} disabled={listening || practice}>Iniciar dictado</button><button className="button secondary" type="button" onClick={() => recognitionRef.current?.stop()} disabled={!listening}>Detener dictado</button></div> : <p>El dictado no está disponible en este navegador.</p>}
    <p role="status" aria-live="polite">{info}</p>
  </details>;
}
