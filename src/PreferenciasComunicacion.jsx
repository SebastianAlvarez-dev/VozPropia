import { useEffect, useState } from 'react';
import { readStorage, writeStorage } from './almacenamiento';
import { supabase } from './nube';

const key = 'vozpropia-preferencias-comunicacion-v1';
const categories = ['Palabras', 'Personas', 'Necesidades', 'Sentimientos', 'Decisiones', 'Ayuda', 'Mis frases'];
const defaults = { category: 'Palabras', suggestions: true, communication: 'Pictogramas y texto', notes: '' };
function normalize(value) {
  return { category: categories.includes(value?.category) ? value.category : defaults.category, suggestions: typeof value?.suggestions === 'boolean' ? value.suggestions : true, communication: ['Pictogramas y texto', 'Pictogramas', 'Texto'].includes(value?.communication) ? value.communication : defaults.communication, notes: typeof value?.notes === 'string' ? value.notes.slice(0, 300) : '' };
}

export default function PreferenciasComunicacion({ cloud, setCategory, setShowSuggestions }) {
  const ownerId = cloud?.owner_id;
  const [saved, setSaved] = useState(() => ownerId ? null : normalize(readStorage(key, {})));
  const [draft, setDraft] = useState(() => ownerId ? null : normalize(readStorage(key, {})));
  const [exists, setExists] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!ownerId) return;
    let active = true;
    supabase.from('vp_communication').select('preferences').eq('owner_id', ownerId).maybeSingle().then(({ data, error: problem }) => {
      if (!active) return;
      if (problem) { setError('No se pudieron cargar las preferencias. Comprueba la conexión.'); return; }
      const next = normalize(data?.preferences); setSaved(next); setDraft(next); setExists(Boolean(data)); setError('');
    });
    return () => { active = false; };
  }, [ownerId, revision]);
  useEffect(() => {
    if (!saved) return;
    setCategory(saved.category); setShowSuggestions(saved.suggestions);
  }, [saved, setCategory, setShowSuggestions]);

  async function save(event) {
    event.preventDefault();
    if (!window.confirm(cloud?.supportMode ? 'Pide a la persona usuaria que revise las preferencias. ¿Desea guardarlas?' : '¿Guardar estas preferencias de comunicación?')) return;
    setBusy(true);
    let ok;
    if (ownerId) {
      if (!exists && cloud.supportMode) { setError('La persona usuaria debe guardar primero sus preferencias antes de que una cuenta de apoyo las modifique.'); setBusy(false); return; }
      const result = exists ? await supabase.from('vp_communication').update({ preferences: draft }).eq('owner_id', ownerId).select('owner_id').maybeSingle() : await supabase.from('vp_communication').insert({ owner_id: ownerId, preferences: draft }).select('owner_id').maybeSingle();
      ok = !result.error && Boolean(result.data);
    } else ok = writeStorage(key, draft);
    if (ok) { setSaved(draft); setExists(true); setError('Preferencias guardadas y aplicadas.'); }
    else setError('No se pudieron guardar. El formulario conserva los cambios para reintentar.');
    setBusy(false);
  }

  return <details className="board-details"><summary>Preferencias de comunicación</summary>
    <p>Configura solo lo indicado por la persona usuaria. La información de discapacidad no cambia estas opciones automáticamente.</p>
    {!draft ? <><p role="status">{error || 'Cargando preferencias…'}</p>{error && <button className="button secondary" type="button" onClick={() => setRevision(value => value + 1)}>Reintentar</button>}</> : <form className="custom-form" onSubmit={save}>
      <label htmlFor="comm-type">Forma preferida de comunicación</label><select id="comm-type" value={draft.communication} onChange={e => setDraft({ ...draft, communication: e.target.value })}><option>Pictogramas y texto</option><option>Pictogramas</option><option>Texto</option></select>
      <p className="field-hint">Este dato describe la preferencia; el texto y los pictogramas siguen disponibles.</p>
      <label htmlFor="comm-category">Categoría inicial del tablero</label><select id="comm-category" value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value })}>{categories.map(name => <option key={name}>{name}</option>)}</select>
      <label><input type="checkbox" checked={draft.suggestions} onChange={e => setDraft({ ...draft, suggestions: e.target.checked })} /> Mostrar sugerencias al abrir el comunicador</label>
      <label htmlFor="comm-notes">Apoyo preferido (opcional)</label><textarea id="comm-notes" maxLength="300" value={draft.notes} onChange={e => setDraft({ ...draft, notes: e.target.value })} />
      <div className="message-actions"><button className="button primary" type="submit" disabled={busy}>Revisar y guardar preferencias</button><button className="button secondary" type="button" disabled={busy} onClick={() => { setDraft(saved); setError('Cambios descartados.'); }}>Cancelar cambios</button></div>
      <p role="status">{error}</p>
    </form>}
  </details>;
}
