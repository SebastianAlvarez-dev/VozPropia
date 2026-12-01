import { useEffect, useRef, useState } from 'react';
import { objetivoMirada, puntosCalibracion } from './mirada.js';

const muestrasPorPunto = 5;
let loadPromise;
function loadWebgazer() {
  if (window.webgazer) return Promise.resolve(window.webgazer);
  if (!loadPromise) loadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '/webgazer-runtime.js';
    script.onload = () => window.webgazer ? resolve(window.webgazer) : reject(new Error('WebGazer no está disponible'));
    script.onerror = () => reject(new Error('No se pudo cargar WebGazer'));
    document.head.appendChild(script);
  }).catch(error => { loadPromise = null; throw error; });
  return loadPromise;
}

export default function Mirada({ visible }) {
  const [phase, setPhase] = useState('off');
  const [status, setStatus] = useState('');
  const [pointIndex, setPointIndex] = useState(0);
  const [samples, setSamples] = useState(0);
  const [targetName, setTargetName] = useState('');
  const engineRef = useRef(null);
  const runRef = useRef(0);
  const pointRef = useRef(null);
  const highlightedRef = useRef(null);
  const selectRef = useRef(null);
  const phaseRef = useRef('off');

  function highlight(target) {
    if (highlightedRef.current === target) return;
    highlightedRef.current?.classList.remove('gaze-highlight');
    highlightedRef.current = target;
    target?.classList.add('gaze-highlight');
    setTargetName(target?.getAttribute('aria-label') || target?.textContent?.trim() || '');
  }
  function cleanup(engine) {
    if (!engine) return;
    try { engine.pause(); engine.clearGazeListener(); engine.removeMouseEventListeners(); } catch { /* El inicio puede haber fallado antes de crear la cámara. */ }
    const video = document.getElementById(engine.params.videoElementId);
    video?.srcObject?.getTracks?.().forEach(track => track.stop());
    try { engine.end(); } catch { /* La biblioteca puede no haber creado aún sus elementos. */ }
    document.getElementById(engine.params.videoContainerId)?.remove();
    document.getElementById(engine.params.gazeDotId)?.remove();
  }
  function stop(message = 'Seguimiento detenido. Puedes usar teclado, toque o barrido.') {
    runRef.current += 1;
    phaseRef.current = 'off'; setPhase('off');
    cleanup(engineRef.current); engineRef.current = null;
    pointRef.current = null; highlight(null); setStatus(message);
  }
  useEffect(() => {
    if (!visible && phaseRef.current !== 'off') stop();
  }, [visible]);
  useEffect(() => () => { runRef.current += 1; phaseRef.current = 'off'; cleanup(engineRef.current); engineRef.current = null; highlightedRef.current?.classList.remove('gaze-highlight'); }, []);
  useEffect(() => {
    const onVisibility = () => { if (document.hidden && phaseRef.current !== 'off') stop('La cámara se detuvo al salir de la pestaña.'); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);
  useEffect(() => {
    if (phase === 'calibrating') document.querySelector('.gaze-point')?.focus();
    if (phase !== 'active') return;
    selectRef.current?.focus();
    const timer = window.setInterval(() => {
      if (pointRef.current && performance.now() - pointRef.current.time > 700) { pointRef.current = null; highlight(null); }
    }, 350);
    return () => window.clearInterval(timer);
  }, [phase]);

  function calibrate(engine) {
    // Avoid WebGazer.clearData(): it clears the shared localforage database.
    engine.getRegression().forEach(regression => regression.init());
    pointRef.current = null; highlight(null); setPointIndex(0); setSamples(0);
    phaseRef.current = 'calibrating'; setPhase('calibrating');
    setStatus('Mira cada punto. Un asistente puede pulsarlo cinco veces mientras mantienes la mirada.');
  }
  async function start() {
    if (phaseRef.current !== 'off') return;
    const run = ++runRef.current;
    phaseRef.current = 'starting'; setPhase('starting'); setStatus('Solicitando acceso a la cámara y preparando el modelo local.');
    let engine;
    let pendingObserver;
    try {
      engine = await loadWebgazer();
      if (run !== runRef.current) return;
      engineRef.current = engine;
      engine.params.faceMeshSolutionPath = '/mediapipe/face_mesh';
      engine.saveDataAcrossSessions(false).showVideo(false).showFaceOverlay(false).showFaceFeedbackBox(false).showPredictionPoints(false);
      // A permission prompt can resolve after the user has left the page.
      pendingObserver = new MutationObserver(() => {
        if (run !== runRef.current && document.getElementById(engine.params.videoElementId)) { cleanup(engine); pendingObserver.disconnect(); }
      });
      pendingObserver.observe(document.body, { childList: true, subtree: true });
      await engine.begin();
      pendingObserver.disconnect();
      if (run !== runRef.current) { cleanup(engine); return; }
      engine.removeMouseEventListeners();
      const video = document.getElementById(engine.params.videoElementId);
      video?.srcObject?.getVideoTracks?.().forEach(track => track.addEventListener('ended', () => { if (run === runRef.current) stop('Se perdió la cámara. Puedes usar teclado, toque o barrido.'); }, { once: true }));
      engine.setGazeListener(data => {
        if (phaseRef.current !== 'active') return;
        const point = data && Number.isFinite(data.x) && Number.isFinite(data.y) ? { x: data.x, y: data.y, time: performance.now() } : null;
        pointRef.current = point;
        highlight(objetivoMirada(point, performance.now(), (x, y) => document.elementFromPoint(x, y)));
      });
      calibrate(engine);
    } catch {
      pendingObserver?.disconnect();
      cleanup(engine);
      if (run !== runRef.current) return;
      engineRef.current = null; phaseRef.current = 'off'; setPhase('off');
      setStatus('No se pudo iniciar la cámara o el modelo. Comprueba el permiso y utiliza teclado, toque o barrido.');
    }
  }
  function record(event) {
    if (!engineRef.current?.getTracker()?.getPositions()) { setStatus('Todavía no se detecta el rostro. Ajusta la cámara y vuelve a intentarlo.'); return; }
    const rect = event.currentTarget.getBoundingClientRect();
    engineRef.current?.recordScreenPosition(rect.left + rect.width / 2, rect.top + rect.height / 2, 'click');
    if (samples + 1 < muestrasPorPunto) { setSamples(samples + 1); return; }
    if (pointIndex + 1 < puntosCalibracion.length) { setPointIndex(pointIndex + 1); setSamples(0); return; }
    phaseRef.current = 'active'; setPhase('active');
    setStatus('Calibración terminada. Mira un botón del comunicador y confirma con Espacio o Intro en «Seleccionar lo mirado».');
  }
  function select() {
    const target = objetivoMirada(pointRef.current, performance.now(), (x, y) => document.elementFromPoint(x, y));
    if (!target || target !== highlightedRef.current) { highlight(null); setStatus('No hay un botón detectado. Vuelve a mirar el objetivo.'); return; }
    const name = target.getAttribute('aria-label') || target.textContent.trim();
    target.click(); pointRef.current = null; highlight(null); setStatus(`Seleccionado: ${name}.`);
  }

  return <details className="board-details" onToggle={event => { if (!event.currentTarget.open && phaseRef.current !== 'off') stop('Cámara detenida al cerrar la sección.'); }}><summary>Seguimiento de mirada experimental</summary>
    <p>La cámara estima hacia dónde miras; puede equivocarse. La imagen se procesa localmente. La selección solo ocurre cuando confirmas con Espacio, Intro o un pulsador compatible.</p>
    <div className="message-actions">{phase === 'off' ? <button type="button" className="button secondary" onClick={start}>Iniciar cámara</button> : <button type="button" className="button secondary" onClick={() => stop()}>Detener cámara</button>}
      {phase === 'active' && <><button type="button" className="button secondary" onClick={() => calibrate(engineRef.current)}>Recalibrar</button><button ref={selectRef} type="button" className="button primary" onClick={select}>Seleccionar lo mirado</button></>}</div>
    {phase === 'active' && <p>Objetivo estimado: {targetName || 'ninguno'}</p>}
    <p role="status" aria-live="polite">{status}</p>
    {phase === 'calibrating' && <div className="gaze-calibration" role="dialog" aria-modal="true" aria-label="Calibración de mirada" onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); stop('Calibración cancelada. La cámara está detenida.'); } else if (event.key === 'Tab') { event.preventDefault(); const controls = [...event.currentTarget.querySelectorAll('button')]; const current = controls.indexOf(document.activeElement); controls[(current + (event.shiftKey ? controls.length - 1 : 1)) % controls.length]?.focus(); } }}><p>Mira el punto y pídele a alguien que lo pulse. Punto {pointIndex + 1} de {puntosCalibracion.length}; pulsación {samples + 1} de {muestrasPorPunto}.</p><p role="status">{status}</p><button type="button" className="button secondary gaze-cancel" onClick={() => stop('Calibración cancelada. La cámara está detenida.')}>Cancelar calibración</button><button type="button" className="gaze-point" style={{ left: `${puntosCalibracion[pointIndex][0]}%`, top: `${puntosCalibracion[pointIndex][1]}%` }} onClick={record} aria-label={`Calibrar punto ${pointIndex + 1}, pulsación ${samples + 1}`}>●</button></div>}
  </details>;
}
