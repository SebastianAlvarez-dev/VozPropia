import { useCallback, useEffect, useRef, useState } from 'react';
import { readStorage, writeStorage } from './almacenamiento.js';
import { agregarFrase, moverElemento, cambiarPalabra, sugerenciasPara } from './mensaje.js';
import Barrido from './Barrido.jsx';
import Dictado from './Dictado';
import Historial from './Historial';
import TableroPersonal from './TableroPersonal';
import PreferenciasComunicacion from './PreferenciasComunicacion';
import Mirada from './Mirada.jsx';
import { pictograma } from './pictogramas';
import { categoriaActiva, tarjetasCategoria, esMisFrases } from './tablero';

const categories = {
  'Palabras': [['👤', 'Yo'], ['💬', 'quiero'], ['➕', 'necesito'], ['❤️', 'me gusta'], ['🚫', 'no quiero'], ['📍', 'aquí'], ['🕒', 'ahora'], ['🙏', 'por favor']],
  'Personas': [['👤', 'mi familia'], ['👩', 'mamá'], ['👨', 'papá'], ['🧑', 'mi cuidador'], ['🧑‍⚕️', 'mi profesional de apoyo']],
  'Necesidades': [['💧', 'agua'], ['🍽️', 'comida'], ['🚻', 'ir al baño'], ['🛏️', 'descansar'], ['💊', 'medicina'], ['🪑', 'cambiar de posición']],
  'Sentimientos': [['🙂', 'Me siento bien'], ['😟', 'Me siento preocupado'], ['😔', 'Estoy triste'], ['😣', 'Siento dolor']],
  'Decisiones': [['✅', 'Sí'], ['❌', 'No'], ['✋', 'Para, por favor'], ['💬', 'Quiero decir algo']],
  'Ayuda': [['🙋', 'Necesito ayuda'], ['⚠️', 'Es urgente'], ['👤', 'Llama a alguien de confianza'], ['📍', 'Necesito cambiar de posición']]
};
const customKey = 'vozpropia-vocabulario-v1';
const voiceKey = 'vozpropia-voz-v1';

