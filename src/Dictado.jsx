import { useEffect, useRef, useState } from 'react';
import { limitarDictado, nuevosResultados } from './limiteDictado';

export default function Dictado({ onText, visible, onStart }) {
  const recognitionRef = useRef(null);
  const limiteRef = useRef(null);
  const [listening, setListening] = useState(false);
  const [info, setInfo] = useState('');
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  useEffect(() => {
    if (!visible) { limiteRef.current?.limpiar(); recognitionRef.current?.abort(); }
    return () => { limiteRef.current?.limpiar(); recognitionRef.current?.abort(); };
  }, [visible]);

  function start() {
    if (!Recognition || listening) return;
    onStart?.();
    const recognition = new Recognition();
    recognitionRef.current = recognition;
    recognition.lang = 'es-EC';
    recognition.interimResults = false;
    recognition.continuous = true;
    const procesados = new Set();
    const limite = limitarDictado(recognition, () => setInfo('Terminó el tiempo de escucha. Revisando lo que se reconoció.'));
    limiteRef.current = limite;
    recognition.onresult = event => {
      for (const text of nuevosResultados(event, procesados)) onText(text);
      if (procesados.size) setInfo('Texto agregado. Puedes seguir hablando o detener el dictado.');
    };
    recognition.onerror = event => { limite.limpiar(); if (event.error !== 'aborted') setInfo(event.error === 'not-allowed' ? 'El navegador no permitió el acceso al micrófono.' : 'No se pudo reconocer la voz. Puedes escribir tu mensaje.'); };
    recognition.onend = () => { limite.limpiar(); setListening(false); recognitionRef.current = null; limiteRef.current = null; setInfo(current => current === 'Escuchando. Habla cuando estés listo.' ? 'Terminó la escucha. Si no se agregó texto, inténtalo de nuevo.' : current === 'Texto agregado. Puedes seguir hablando o detener el dictado.' || current === 'Deteniendo dictado. Revisando lo que se reconoció.' ? 'Terminó la escucha. Revisa el texto antes de reproducir.' : current); };
    try { recognition.start(); setListening(true); setInfo('Escuchando. Habla cuando estés listo.'); }
    catch { limite.limpiar(); recognitionRef.current = null; limiteRef.current = null; setInfo('No se pudo iniciar el micrófono.'); }
  }

  return <details className="board-details"><summary>Dictado por voz</summary>
    <p>El navegador puede enviar el audio a un servicio externo para reconocerlo. Solo se usará el micrófono si inicias el dictado y autorizas su acceso. El resultado se agrega al mensaje para revisarlo.</p>
    {Recognition ? <div className="message-actions"><button className="button secondary" type="button" onClick={start} disabled={listening}>Iniciar dictado</button>{listening && <button className="button secondary" type="button" onClick={() => { setInfo('Deteniendo dictado. Revisando lo que se reconoció.'); limiteRef.current?.terminar(); }}>Detener dictado</button>}</div> : <p>El dictado no está disponible en este navegador.</p>}
    <p role="status" aria-live="polite">{info}</p>
  </details>;
}
