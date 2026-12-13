import { useEffect, useState } from 'react';
import { supabase } from './nube';
import { readStorage } from './almacenamiento';
import { moverElemento } from './mensaje';
import { imagenValida, normalizarTablero, importarFrasesTablero, frasesPendientes, esMisFrases, destinoCategoria, moverCategoria, puedeOrdenarCategorias } from './tablero';

const key = 'vozpropia-tableros-v1';
const icons = [['💬', 'Conversación'], ['💧', 'Agua'], ['🍽️', 'Comida'], ['🏠', 'Casa'], ['👤', 'Persona'], ['🙂', 'Bienestar'], ['❤️', 'Afecto'], ['🙋', 'Ayuda']];

export default function TableroPersonal({ cloud, onBoardChange, legacyPhrases }) {
  const ownerId = cloud?.owner_id;
  const [board, setBoard] = useState(() => ownerId ? [] : normalizarTablero(cloud?.guest ? cloud.board : readStorage(key, [])));
  const [draft, setDraft] = useState(null);
  const [selected, setSelected] = useState(0);
  const [categoryName, setCategoryName] = useState('');
  const [phrase, setPhrase] = useState('');
  const [icon, setIcon] = useState(icons[0][0]);
  const [image, setImage] = useState('');
  const [editIndex, setEditIndex] = useState(null);
  const [ready, setReady] = useState(!ownerId);
  const [exists, setExists] = useState(false);
  const [version, setVersion] = useState(null);
  const [changed, setChanged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [preview, setPreview] = useState(false);
  const pendingPhrases = frasesPendientes(board, legacyPhrases);

  async function load() {
    if (!ownerId) return;
    const { data, error } = await supabase.from('vp_boards').select('board,version').eq('owner_id', ownerId).maybeSingle().catch(() => ({ error: true }));
    if (error) { setStatus('No se pudo actualizar el tablero. Los datos que ya estaban visibles se conservan; revisa la conexión y vuelve a intentar.'); return; }
    setBoard(normalizarTablero(data?.board)); setExists(Boolean(data)); setVersion(data?.version ?? null); setChanged(false); setReady(true); setStatus('Tablero actualizado.');
  }
  useEffect(() => {
    if (!ownerId) return;
    let active = true;
    supabase.from('vp_boards').select('board,version').eq('owner_id', ownerId).maybeSingle().then(({ data, error }) => {
      if (!active) return;
      if (error) setStatus('No se pudo cargar el tablero. Revisa la conexión y vuelve a intentar.');
      else { setBoard(normalizarTablero(data?.board)); setExists(Boolean(data)); setVersion(data?.version ?? null); setReady(true); }
    }).catch(() => { if (active) setStatus('No se pudo cargar el tablero. Revisa la conexión y vuelve a intentar.'); });
    return () => { active = false; };
  }, [ownerId]);

  useEffect(() => { onBoardChange(board, ready); }, [board, ready, onBoardChange]);

  useEffect(() => {
    if (!ownerId || !ready) return;
    let active = true;
    async function check() {
      try {
        const { data, error } = await supabase.from('vp_boards').select('version').eq('owner_id', ownerId).maybeSingle();
        if (active && !error && (data?.version ?? null) !== version) setChanged(true);
      } catch { /* Se volverá a comprobar en el siguiente intento. */ }
    }
    const timer = setInterval(check, 15000);
    window.addEventListener('focus', check);
    return () => { active = false; clearInterval(timer); window.removeEventListener('focus', check); };
  }, [ownerId, ready, version]);

  function addCategory(event) {
    event.preventDefault(); const name = categoryName.trim();
    if (!name) return;
    if (editIndex !== null || phrase.trim() || image) { setStatus('Aplica o descarta el botón antes de cambiar de categoría.'); return; }
    if (draft.some(group => group.name.toLocaleLowerCase('es') === name.toLocaleLowerCase('es'))) { setStatus('Ya existe una categoría con ese nombre.'); return; }
    setDraft([...draft, { name, items: [] }]); setSelected(draft.length); setCategoryName(''); setStatus('Categoría añadida a la vista previa.');
  }
  function addItem(event) {
    event.preventDefault(); const text = phrase.trim(); if (!text || !draft[selected]) return;
    const item = { text, icon, ...(image ? { image } : {}) };
    setDraft(draft.map((group, i) => i === selected ? { ...group, items: editIndex === null ? [...group.items, item] : group.items.map((old, j) => j === editIndex ? item : old) } : group));
    setPhrase(''); setImage(''); setEditIndex(null); setStatus('Botón actualizado en la vista previa.');
  }
  function chooseImage(event) {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 100000) { setStatus('Usa una imagen PNG, JPEG o WebP de hasta 100 KB.'); return; }
    const reader = new FileReader();
    reader.onload = () => { if (imagenValida(reader.result)) { setImage(reader.result); setStatus('Imagen añadida al borrador del botón.'); } else setStatus('La imagen no es válida.'); };
    reader.onerror = () => setStatus('No se pudo leer la imagen.');
    reader.readAsDataURL(file);
  }
  function moveCategory(index, direction) {
    const target = destinoCategoria(draft, index, direction);
    if (target === -1) return;
    const name = draft[index].name;
    setDraft(moverCategoria(draft, index, direction));
    if (selected === index) setSelected(target);
    else if (selected === target) setSelected(index);
    setStatus(`Categoría ${name} movida en el borrador. Guarda el tablero para aplicar el cambio.`);
  }
  function updateItems(items) { setDraft(draft.map((group, i) => i === selected ? { ...group, items } : group)); }
  async function save() {
    if (!cloud?.guest && (!cloud?.supportMode || !ownerId)) { setStatus('Solo una cuenta de apoyo autorizada puede editar este tablero.'); return; }
    if (new Blob([JSON.stringify(draft)]).size > 1000000) { setStatus('El tablero supera 1 MB. Quita o reduce algunas imágenes.'); return; }
    if (!window.confirm(cloud?.supportMode ? 'Pide a la persona usuaria que revise y confirme estos cambios. ¿Desea guardar el tablero?' : '¿Guardar esta organización del tablero?')) return;
    setBusy(true);
    let ok;
    if (cloud?.guest) ok = await cloud.save('board', draft);
    else if (ownerId) {
      try {
        const result = exists ? await supabase.from('vp_boards').update({ board: draft }).eq('owner_id', ownerId).eq('version', version).select('version').maybeSingle() : await supabase.from('vp_boards').insert({ owner_id: ownerId, board: draft }).select('version').maybeSingle();
        ok = !result.error && Boolean(result.data);
        if (ok) { setVersion(result.data.version); setChanged(false); }
        else if (!result.error || result.error.code === '23505') { setChanged(true); setStatus('El tablero cambió en otra sesión o ya no tienes acceso. El borrador se conserva; copia tus cambios, cancela la edición y actualiza el tablero antes de volver a guardarlo.'); setBusy(false); return; }
      } catch { ok = false; }
    }
    if (ok) { setBoard(draft); setExists(true); setDraft(null); setPreview(false); setSelected(0); setStatus('Tablero guardado.'); }
    else setStatus('No se pudo guardar. Los cambios permanecen para volver a intentarlo.');
    setBusy(false);
  }

  if (!cloud?.supportMode && !cloud?.guest) return <>{(!ready || status.startsWith('No se pudo')) && <p role="status">{status || 'Cargando tablero…'} {status && <button type="button" className="button secondary" onClick={load}>Reintentar</button>}</p>}{changed && <div className="notice" role="status"><p>Hay cambios disponibles en tu tablero.</p><button className="button secondary" type="button" onClick={load}>Actualizar tablero</button></div>}</>;

  return <details className="board-details"><summary>Administrar categorías del tablero</summary>
    {!ready ? <><p role="status">{status || 'Cargando tablero…'}</p><button type="button" className="button secondary" onClick={load}>Reintentar</button></> : <>
      <p>Crea categorías y botones con texto e imágenes. Pulsa «Confirmar y guardar» y espera la confirmación para que aparezcan en el tablero.</p>{cloud?.supportMode && <p>Los cambios guardados pertenecen a la cuenta que estás ayudando. Si esa persona tiene el comunicador abierto, podrá cargar el aviso de actualización del tablero.</p>}
      {changed && <div className="notice" role="status"><p>Hay cambios en el tablero guardado. {draft !== null && 'Tu borrador sigue intacto. Para actualizar, copia lo que necesites y cancela la edición.'}</p><button className="button secondary" type="button" disabled={draft !== null || busy} onClick={load}>Actualizar tablero</button></div>}
      {pendingPhrases.length > 0 && draft === null && <div className="legacy-import"><p>Tienes frases anteriores que puedes copiar a «Mis frases». Las originales se conservan.</p><button className="button secondary" type="button" disabled={busy || changed} onClick={() => { setDraft(importarFrasesTablero(board, pendingPhrases)); setSelected(0); setStatus('Revisa la copia y pulsa «Confirmar y guardar».'); }}>Copiar frases anteriores al tablero</button></div>}
      {board.length === 0 && <p>Aún no tienes categorías personales.</p>}

      {draft === null ? <button type="button" className="button secondary" onClick={() => { setDraft(structuredClone(board)); setSelected(0); setStatus(''); }}>Editar tablero</button> : <div className="board-editor">
        <h3>Editar tablero</h3><p>Los cambios se aplican solo al guardarlos. Puedes cancelarlos para conservar el tablero anterior.</p>
        <form onSubmit={addCategory} className="custom-form"><label htmlFor="new-category">Nueva categoría</label><input id="new-category" maxLength="40" value={categoryName} onChange={e => setCategoryName(e.target.value)} /><button className="button secondary" type="submit">Añadir categoría</button></form>
        {draft.length > 0 && <><label htmlFor="edit-category">Categoría a editar</label><select id="edit-category" value={selected} onChange={e => { if ((editIndex !== null || phrase.trim() || image) && !window.confirm('Hay un botón sin aplicar. ¿Descartar su edición?')) return; setSelected(Number(e.target.value)); setEditIndex(null); setPhrase(''); setImage(''); }}>{draft.map((group,i) => <option key={i} value={i}>{group.name}</option>)}</select>
          {puedeOrdenarCategorias(draft) && <details className="category-order"><summary>Ordenar categorías</summary><p>Orden de categorías: los cambios se aplican al guardar. «Mis frases» siempre aparece en una posición fija.</p><ol><li>Mis frases <span className="field-hint">(posición fija)</span></li>{draft.map((group, i) => !esMisFrases(group.name) && <li key={group.name}><span>{group.name}</span><div className="message-actions"><button className="button secondary" type="button" aria-label={`Mover ${group.name} antes`} disabled={destinoCategoria(draft, i, -1) === -1 || editIndex !== null || Boolean(phrase.trim()) || Boolean(image)} onClick={() => moveCategory(i, -1)}>← Antes</button><button className="button secondary" type="button" aria-label={`Mover ${group.name} después`} disabled={destinoCategoria(draft, i, 1) === -1 || editIndex !== null || Boolean(phrase.trim()) || Boolean(image)} onClick={() => moveCategory(i, 1)}>Después →</button></div></li>)}</ol></details>}
          <div className="message-actions"><button className="button secondary" type="button" disabled={editIndex !== null} onClick={() => { if (window.confirm('¿Quitar esta categoría y sus botones de la propuesta?')) { setDraft(draft.filter((_, i) => i !== selected)); setSelected(0); } }}>Quitar categoría seleccionada</button></div>
          <form onSubmit={addItem} className="custom-form"><label htmlFor="new-board-item">Texto del botón</label><input id="new-board-item" maxLength="120" required value={phrase} onChange={e => setPhrase(e.target.value)} /><label htmlFor="board-icon">Símbolo cuando no hay imagen</label><select id="board-icon" value={icon} onChange={e => setIcon(e.target.value)}>{icons.map(([value, label]) => <option key={value} value={value}>{value} {label}</option>)}</select><label htmlFor="board-image">Imagen propia opcional (PNG, JPEG o WebP, hasta 100 KB)</label><input id="board-image" type="file" accept="image/png,image/jpeg,image/webp" onChange={chooseImage} />{image && <><img className="board-image-preview" src={image} alt="Vista previa de la imagen seleccionada" /><button type="button" className="button secondary" onClick={() => setImage('')}>Quitar imagen</button></>}<button type="submit" className="button secondary">{editIndex === null ? 'Añadir botón' : 'Aplicar edición'}</button>{editIndex !== null && <button type="button" className="button secondary" onClick={() => { setEditIndex(null); setPhrase(''); setImage(''); }}>Cancelar edición del botón</button>}</form>
          <ul className="history-list">{draft[selected]?.items.map((item,i,all) => <li key={i}><span>{item.image ? <img className="board-image-preview" src={item.image} alt="" /> : item.icon} {item.text}</span><button type="button" aria-label={`Editar ${item.text}`} onClick={() => { setEditIndex(i); setPhrase(item.text); setIcon(item.icon); setImage(item.image || ''); document.getElementById('new-board-item')?.focus(); }}>Editar</button><button type="button" aria-label={`Mover ${item.text} antes`} disabled={i===0 || editIndex !== null} onClick={() => updateItems(moverElemento(all,i,-1))}>←</button><button type="button" aria-label={`Mover ${item.text} después`} disabled={i===all.length-1 || editIndex !== null} onClick={() => updateItems(moverElemento(all,i,1))}>→</button><button type="button" disabled={editIndex !== null} onClick={() => updateItems(all.filter((_,j)=>i!==j))}>Quitar</button></li>)}</ul></>}
        {(editIndex !== null || phrase.trim() || image || categoryName.trim()) && <p>Aplica o borra los datos que quedan en los campos antes de guardar el tablero.</p>}
        <div className="message-actions"><button className="button secondary" type="button" onClick={() => setPreview(!preview)}>{preview ? 'Ocultar vista previa' : 'Ver vista previa'}</button><button className="button primary" type="button" disabled={busy || editIndex !== null || Boolean(phrase.trim()) || Boolean(image) || Boolean(categoryName.trim())} onClick={save}>Confirmar y guardar</button><button className="button secondary" type="button" disabled={busy} onClick={() => { setDraft(null); setPreview(false); setEditIndex(null); setPhrase(''); setImage(''); setCategoryName(''); setStatus('Cambios descartados.'); }}>Cancelar</button></div>
        {preview && <section><h3>Vista previa</h3>{draft.length === 0 ? <p>El tablero estará vacío.</p> : draft.map((group,i) => <div key={i}><h4>{group.name}</h4><div className="category-list">{group.items.length ? group.items.map((item,j) => <span className="preview-pictogram" key={j}>{item.image ? <img src={item.image} alt="" /> : <span aria-hidden="true">{item.icon}</span>} {item.text}</span>) : 'Sin botones'}</div></div>)}</section>}
      </div>}
    </>}
    <p role="status" aria-live="polite">{status}</p>
  </details>;
}
