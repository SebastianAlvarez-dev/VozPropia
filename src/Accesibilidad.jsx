import { useLayoutEffect, useRef, useState } from 'react';
import { readStorage, settingsKey, writeStorage } from './almacenamiento.js';

const defaults = { contraste: 'standard', tamano: '100', controles: false, espaciado: false, botones: false };

function normalizeSettings(value) {
  return {
    contraste: value?.contraste === 'high' ? 'high' : 'standard',
    tamano: ['100', '125', '150', '200'].includes(value?.tamano) ? value.tamano : '100',
    controles: value?.controles === true,
    espaciado: value?.espaciado === true,
    botones: value?.botones === true
  };
}

function applySettings(value) {
  const root = document.documentElement;
  root.style.fontSize = `${value.tamano}%`;
  root.classList.toggle('high-contrast', value.contraste === 'high');
  root.classList.toggle('highlight-controls', value.controles);
  root.classList.toggle('wide-spacing', value.espaciado);
  root.classList.toggle('large-targets', value.botones);
}

export default function Accesibilidad({ cloud }) {
  const [saved, setSaved] = useState(() => normalizeSettings(cloud ? cloud.accessibility : readStorage(settingsKey, defaults)));
  const [draft, setDraft] = useState(saved);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('');
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);
  const closeRef = useRef(null);

  useLayoutEffect(() => { applySettings(open ? draft : saved); }, [open, draft, saved]);

  function openMenu() {
    setDraft(saved);
    setStatus('');
    dialogRef.current.showModal();
    setOpen(true);
    closeRef.current.focus();
  }

  function closeMenu() { dialogRef.current.close(); }

  function onClose() {
    setDraft(saved);
    setOpen(false);
    triggerRef.current.focus();
  }

  function update(event) {
    const { name, type, value, checked } = event.target;
    setDraft(current => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  }

  async function save(event) {
    event.preventDefault();
    if (cloud?.supportMode && !window.confirm('Pide a la persona titular que revise los ajustes. ¿Desea guardarlos?')) return;
    const next = { ...cloud?.accessibility, ...normalizeSettings(draft) };
    let ok = false;
    try { ok = cloud ? await cloud.save('accessibility', next) : writeStorage(settingsKey, next); } catch { /* El borrador permanece disponible para reintentar. */ }
    if (!ok) { setStatus('No se pudieron guardar los ajustes. Revisa la conexión e inténtalo de nuevo.'); return; }
    setSaved(next);
    closeMenu();
  }

  async function reset() {
    if (!window.confirm(cloud?.supportMode ? 'Pide a la persona titular que revise el cambio. ¿Desea restablecer los ajustes de accesibilidad?' : '¿Restablecer los ajustes de accesibilidad? Los usuarios registrados no se borrarán.')) return;
    const next = { ...cloud?.accessibility, ...defaults };
    if (!(cloud ? await cloud.save('accessibility', next) : writeStorage(settingsKey, next))) { setStatus('No se pudieron restablecer los ajustes en este navegador.'); return; }
    setSaved(next);
    setDraft(next);
    setStatus('Ajustes restablecidos.');
  }

  return <>
    <button ref={triggerRef} id="abrir-menu" className="access-trigger" type="button" aria-haspopup="dialog" aria-controls="menu-accesibilidad" aria-expanded={open} onClick={openMenu}><span className="access-icon" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="6" r="2.5" fill="currentColor"/><path d="M5.5 11.5 16 13l10.5-1.5M16 13v7m0 0-5 7m5-7 5 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/></svg></span><span>Accesibilidad</span></button>
    <dialog ref={dialogRef} id="menu-accesibilidad" aria-labelledby="menu-titulo" aria-describedby="menu-descripcion" onClose={onClose}>
      <div className="dialog-head"><div><h2 id="menu-titulo">Accesibilidad</h2><p id="menu-descripcion">Ajusta la vista según tus preferencias.</p></div><button ref={closeRef} type="button" className="icon-button" aria-label="Cerrar menú de accesibilidad" onClick={closeMenu}>×</button></div>
      <form onSubmit={save}>
        <div className="setting"><div><label htmlFor="contraste">Contraste</label><p>Elige el tema de la pantalla.</p></div><select id="contraste" name="contraste" value={draft.contraste} onChange={update}><option value="standard">Estándar</option><option value="high">Alto contraste</option></select></div>
        <div className="setting"><div><label htmlFor="tamano">Tamaño del texto</label><p>Haz que el texto sea más fácil de leer.</p></div><select id="tamano" name="tamano" value={draft.tamano} onChange={update}><option value="100">100 %</option><option value="125">125 %</option><option value="150">150 %</option><option value="200">200 %</option></select></div>
        <div className="setting"><div><label htmlFor="controles">Resaltar controles</label><p>Refuerza los bordes de botones y campos.</p></div><input id="controles" name="controles" type="checkbox" className="switch" checked={draft.controles} onChange={update} /></div>
        <div className="setting"><div><label htmlFor="espaciado">Espaciado de lectura</label><p>Aumenta la separación del texto.</p></div><input id="espaciado" name="espaciado" type="checkbox" className="switch" checked={draft.espaciado} onChange={update} /></div>
        <div className="setting"><div><label htmlFor="botones">Botones grandes</label><p>Amplía las áreas para seleccionar.</p></div><input id="botones" name="botones" type="checkbox" className="switch" checked={draft.botones} onChange={update} /></div>
        <p className="field-hint">Los cambios se muestran como vista previa. Guarda para conservarlos.</p>
        <p className="status" role="status" aria-live="polite">{status}</p>
        <div className="dialog-actions"><button className="button primary" type="submit">Guardar ajustes</button><button className="button secondary" type="button" onClick={closeMenu}>Cancelar</button><button className="button link-button" type="button" onClick={reset}>Restablecer</button></div>
      </form>
    </dialog>
  </>;
}
