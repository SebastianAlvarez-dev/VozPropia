import { useState } from 'react';
import { nombreValido, filtrarNombre } from './validacion';

export default function Invitado({ onSave, onCancel }) {
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [opciones, setOpciones] = useState([]);
  const [visual, setVisual] = useState(false);
  const [habla, setHabla] = useState('');
  const [error, setError] = useState('');

  function seleccionar(valor, checked) {
    setOpciones(current => checked ? [...current, valor] : current.filter(item => item !== valor));
  }

  function guardar(event) {
    event.preventDefault();
    if (!nombreValido(nombre) || !nombreValido(apellido)) { setError('Escribe un nombre y apellido válidos.'); return; }
    if (!opciones.length || (visual && !opciones.some(item => ['Baja visión', 'Ceguera'].includes(item)))) { setError('Selecciona al menos una necesidad y completa la opción visual si corresponde.'); return; }
    if (opciones.includes('Del habla') && !habla) { setError('Indica cómo te comunicas verbalmente.'); return; }
    onSave({ nombre: nombre.trim(), apellido: apellido.trim(), opciones, habla });
  }

  return <section className="wrap page-content"><div className="form-card account-card"><h1>Perfil de invitado</h1>
    <p>Usa el comunicador sin correo. Al salir del modo invitado se borrarán este perfil y sus datos. El acceso de apoyo y la sincronización requieren una cuenta.</p>
    <form className="voice-form" onSubmit={guardar}>
      <label htmlFor="invitado-nombre">Nombre *</label><input id="invitado-nombre" required maxLength="80" value={nombre} onChange={e => setNombre(filtrarNombre(e.target.value))} />
      <label htmlFor="invitado-apellido">Apellido *</label><input id="invitado-apellido" required maxLength="80" value={apellido} onChange={e => setApellido(filtrarNombre(e.target.value))} />
      <fieldset><legend>Discapacidad * (puedes elegir varias)</legend>
        {['Del habla', 'Movilidad reducida'].map(item => <label key={item}><input type="checkbox" checked={opciones.includes(item)} onChange={e => seleccionar(item, e.target.checked)} /> {item}<br /></label>)}
        <label><input type="checkbox" checked={visual} onChange={e => { setVisual(e.target.checked); if (!e.target.checked) setOpciones(current => current.filter(item => !['Baja visión', 'Ceguera'].includes(item))); }} /> Visual</label>
      </fieldset>
      {visual && <><label htmlFor="invitado-visual">¿Qué opción describe tu visión? *</label><select id="invitado-visual" required value={opciones.find(item => ['Baja visión', 'Ceguera'].includes(item)) || ''} onChange={e => setOpciones(current => [...current.filter(item => !['Baja visión', 'Ceguera'].includes(item)), ...(e.target.value ? [e.target.value] : [])])}><option value="">Selecciona una opción</option><option>Baja visión</option><option>Ceguera</option></select></>}
      {opciones.includes('Del habla') && <><label htmlFor="invitado-habla">¿Cómo te comunicas verbalmente? *</label><select id="invitado-habla" required value={habla} onChange={e => setHabla(e.target.value)}><option value="">Selecciona una opción</option><option>No hablo</option><option>Hablo con dificultad</option></select></>}
      <p role="alert">{error}</p><div className="message-actions"><button className="button primary" type="submit">Entrar al comunicador</button><button className="button secondary" type="button" onClick={onCancel}>Cancelar</button></div>
    </form></div></section>;
}
