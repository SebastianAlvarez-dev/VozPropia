import { useCallback, useEffect, useRef, useState } from 'react';
import { readStorage, writeStorage } from './almacenamiento.js';
import { agregarFrase, cambiarPalabra } from './mensaje.js';
import Barrido from './Barrido.jsx';
import Dictado from './Dictado';
import Historial from './Historial';
import TableroPersonal from './TableroPersonal';
import PreferenciasComunicacion from './PreferenciasComunicacion';
import Mirada from './Mirada.jsx';
import { pictograma } from './pictogramas';
import { categoriaActiva, tarjetasCategoria, categoriasDisponibles } from './tablero';
import { vistaAdaptada } from './vistaAdaptada';
import { crearGuiaVoz } from './guiaVoz';
import { destinoRecorrido } from './recorridoPictogramas';
import { leerPreferenciaGuia, guardarPreferenciaGuia } from './preferenciaGuia';

function almacenamientoGuia(guest) { try { return guest ? window.sessionStorage : window.localStorage; } catch { return null; } }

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
const voiceSamples = { es: 'Hola, esta es una prueba de voz.', en: 'Hello, this is a voice test.', pt: 'Olá, este é um teste de voz.', fr: 'Bonjour, ceci est un test de voix.', de: 'Hallo, dies ist ein Sprachtest.' };

