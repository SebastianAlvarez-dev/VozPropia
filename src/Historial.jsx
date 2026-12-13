import { useEffect, useState } from 'react';
import { supabase } from './nube';
import { readStorage, writeStorage } from './almacenamiento';

const localKey = 'vozpropia-historial-v1';

export default function Historial({ cloud, message, onUse }) {
  const ownerId = cloud?.owner_id || null;
  const [items, setItems] = useState(() => { const saved = cloud?.guest ? cloud.history : cloud ? [] : readStorage(localKey, []); return Array.isArray(saved) ? saved : []; });
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [allowed, setAllowed] = useState(!cloud?.supportMode);

  async function load() {
    if (!ownerId) return;
    setBusy(true);
    try {
      if (cloud.supportMode) {
        const { data: permission, error: permissionError } = await supabase.from('vp_history_access').select('owner_id').eq('owner_id', ownerId).maybeSingle();
        if (permissionError || !permission) { setItems([]); setAllowed(false); setStatus(permissionError ? 'No se pudo comprobar el permiso de historial. Revisa la conexión.' : 'La persona titular debe autorizar por separado la lectura del historial desde Mi cuenta.'); return; }
        setAllowed(true);
      }
      const { data, error } = await supabase.from('vp_history').select('id,message,created_at').eq('owner_id', ownerId).order('created_at', { ascending: false }).limit(100);
      if (error) { setItems([]); setStatus('No se pudo cargar el historial. Inténtalo de nuevo.'); }
      else { setItems(data); setStatus('Historial actualizado.'); }
    } catch { setItems([]); setAllowed(false); setStatus('No se pudo conectar para actualizar el historial. Inténtalo de nuevo.'); }
    finally { setBusy(false); }
  }

  useEffect(() => {
    if (!ownerId) return;
    let active = true;
    async function refresh() {
      try {
      if (cloud.supportMode) {
        const { data, error } = await supabase.from('vp_history_access').select('owner_id').eq('owner_id', ownerId).maybeSingle();
        if (!active) return;
        if (error || !data) { setAllowed(false); setItems([]); setStatus(error ? 'No se pudo comprobar el permiso de historial.' : 'La persona titular no ha autorizado la lectura del historial.'); return; }
        setAllowed(true);
      }
      const { data, error } = await supabase.from('vp_history').select('id,message,created_at').eq('owner_id', ownerId).order('created_at', { ascending: false }).limit(100);
      if (!active) return;
      if (error) { setItems([]); setStatus('No se pudo cargar el historial.'); } else { setItems(data); setStatus(''); }
      } catch { if (active) { setItems([]); setAllowed(false); setStatus('No se pudo conectar para cargar el historial. Inténtalo de nuevo.'); } }
    }
    refresh();
    const timer = cloud.supportMode ? setInterval(refresh, 15000) : null;
    window.addEventListener('focus', refresh);
    return () => { active = false; clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, [ownerId, cloud?.supportMode]);

  async function save() {
    const text = message.trim();
    if (!text) return;
    setBusy(true);
    if (cloud?.guest) {
      const next = [{ id: crypto.randomUUID(), message: text, created_at: new Date().toISOString() }, ...items].slice(0, 100);
      if (await cloud.save('history', next)) { setItems(next); setStatus('Frase guardada en la sesión de invitado.'); }
      else setStatus('No se pudo guardar la frase. Tu mensaje sigue visible.');
    } else if (cloud) {
      const { data, error } = await supabase.from('vp_history').insert({ message: text }).select('id,message,created_at').single();
      if (error) setStatus('No se pudo guardar la frase. Tu mensaje sigue visible.');
      else { setItems(current => [data, ...current].slice(0, 100)); setStatus('Frase guardada en tu historial.'); }
    } else {
      const next = [{ id: crypto.randomUUID(), message: text, created_at: new Date().toISOString() }, ...(Array.isArray(items) ? items : [])].slice(0, 100);
      if (writeStorage(localKey, next)) { setItems(next); setStatus('Frase guardada en este navegador.'); }
      else setStatus('No se pudo guardar la frase. Tu mensaje sigue visible.');
    }
    setBusy(false);
  }

  async function remove(item) {
    if (!window.confirm(`¿Eliminar del historial «${item.message}»?`)) return;
    setBusy(true);
    if (cloud?.guest) {
      if (!await cloud.save('history', items.filter(row => row.id !== item.id))) { setStatus('No se pudo eliminar la frase.'); setBusy(false); return; }
    } else if (cloud) {
      const { data, error } = await supabase.from('vp_history').delete().eq('id', item.id).select('id').maybeSingle();
      if (error || !data) { setStatus('No se pudo eliminar la frase.'); setBusy(false); return; }
    } else if (!writeStorage(localKey, items.filter(row => row.id !== item.id))) { setStatus('No se pudo eliminar la frase.'); setBusy(false); return; }
    setItems(current => current.filter(row => row.id !== item.id)); setStatus('Frase eliminada del historial.'); setBusy(false);
  }

  return <details className="board-details"><summary>Historial de frases</summary>
    <p>{cloud?.guest ? 'Las frases se borrarán al salir del modo invitado.' : cloud?.supportMode ? (allowed ? 'Puedes consultar este historial. Solo su titular puede añadir o eliminar frases.' : 'La persona titular debe autorizarte para consultar su historial.') : cloud ? 'Puedes autorizar por separado la lectura a una cuenta de apoyo desde Mi cuenta.' : 'Las frases guardadas aquí son visibles para quien use este navegador.'}</p>
    <div className="history-actions">{!cloud?.supportMode && <button type="button" className="button secondary" disabled={busy} aria-disabled={!message.trim()} data-guia={message.trim() ? 'Guardar mensaje en el historial' : 'Guardar mensaje en el historial. Primero escribe o selecciona un mensaje.'} onClick={save}>Guardar mensaje en el historial</button>}
    {cloud && !cloud.guest && <button type="button" className="button secondary" disabled={busy} onClick={load}>Actualizar historial</button>}</div>
    <p role="status">{status}</p>
    {allowed && (items.length === 0 ? <p>No hay frases guardadas.</p> : <ul className="history-list">{items.map(item => <li key={item.id}><span tabIndex={0} data-guia={item.message}>{item.message}</span>{!cloud?.supportMode && <><button type="button" aria-label={`Usar frase: ${item.message}`} onClick={() => onUse(item.message)}>Usar frase</button><button type="button" aria-label={`Eliminar frase: ${item.message}`} disabled={busy} onClick={() => remove(item)}>Eliminar</button></>}</li>)}</ul>)}
  </details>;
}
