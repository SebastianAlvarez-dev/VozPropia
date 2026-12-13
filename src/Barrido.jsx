import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { moverElemento } from './mensaje';
import { normalizarOrden, ordenarObjetivos, siguienteObjetivo } from './barrido.js';

const labels = { categorias: 'Categorías', frases: 'Pictogramas y frases', acciones: 'Acciones del mensaje' };
function obtenerObjetivos(order, reverse) {
  const targets = [...document.querySelectorAll('[data-barrido="true"]:not(:disabled):not([aria-disabled="true"])')].filter(element => element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden' && !element.closest('[hidden], details:not([open])'));
  return ordenarObjetivos(targets, order, reverse);
}

export default function Barrido({ visible, category, settings, onSave }) {
  const [running, setRunning] = useState(false);
  const [interval, setIntervalValue] = useState(() => [1, 2, 3, 5].includes(settings?.interval) ? settings.interval : 2);
  const [reverse, setReverse] = useState(() => settings?.reverse === true);
  const [order, setOrder] = useState(() => normalizarOrden(settings?.order));
  const [saved, setSaved] = useState({ interval: [1, 2, 3, 5].includes(settings?.interval) ? settings.interval : 2, reverse: settings?.reverse === true, order: normalizarOrden(settings?.order) });
  const [status, setStatus] = useState('');
  const [index, setIndex] = useState(0);
  const [count, setCount] = useState(0);
  const current = useRef(null);
  const selectRef = useRef(null);

  useEffect(() => {
    if (visible) return () => setRunning(false);
  }, [visible]);

  useEffect(() => {
    if (visible && running) selectRef.current?.focus();
  }, [visible, running]);

  useEffect(() => {
    if (!visible || !running) return;
    const timer = window.setInterval(() => setIndex(previous => { const targets = obtenerObjetivos(order, reverse); return targets.length ? (previous + 1) % targets.length : 0; }), interval * 1000);
    return () => window.clearInterval(timer);
  }, [visible, running, interval, category, count, order, reverse]);

  useEffect(() => {
    current.current?.classList.remove('scan-highlight');
    if (!running || !visible) return;
    const targets = obtenerObjetivos(order, reverse);
    current.current = targets[index % targets.length] || null;
    current.current?.classList.add('scan-highlight');
    return () => current.current?.classList.remove('scan-highlight');
  }, [index, running, visible, category, count, reverse, order]);

  function choose() {
    if (!current.current) return;
    const seleccionado = current.current;
    flushSync(() => seleccionado.click());
    setIndex(siguienteObjetivo(obtenerObjetivos(order, reverse), seleccionado));
    setCount(value => value + 1);
  }

  return <details className="board-details" onToggle={event => { if (!event.currentTarget.open) setRunning(false); }}><summary>Recorrido automático</summary>
    <p>El resaltado recorre las categorías, frases y acciones del mensaje. Al iniciar, el foco pasa a «Seleccionar resaltado». Pulsa Espacio o Intro cuando llegues a la opción deseada; si cambias el foco, vuelve a ese botón para seguir seleccionando.</p>
    <label htmlFor="scan-interval">Tiempo por opción (segundos)</label>
    <select id="scan-interval" value={interval} onChange={event => setIntervalValue(Number(event.target.value))}><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="5">5</option></select>
    <label htmlFor="scan-order">Orden de recorrido</label><select id="scan-order" value={reverse ? 'reverse' : 'normal'} onChange={event => { setReverse(event.target.value === 'reverse'); setIndex(0); }}><option value="normal">Inicio a fin</option><option value="reverse">Fin a inicio</option></select>
    <p>Orden de grupos:</p><ol className="history-list">{order.map((group, i) => <li key={group}><span>{labels[group]}</span><button type="button" disabled={i === 0} aria-label={`Mover ${labels[group]} antes`} onClick={() => { setOrder(moverElemento(order, i, -1)); setIndex(0); }}>↑</button><button type="button" disabled={i === order.length - 1} aria-label={`Mover ${labels[group]} después`} onClick={() => { setOrder(moverElemento(order, i, 1)); setIndex(0); }}>↓</button></li>)}</ol>
    <div className="message-actions"><button type="button" className="button secondary" onClick={() => { setRunning(value => !value); setIndex(0); }}>{running ? 'Detener recorrido' : 'Iniciar recorrido'}</button><button ref={selectRef} type="button" className="button primary" onClick={choose} disabled={!running || !visible}>Seleccionar resaltado</button></div>
    <div className="message-actions"><button type="button" className="button secondary" onClick={async () => { const next = { interval, reverse, order }; if (await onSave(next)) { setSaved(next); setStatus('Configuración del recorrido guardada.'); } else setStatus('No se pudo guardar. Los cambios siguen disponibles para reintentar.'); }}>Guardar configuración</button><button type="button" className="button secondary" onClick={() => { setIntervalValue(saved.interval); setReverse(saved.reverse); setOrder(saved.order); setIndex(0); setStatus('Se restauró la configuración guardada.'); }}>Restaurar configuración guardada</button></div><p role="status">{status}</p>
    <p className="field-hint">Compatible con pulsadores configurados para enviar Espacio o Intro. Verifica su funcionamiento con tu dispositivo.</p>
  </details>;
}