export default function Comunicador({ visible, cloud }) {
  const [message, setMessage] = useState(() => {
    if (cloud) return '';
    try { return sessionStorage.getItem('vozpropia-borrador-v1') || ''; } catch { return ''; }
  });
  const aiAbort = useRef(null);
  const [category, setCategory] = useState('Palabras');
  const [boardState, setBoardState] = useState({ groups: [], ready: false });
  const [communication, setCommunication] = useState('Pictogramas y texto');
  const [custom] = useState(() => {
    const data = cloud ? cloud.vocabulary : readStorage(customKey, []);
    return Array.isArray(data) ? data.filter(item => typeof item === 'string') : [];
  });
  const [status, setStatus] = useState('');
  const perfilGuia = cloud?.guest ? 'invitado' : cloud?.owner_id || 'local';
  const [preferenciaGuia] = useState(() => leerPreferenciaGuia(almacenamientoGuia(cloud?.guest), perfilGuia, vistaAdaptada(cloud?.accessibility)?.ceguera === true));
  const [guiaActiva, setGuiaActiva] = useState(preferenciaGuia.activa);
  const [guiaAviso, setGuiaAviso] = useState(preferenciaGuia.error ? 'No se pudo leer la preferencia de voz de este navegador.' : '');
  const guia = useRef(null);
  const tablero = useRef(null);
  const categoriaRecorrido = useRef(null);
  const [, setShowSuggestions] = useState(true);
  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [aiStatus, setAiStatus] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  function informarIA(texto) {
    setAiStatus(texto);
    if (guiaActiva) guia.current?.leer(texto);
  }
  async function askAi() {
    if (aiBusy) return;
    if (!message.trim()) { informarIA('Escribe o selecciona un mensaje antes de pedir sugerencias con IA.'); return; }
    if (message.length > 1000) { informarIA('El mensaje debe tener como máximo 1000 caracteres para pedir sugerencias con IA.'); return; }
    if (!window.confirm('Se enviará el texto actual a Groq para generar sugerencias. Según el plan, puede tener costo. ¿Continuar?')) return;
    const controller = new AbortController(); aiAbort.current = controller;
    setAiBusy(true); setAiStatus('Solicitando sugerencias...'); setAiSuggestions([]);
    try {
      const response = await fetch('/api/sugerencias', { signal: controller.signal, method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: message }) });
      const result = await response.json().catch(() => ({ error: 'No se pudo conectar con el servidor de IA.' }));
      if (!response.ok || !Array.isArray(result.suggestions)) throw new Error(result.error || 'No se pudieron obtener sugerencias.');
      setAiSuggestions(result.suggestions); informarIA('Sugerencias listas para revisar y editar.');
    } catch (error) { if (error.name !== 'AbortError') informarIA(`${error.message === 'Failed to fetch' ? 'No se pudo conectar con el servidor de IA.' : error.message} Puedes seguir usando el comunicador.`); }
    if (aiAbort.current === controller) { aiAbort.current = null; setAiBusy(false); }
  }
  const [voices, setVoices] = useState([]);
  const [languageChoice, setLanguageChoice] = useState(null);
  const [voice, setVoice] = useState(() => {
    const data = cloud ? cloud.voice : readStorage(voiceKey, {});
    return { id: typeof data?.id === 'string' ? data.id : '', rate: Number(data?.rate) >= 0.5 && Number(data?.rate) <= 2 ? Number(data.rate) : 1, volume: Number(data?.volume) >= 0 && Number(data?.volume) <= 1 ? Number(data.volume) : 1, scan: data?.scan };
  });
  const [savedVoice, setSavedVoice] = useState(voice);
  const baseLanguage = value => (value || '').split(/[-_]/u)[0].toLowerCase();
  const supportedLanguages = ['es', 'en', 'pt'];
  const savedLanguage = baseLanguage(voices.find(item => item.voiceURI === voice.id)?.lang);
  const selectedLanguage = languageChoice ?? (supportedLanguages.includes(savedLanguage) ? savedLanguage : 'es');
  const languages = supportedLanguages;
  const allowedRegions = new Map();
  for (const item of voices) {
    const language = baseLanguage(item.lang);
    if (!supportedLanguages.includes(language)) continue;
    const regions = allowedRegions.get(language) || [];
    if (!regions.includes(item.lang) && regions.length < 3) regions.push(item.lang);
    allowedRegions.set(language, regions);
  }
  const currentVoice = voices.find(item => item.voiceURI === voice.id);
  if (currentVoice && supportedLanguages.includes(savedLanguage)) {
    const regions = allowedRegions.get(savedLanguage);
    if (!regions.includes(currentVoice.lang)) regions.splice(2, 1, currentVoice.lang);
  }
  const matchingVoices = voices.filter(item => baseLanguage(item.lang) === selectedLanguage && allowedRegions.get(selectedLanguage)?.includes(item.lang));
  const filteredVoices = matchingVoices.slice(0, 4);
  const chosenVoice = matchingVoices.find(item => item.voiceURI === voice.id);
  if (chosenVoice && !filteredVoices.includes(chosenVoice)) filteredVoices.splice(3, 1, chosenVoice);
  const languageNames = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['es'], { type: 'language' }) : null;
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  useEffect(() => {
    if (!visible) { guia.current?.detener(); if (supported) window.speechSynthesis.cancel(); aiAbort.current?.abort(); }
    return () => guia.current?.detener();
  }, [visible, supported]);

  useEffect(() => {
    if (cloud) return;
    try { sessionStorage.setItem('vozpropia-borrador-v1', message); } catch { /* El borrador sigue disponible en pantalla. */ }
  }, [message, cloud]);

  useEffect(() => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    guia.current = crearGuiaVoz(synth, text => new window.SpeechSynthesisUtterance(text), error => { if (error === 'not-allowed') { setGuiaActiva(false); setGuiaAviso('El navegador bloqueó la voz automática. Pulsa Activar guía por voz para intentarlo de nuevo.'); } else setGuiaAviso('No se pudo usar la guía por voz. Comprueba la voz del dispositivo.'); });
    const update = () => setVoices(synth.getVoices());
    update();
    synth.addEventListener('voiceschanged', update);
    return () => { synth.removeEventListener('voiceschanged', update); synth.cancel(); };
  }, [supported]);

  function append(text) {
    if (agregarFrase(message, text).length > 2000) { setStatus('El mensaje llegó al límite de 2000 caracteres.'); return; }
    setMessage(current => agregarFrase(current, text));
    setStatus(`Agregado: ${text}.`);
    if (guiaActiva) guia.current?.leer(`Agregado: ${text}`);
  }

  function speak(testMessage = null) {
    const text = testMessage || message.trim();
    if (!text) { setStatus('Escribe o selecciona un mensaje antes de reproducirlo.'); return; }
    if (selectedLanguage && !voices.some(item => baseLanguage(item.lang) === selectedLanguage)) { setStatus('No hay voces disponibles para este idioma en tu dispositivo. Elige otro idioma.'); return; }
    if (!supported) { setStatus('La voz no está disponible en este navegador. Tu mensaje permanece visible.'); return; }
    guia.current?.detener();
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const selected = filteredVoices.find(item => item.voiceURI === voice.id) || filteredVoices[0];
    if (selected) utterance.voice = selected;
    utterance.lang = selected?.lang || selectedLanguage;
    utterance.rate = voice.rate;
    utterance.volume = voice.volume;
    utterance.onend = () => setStatus(testMessage ? 'Prueba de voz finalizada; no se guardó en el historial.' : 'Reproducción finalizada.');
    utterance.onerror = event => { if (!['canceled', 'interrupted'].includes(event.error)) setStatus('No se pudo reproducir la voz. Tu mensaje permanece visible.'); };
    window.speechSynthesis.speak(utterance);
    setStatus('Reproduciendo mensaje.');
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
  const vista = vistaAdaptada(cloud?.accessibility);
  const availableCategories = categoriasDisponibles(Object.keys(categories), boardState.groups, custom);
  const personal = category.startsWith('personal:') ? boardState.groups.find(group => `personal:${group.name}` === category) : null;
  const selectedCategory = categoriaActiva(category, boardState.groups, boardState.ready);
  const activeCategory = availableCategories.includes(selectedCategory) ? selectedCategory : availableCategories[0];
  const cards = tarjetasCategoria(activeCategory, boardState.groups, categories, custom);

  return <section className="wrap communicator page-content" aria-labelledby="comunicador-titulo" onFocus={event => { if (!guiaActiva || !visible) return; const target = event.target; const nombre = target.dataset.guia || target.getAttribute('aria-label') || target.labels?.[0]?.textContent || (target.matches('button, summary') ? target.textContent : ''); if (nombre) guia.current?.leer(nombre.trim()); }}>
    <p className="section-kicker">Tu espacio de comunicación</p>
    <h1 id="comunicador-titulo">Comunicador</h1>
    <p>Selecciona palabras o frases para construir tu mensaje. También puedes escribirlo o editarlo.</p>{vista?.ceguera && <p>Usa Tab para recorrer los controles y Enter o Espacio para seleccionarlos. Puedes usar tu lector de pantalla para escuchar las opciones y revisar el mensaje.</p>}{cloud?.supportMode && <p className="notice">Estás ayudando con un perfil compartido. Revisa los mensajes con la persona usuaria; la reproducción requiere pulsar el botón y la IA pide confirmación antes de enviar texto.</p>}
    <div className="message-actions"><button className="button secondary" type="button" aria-pressed={guiaActiva} disabled={!supported} onClick={() => { const activa = !guiaActiva; if (!activa) guia.current?.detener(); setGuiaActiva(activa); setGuiaAviso(guardarPreferenciaGuia(almacenamientoGuia(cloud?.guest), perfilGuia, activa) ? '' : 'No se pudo guardar esta elección. Se mantendrá durante esta sesión.'); if (activa) guia.current?.leer('Guía por voz activada. Usa Tab para escuchar las categorías y los pictogramas.'); }}>{guiaActiva ? 'Desactivar guía por voz' : 'Activar guía por voz'}</button></div>
    <p className="field-hint">{supported ? 'La guía lee categorías, pictogramas y controles principales al recibir el foco. Si usas otro lector de pantalla, puedes dejarla apagada para evitar voces simultáneas.' : 'La guía por voz no está disponible en este navegador.'}</p><p role="status">{guiaAviso}</p>
    <div className="communicator-layout">
      <div className="message-panel">
        <h2>Tu mensaje</h2>
        <p>Revisa tu mensaje antes de reproducirlo.</p>
        <label htmlFor="mensaje">Escribe o edita lo que quieres decir</label>
        <textarea id="mensaje" data-guia="Escribe o edita tu mensaje" rows="5" maxLength="2000" value={message} onChange={event => setMessage(event.target.value)} placeholder="Tu mensaje aparecerá aquí" />
        <div className="message-actions"><button className="button primary" type="button" data-guia="Reproducir mensaje" data-barrido="true" data-scan-group="acciones" onClick={() => speak()}>Reproducir mensaje</button><button className="button secondary" type="button" data-guia="Detener voz" data-barrido="true" data-scan-group="acciones" onClick={() => { if (supported) window.speechSynthesis.cancel(); setStatus('Reproducción detenida.'); }}>Detener voz</button><button className="button secondary" type="button" data-guia="Quitar última palabra" data-barrido="true" data-scan-group="acciones" aria-disabled={!message.trim()} onClick={() => { if (!message.trim()) { setStatus('No hay palabras para quitar.'); return; } setMessage(current => current.trimEnd().replace(/\S+$/u, '').trimEnd()); setStatus('Última palabra quitada.'); }}>Quitar última palabra</button><button className="button secondary" type="button" data-guia="Borrar mensaje" data-barrido="true" data-scan-group="acciones" onClick={() => { if (!message.trim()) { setStatus('El mensaje ya está vacío.'); return; } if (window.confirm('¿Borrar todo el mensaje?')) { setMessage(''); setStatus('Mensaje borrado.'); } }}>Borrar mensaje</button></div>
        {message.trim() && <details className="board-details"><summary>Ordenar o quitar palabras</summary><p>También puedes editar directamente el texto del mensaje.</p><ol className="word-list">{message.trim().split(/\s+/u).map((word, index, words) => <li key={index}><span>{word}</span><button type="button" disabled={index === 0} aria-label={`Mover ${word} antes`} onClick={() => setMessage(current => cambiarPalabra(current, index, -1))}>←</button><button type="button" disabled={index === words.length - 1} aria-label={`Mover ${word} después`} onClick={() => setMessage(current => cambiarPalabra(current, index, 1))}>→</button><button type="button" aria-label={`Quitar ${word}`} onClick={() => setMessage(current => cambiarPalabra(current, index, 'remove'))}>Quitar</button></li>)}</ol></details>}
        {<section className="suggestion-panel" aria-labelledby="ia-titulo"><h3 id="ia-titulo">Sugerencias con IA</h3><p id="ia-ayuda">Escribe o selecciona un mensaje antes de solicitar propuestas.</p><button className="button secondary" type="button" disabled={aiBusy} aria-describedby="ia-ayuda" onClick={askAi}>Solicitar sugerencias con IA</button><p role="status">{aiStatus}</p><div className="message-actions">{aiSuggestions.map((text, index) => <button className="button secondary" type="button" key={index} onClick={() => { if (!window.confirm('¿Reemplazar el mensaje actual por esta propuesta para editarla?')) return; setMessage(text); setAiSuggestions([]); setAiStatus('Propuesta lista para editar.'); }}>{text}</button>)}</div></section>}
        <p role="status" className="status" aria-live="polite">{status}</p>{(!vista || vista.barrido) && <Barrido visible={visible} category={activeCategory} settings={voice.scan} onSave={saveScan} />}{vista?.mirada && <Mirada visible={visible} />}{vista?.dictado && <Dictado onText={append} visible={visible} onStart={() => guia.current?.detener()} />}{!vista && <details className="advanced-options" defaultOpen><summary>Más opciones de comunicación</summary><Dictado onText={append} visible={visible} onStart={() => guia.current?.detener()} /><Mirada visible={visible} />
        </details>}
        <details className="board-details"><summary>Opciones de voz</summary><form onSubmit={saveVoice} className="voice-form"><label htmlFor="voice-language">Idioma de la voz</label><select id="voice-language" value={selectedLanguage} onChange={event => { const language = event.target.value; setLanguageChoice(language); setVoice(current => ({ ...current, id: language ? voices.find(item => baseLanguage(item.lang) === language)?.voiceURI || '' : '' })); }}>{languages.map(language => <option key={language} value={language}>{languageNames?.of(language) || language}</option>)}</select>{selectedLanguage && !filteredVoices.length && <p role="status">No hay voces disponibles para este idioma en tu dispositivo. Instala una voz compatible o elige otro idioma.</p>}<label htmlFor="voice">Voz</label><select id="voice" value={voice.id} onChange={event => setVoice({ ...voice, id: event.target.value })}><option value="">Voz predeterminada</option>{voice.id && !voices.some(item => item.voiceURI === voice.id) && <option value={voice.id}>Voz guardada no disponible en este dispositivo</option>}{filteredVoices.map(item => <option value={item.voiceURI} key={item.voiceURI}>{item.name} ({item.lang})</option>)}</select><label htmlFor="rate">Velocidad: {voice.rate}</label><input id="rate" type="range" min="0.5" max="2" step="0.1" value={voice.rate} onChange={event => setVoice({ ...voice, rate: Number(event.target.value) })} /><label htmlFor="volume">Volumen: {Math.round(voice.volume * 100)} %</label><input id="volume" type="range" min="0" max="1" step="0.1" value={voice.volume} onChange={event => setVoice({ ...voice, volume: Number(event.target.value) })} /><button className="button secondary" type="button" onClick={() => speak(voiceSamples[selectedLanguage] || voiceSamples.es)}>Reproducir mensaje de prueba</button><button className="button secondary" type="submit" disabled={Boolean(selectedLanguage && !filteredVoices.length)}>Guardar voz</button></form><p className="field-hint">Las voces disponibles dependen de tu navegador y dispositivo. El idioma elegido filtra las voces; no traduce el mensaje. La prueba no cambia el mensaje ni se guarda en el historial. Elige y escucha las voces disponibles en tu navegador y dispositivo; sus nombres no siempre indican si suenan masculinas o femeninas. Si una voz guardada no está disponible, se usará la voz predeterminada.</p></details>
        <Historial cloud={cloud} message={message} onUse={text => { if (message.trim() && !window.confirm('¿Reemplazar el mensaje actual con la frase guardada?')) return; setMessage(text); setStatus('Frase lista para revisar.'); }} />
      </div>
      <div className="board-panel">
        <h2>Elige palabras y frases</h2>
        <p>Elige una categoría y luego selecciona lo que quieres añadir. Usa Tab para recorrer los pictogramas y Escape para volver a la categoría.</p>
        <div className="category-list" role="group" aria-label="Categorías de frases">{availableCategories.map(item => <button type="button" className="category-button" data-guia={`Categoría ${item.replace(/^personal:/, '')}`} data-barrido="true" data-scan-group="categorias" aria-pressed={activeCategory === item} key={item} onClick={event => { const button = event.currentTarget; const teclado = event.detail === 0 && document.activeElement === button; setCategory(item); setStatus(`Categoría ${item.replace(/^personal:/, '')} seleccionada.`); if (teclado) requestAnimationFrame(() => { if (document.activeElement !== button) return; const primero = tablero.current?.querySelector('.phrase-button'); if (primero) { categoriaRecorrido.current = button; primero.focus(); } else { setStatus('Esta categoría no tiene pictogramas.'); if (guiaActiva) guia.current?.leer('Esta categoría no tiene pictogramas.'); } }); }}>{item.startsWith('personal:') ? `${item.slice(9)} (personal)` : item}</button>)}</div>
        {!vista && <details className="board-details"><summary>Mensajes rápidos</summary><p>Al elegir uno se coloca en tu mensaje para que puedas revisarlo y decidir si quieres reproducirlo. No contacta a servicios de emergencia.</p><div className="message-actions">{['Necesito ayuda', 'Siento dolor', 'Sí', 'No', 'Es urgente'].map(text => <button className="button secondary" type="button" key={text} onClick={() => { if (message.trim() && !window.confirm('¿Reemplazar el mensaje actual con esta frase rápida?')) return; setMessage(text); setStatus('Mensaje listo para revisar antes de reproducir.'); }}>{text}</button>)}</div></details>}
        <div ref={tablero} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) categoriaRecorrido.current = null; }} onKeyDown={event => { if (!categoriaRecorrido.current) return; const botones = [...event.currentTarget.querySelectorAll('.phrase-button')]; const destino = destinoRecorrido(event.key, event.shiftKey, botones.indexOf(event.target), botones.length); if (!destino) return; event.preventDefault(); if (destino === 'categoria') categoriaRecorrido.current.focus(); else botones[destino === 'primero' ? 0 : botones.length - 1]?.focus(); }} className={`phrase-grid mode-${communication === 'Texto' ? 'texto' : 'ambos'}`}>{cards.map(({ icon, text, image, personal: personalItem }, index) => <div className="phrase-card" key={`${text}-${index}`}><button type="button" className="phrase-button" data-guia={text} data-barrido="true" onClick={() => { const origen = categoriaRecorrido.current; if (origen) { categoriaRecorrido.current = null; origen.focus(); } append(text); }} aria-label={text}>{communication !== 'Texto' && (image ? <img className="personal-card-image" src={image} alt="" /> : !personal && !personalItem && pictograma(text) ? <span className="pictogram" aria-hidden="true" style={pictograma(text)} /> : <span className="custom-card-symbol" aria-hidden="true">{icon}</span>)}<strong>{text}</strong></button></div>)}</div>
        {personal && personal.items.length === 0 && <p>Esta categoría aún no tiene botones. Puedes añadirlos en «Administrar categorías del tablero».</p>}
        {activeCategory === 'Mis frases' && cards.length === 0 && <p>Aún no tienes frases guardadas. Puedes añadir una abajo.</p>}
        {category === 'Ayuda' && <p className="field-hint">Estas frases no envían avisos ni contactan servicios de emergencia.</p>}
        {!cloud?.guest && <div hidden={Boolean(vista)}><PreferenciasComunicacion cloud={cloud} board={boardState.groups} setCategory={setCategory} setShowSuggestions={setShowSuggestions} setCommunication={setCommunication} /></div>}
        <TableroPersonal cloud={cloud} onBoardChange={onBoardChange} legacyPhrases={custom} />

      </div>
    </div>
  </section>;
}