export default function Comunicador({ visible, cloud }) {
  const [message, setMessage] = useState(() => {
    if (cloud) return '';
    try { return sessionStorage.getItem('vozpropia-borrador-v1') || ''; } catch { return ''; }
  });
  const [practice, setPractice] = useState(false);
  const originalMessage = useRef('');
  const [editingPhrase, setEditingPhrase] = useState(null);
  const [category, setCategory] = useState('Palabras');
  const [boardState, setBoardState] = useState({ groups: [], ready: false });
  const [communication, setCommunication] = useState('Pictogramas y texto');
  const [custom, setCustom] = useState(() => {
    const data = cloud ? cloud.vocabulary : readStorage(customKey, []);
    return Array.isArray(data) ? data.filter(item => typeof item === 'string') : [];
  });
  const [newPhrase, setNewPhrase] = useState('');
  const [status, setStatus] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [aiStatus, setAiStatus] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  async function askAi() {
    if (!message.trim() || !window.confirm('Se enviará el texto actual a Groq para generar sugerencias. Según el plan, puede tener costo. ¿Continuar?')) return;
    setAiBusy(true); setAiStatus('Solicitando sugerencias...'); setAiSuggestions([]);
    try {
      const response = await fetch('/api/sugerencias', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: message }) });
      const result = await response.json().catch(() => ({ error: 'No se pudo conectar con el servidor de IA.' }));
      if (!response.ok || !Array.isArray(result.suggestions)) throw new Error(result.error || 'No se pudieron obtener sugerencias.');
      setAiSuggestions(result.suggestions); setAiStatus('Sugerencias listas para revisar y editar.');
    } catch (error) { setAiStatus(`${error.message === 'Failed to fetch' ? 'No se pudo conectar con el servidor de IA.' : error.message} Las demás sugerencias siguen disponibles.`); }
    setAiBusy(false);
  }
  const [voices, setVoices] = useState([]);
  const [voice, setVoice] = useState(() => {
    const data = cloud ? cloud.voice : readStorage(voiceKey, {});
    return { id: typeof data?.id === 'string' ? data.id : '', rate: Number(data?.rate) >= 0.5 && Number(data?.rate) <= 2 ? Number(data.rate) : 1, volume: Number(data?.volume) >= 0 && Number(data?.volume) <= 1 ? Number(data.volume) : 1, scan: data?.scan };
  });
  const [savedVoice, setSavedVoice] = useState(voice);
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

  useEffect(() => {
    if (cloud || practice) return;
    try { sessionStorage.setItem('vozpropia-borrador-v1', message); } catch { /* El borrador sigue disponible en pantalla. */ }
  }, [message, cloud, practice]);

  useEffect(() => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    const update = () => setVoices(synth.getVoices());
    update();
    synth.addEventListener('voiceschanged', update);
    return () => { synth.removeEventListener('voiceschanged', update); synth.cancel(); };
  }, [supported]);

  function append(text) {
    if (agregarFrase(message, text).length > 2000) { setStatus('El mensaje llegó al límite de 2000 caracteres.'); return; }
    setMessage(current => agregarFrase(current, text));
    setStatus(`Agregado: ${text}.`);
  }

  function speak(testMessage = null) {
    const text = testMessage || message.trim();
    if (!text) { setStatus('Escribe o selecciona un mensaje antes de reproducirlo.'); return; }
    if (!supported) { setStatus('La voz no está disponible en este navegador. Tu mensaje permanece visible.'); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const selected = voices.find(item => item.voiceURI === voice.id);
    if (selected) utterance.voice = selected;
    utterance.lang = selected?.lang || 'es-ES';
    utterance.rate = voice.rate;
    utterance.volume = voice.volume;
    utterance.onend = () => setStatus(testMessage ? 'Prueba de voz finalizada; no se guardó en el historial.' : 'Reproducción finalizada.');
    utterance.onerror = event => { if (!['canceled', 'interrupted'].includes(event.error)) setStatus('No se pudo reproducir la voz. Tu mensaje permanece visible.'); };
    window.speechSynthesis.speak(utterance);
    setStatus('Reproduciendo mensaje.');
  }

  async function addPhrase(event) {
    event.preventDefault();
    const text = newPhrase.trim();
    if (!text) { setStatus('Escribe una frase para agregarla.'); return; }
    const next = editingPhrase === null ? [...custom, text] : custom.map((item, index) => index === editingPhrase ? text : item);
    if (!(cloud ? await cloud.save('vocabulary', next) : writeStorage(customKey, next))) { setStatus('No se pudo guardar la frase. Inténtalo de nuevo.'); return; }
    setCustom(next); setNewPhrase(''); setEditingPhrase(null); setCategory('Mis frases'); setStatus('Frase guardada.');
  }

  async function removePhrase(index) {
    if (editingPhrase !== null) { setStatus('Guarda o cancela la edición antes de eliminar una frase.'); return; }
    if (!window.confirm(`¿Eliminar la frase «${custom[index]}»?`)) return;
    const next = custom.filter((_, i) => i !== index);
    if (!(cloud ? await cloud.save('vocabulary', next) : writeStorage(customKey, next))) { setStatus('No se pudo eliminar la frase.'); return; }
    setCustom(next); setStatus('Frase eliminada.');
  }

  async function movePhrase(index, direction) {
    if (editingPhrase !== null) { setStatus('Guarda o cancela la edición antes de ordenar las frases.'); return; }
    const next = moverElemento(custom, index, direction);
    if (!(cloud ? await cloud.save('vocabulary', next) : writeStorage(customKey, next))) { setStatus('No se pudo cambiar el orden.'); return; }
    setCustom(next); setStatus('Orden actualizado.');
  }

  async function saveVoice(event) {
    event.preventDefault();
    if (!(cloud ? await cloud.save('voice', voice) : writeStorage(voiceKey, voice))) { setStatus('No se pudieron guardar los ajustes de voz.'); return; }
    setSavedVoice(voice);
    setStatus('Ajustes de voz guardados.');
  }

  async function saveScan(scan) {
    const next = { ...savedVoice, scan };
    const ok = cloud ? await cloud.save('voice', next) : writeStorage(voiceKey, next);
    if (ok) { setSavedVoice(next); setVoice(current => ({ ...current, scan })); }
    return ok;
  }

  const onBoardChange = useCallback((groups, ready) => setBoardState({ groups, ready }), []);
  const personal = category.startsWith('personal:') ? boardState.groups.find(group => `personal:${group.name}` === category) : null;
  const activeCategory = categoriaActiva(category, boardState.groups, boardState.ready);
  const cards = tarjetasCategoria(activeCategory, boardState.groups, categories, custom);

  const suggestions = sugerenciasPara(message, custom);
  return <section className="wrap communicator page-content" aria-labelledby="comunicador-titulo">
    <p className="section-kicker">Tu espacio de comunicación</p>
    <h1 id="comunicador-titulo">Comunicador</h1>
    <p>Selecciona palabras o frases para construir tu mensaje. También puedes escribirlo o editarlo.</p>{cloud?.supportMode && <p className="notice">Estás configurando un perfil compartido. La reproducción de mensajes está reservada para la cuenta de la persona usuaria.</p>}<label className="practice-toggle"><input type="checkbox" checked={practice} onChange={event => { const next = event.target.checked; if (next) { originalMessage.current = message; setMessage(''); } else { setMessage(originalMessage.current); originalMessage.current = ''; } setPractice(next); }} /> Modo de prueba</label>{practice && <p className="notice">Modo de prueba: el mensaje de ensayo no se guarda en el historial. Al salir se recuperará el mensaje anterior.</p>}
    <div className="communicator-layout">
      <div className="message-panel">
        <h2>Tu mensaje</h2>
        <p>Revisa tu mensaje antes de reproducirlo.</p>
        <label htmlFor="mensaje">Escribe o edita lo que quieres decir</label>
        <textarea id="mensaje" rows="5" maxLength="2000" value={message} onChange={event => setMessage(event.target.value)} placeholder="Tu mensaje aparecerá aquí" />
        {message.trim() && <details className="board-details"><summary>Ordenar o quitar palabras</summary><p>También puedes editar directamente el texto del mensaje.</p><ol className="word-list">{message.trim().split(/\s+/u).map((word, index, words) => <li key={index}><span>{word}</span><button type="button" disabled={index === 0} aria-label={`Mover ${word} antes`} onClick={() => setMessage(current => cambiarPalabra(current, index, -1))}>←</button><button type="button" disabled={index === words.length - 1} aria-label={`Mover ${word} después`} onClick={() => setMessage(current => cambiarPalabra(current, index, 1))}>→</button><button type="button" aria-label={`Quitar ${word}`} onClick={() => setMessage(current => cambiarPalabra(current, index, 'remove'))}>Quitar</button></li>)}</ol></details>}
        {showSuggestions && suggestions.length > 0 && <section aria-labelledby="sugerencias-titulo" className="suggestion-panel"><h3 id="sugerencias-titulo">Sugerencias</h3><p>Basadas en el mensaje y tus frases.</p><div className="message-actions">{suggestions.map(text => <button className="button secondary" type="button" key={text} onClick={() => append(text)}>{text}</button>)}<button className="button secondary" type="button" onClick={() => setShowSuggestions(false)}>Ocultar sugerencias</button></div></section>}
        {!showSuggestions && <button className="button secondary" type="button" onClick={() => setShowSuggestions(true)}>Mostrar sugerencias</button>}
        {showSuggestions && <section className="suggestion-panel" aria-labelledby="ia-titulo"><h3 id="ia-titulo">Sugerencias con IA</h3><p>Obtén propuestas para completar o mejorar tu mensaje.</p><button className="button secondary" type="button" disabled={aiBusy || !message.trim() || message.length > 1000 || Boolean(cloud?.supportMode)} onClick={askAi}>Solicitar sugerencias con IA</button><p role="status">{aiStatus}</p><div className="message-actions">{aiSuggestions.map((text, index) => <button className="button secondary" type="button" key={index} onClick={() => { if (!window.confirm('¿Reemplazar el mensaje actual por esta propuesta para editarla?')) return; setMessage(text); setAiSuggestions([]); setAiStatus('Propuesta lista para editar.'); }}>{text}</button>)}</div></section>}
        <div className="message-actions"><button className="button primary" type="button" data-barrido="true" data-scan-group="acciones" disabled={Boolean(cloud?.supportMode)} onClick={() => speak()}>Reproducir mensaje</button><button className="button secondary" type="button" data-barrido="true" data-scan-group="acciones" onClick={() => { if (supported) window.speechSynthesis.cancel(); setStatus('Reproducción detenida.'); }}>Detener voz</button><button className="button secondary" type="button" data-barrido="true" data-scan-group="acciones" onClick={() => { if (!message.trim()) { setStatus('El mensaje ya está vacío.'); return; } if (window.confirm('¿Borrar todo el mensaje?')) { setMessage(''); setStatus('Mensaje borrado.'); } }}>Borrar mensaje</button></div>
        <p role="status" className="status" aria-live="polite">{status}</p><Dictado onText={append} visible={visible} practice={practice} /><Barrido visible={visible} category={activeCategory} settings={voice.scan} onSave={saveScan} /><Mirada visible={visible} />
        <Historial cloud={cloud} message={message} practice={practice} onUse={text => { if (message.trim() && !window.confirm('¿Reemplazar el mensaje actual con la frase guardada?')) return; setMessage(text); setStatus('Frase lista para revisar.'); }} />
        <details className="board-details"><summary>Opciones de voz</summary><form onSubmit={saveVoice} className="voice-form"><label htmlFor="voice">Voz</label><select id="voice" value={voice.id} onChange={event => setVoice({ ...voice, id: event.target.value })}><option value="">Voz predeterminada</option>{voices.map(item => <option value={item.voiceURI} key={item.voiceURI}>{item.name} ({item.lang})</option>)}</select><label htmlFor="rate">Velocidad: {voice.rate}</label><input id="rate" type="range" min="0.5" max="2" step="0.1" value={voice.rate} onChange={event => setVoice({ ...voice, rate: Number(event.target.value) })} /><label htmlFor="volume">Volumen: {Math.round(voice.volume * 100)} %</label><input id="volume" type="range" min="0" max="1" step="0.1" value={voice.volume} onChange={event => setVoice({ ...voice, volume: Number(event.target.value) })} /><button className="button secondary" type="button" disabled={Boolean(cloud?.supportMode)} onClick={() => speak('Esta es una prueba de voz.')}>Reproducir mensaje de prueba</button><button className="button secondary" type="submit">Guardar voz</button></form><p className="field-hint">La prueba no cambia el mensaje ni se guarda en el historial. Las voces dependen del navegador y del dispositivo.</p></details>
      </div>
      <div className="board-panel">
        <h2>Elige palabras y frases</h2>
        <p>Elige una categoría y luego selecciona lo que quieres añadir.</p>
        <div className="category-list" role="group" aria-label="Categorías de frases">{[...Object.keys(categories), 'Mis frases', ...boardState.groups.filter(group => !esMisFrases(group.name)).map(group => `personal:${group.name}`)].map(item => <button type="button" className="category-button" data-barrido="true" data-scan-group="categorias" aria-pressed={activeCategory === item} key={item} onClick={() => { setCategory(item); setStatus(`Categoría ${item.replace(/^personal:/, '')} seleccionada.`); }}>{item.startsWith('personal:') ? `${item.slice(9)} (personal)` : item}</button>)}</div>
        <details className="board-details"><summary>Mensajes rápidos</summary><p>Al elegir uno se coloca en tu mensaje para que puedas revisarlo y decidir si quieres reproducirlo. No contacta a servicios de emergencia.</p><div className="message-actions">{['Necesito ayuda', 'Siento dolor', 'Sí', 'No', 'Es urgente'].map(text => <button className="button secondary" type="button" key={text} onClick={() => { if (message.trim() && !window.confirm('¿Reemplazar el mensaje actual con esta frase rápida?')) return; setMessage(text); setStatus('Mensaje listo para revisar antes de reproducir.'); }}>{text}</button>)}</div></details>
        <div className={`phrase-grid mode-${communication === 'Texto' ? 'texto' : 'ambos'}`}>{cards.map(({ icon, text, image, personal: personalItem }, index) => <div className="phrase-card" key={`${text}-${index}`}><button type="button" className="phrase-button" data-barrido="true" onClick={() => append(text)} aria-label={text}>{communication !== 'Texto' && (image ? <img className="personal-card-image" src={image} alt="" /> : !personal && !personalItem && pictograma(text) ? <span className="pictogram" aria-hidden="true" style={pictograma(text)} /> : <span className="custom-card-symbol" aria-hidden="true">{icon}</span>)}<strong>{text}</strong></button>{activeCategory === 'Mis frases' && !personalItem && <div className="phrase-tools"><button type="button" aria-label={`Editar frase ${text}`} onClick={() => { if (editingPhrase !== null && editingPhrase !== index && !window.confirm('¿Descartar la edición actual?')) return; setNewPhrase(text); setEditingPhrase(index); document.getElementById('editor-frase').open = true; document.getElementById('frase-personal').focus(); }}>Editar</button><button type="button" aria-label={`Mover antes ${text}`} disabled={index === 0} onClick={() => movePhrase(index, -1)}>←</button><button type="button" aria-label={`Mover después ${text}`} disabled={index === custom.length - 1} onClick={() => movePhrase(index, 1)}>→</button><button type="button" aria-label={`Eliminar frase ${text}`} onClick={() => removePhrase(index)}>Eliminar</button></div>}</div>)}</div>
        {personal && personal.items.length === 0 && <p>Esta categoría aún no tiene botones. Puedes añadirlos en «Administrar categorías del tablero».</p>}
        {activeCategory === 'Mis frases' && cards.length === 0 && <p>Aún no tienes frases guardadas. Puedes añadir una abajo.</p>}
        {category === 'Ayuda' && <p className="field-hint">Estas frases no envían avisos ni contactan servicios de emergencia.</p>}
        <PreferenciasComunicacion cloud={cloud} board={boardState.groups} setCategory={setCategory} setShowSuggestions={setShowSuggestions} setCommunication={setCommunication} />
        <TableroPersonal cloud={cloud} onBoardChange={onBoardChange} />
        {activeCategory === 'Mis frases' && <details id="editor-frase" className="board-details"><summary>Administrar mis frases</summary><p>Estas frases aparecen en la categoría «Mis frases». Para añadir imágenes o crear otras categorías, usa «Administrar categorías del tablero».</p><form onSubmit={addPhrase} className="custom-form"><label htmlFor="frase-personal">Frase</label><input id="frase-personal" value={newPhrase} maxLength="120" onChange={event => setNewPhrase(event.target.value)} /><button className="button secondary" type="submit">Guardar frase</button>{editingPhrase !== null && <button className="button secondary" type="button" onClick={() => { setEditingPhrase(null); setNewPhrase(''); }}>Cancelar edición</button>}</form><p className="field-hint">{cloud ? 'Las frases se guardan en el perfil seleccionado.' : 'Las frases se guardan en este navegador y son visibles para quien use el dispositivo.'}</p></details>}
      </div>
    </div>
  </section>;
}
