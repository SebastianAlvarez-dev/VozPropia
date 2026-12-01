import { nombreCompleto } from './perfiles.js';

export default function Usuarios({ users, onEdit, onRemove }) {
  return <aside className="sidebar" id="usuarios" aria-labelledby="usuarios-titulo">
    <div className="sidebar-head"><div><p className="section-kicker">Tus perfiles</p><h2 id="usuarios-titulo" tabIndex="-1">Usuarios registrados</h2><p>Personas agregadas en este navegador.</p></div><span className="count" aria-label={`${users.length} ${users.length === 1 ? 'usuario' : 'usuarios'}`}>{users.length}</span></div>
    {users.length > 0 ? <ul className="user-list" aria-label="Lista de usuarios registrados">
      {users.map((user, index) => <li key={index}>
        <h3>{nombreCompleto(user)}</h3><p>{user.rol}</p><p>Discapacidad: {user.discapacidad}</p><p>Acceso: {user.acceso}</p>{user.apoyo ? <p>Apoyo: {user.apoyo}</p> : null}
        <button type="button" aria-label={`Editar perfil de ${nombreCompleto(user)}`} onClick={() => onEdit(index)}>Editar perfil</button>{' '}
        <button type="button" aria-label={`Eliminar perfil de ${nombreCompleto(user)}`} onClick={() => onRemove(index)}>Eliminar perfil</button>
      </li>)}
    </ul> : <div className="empty-state"><div className="empty-icon" aria-hidden="true">◎</div><h3>Aún no hay usuarios</h3><p>Cuando registres a una persona, su perfil aparecerá aquí.</p></div>}
    <div className="sidebar-note"><strong>Tu comunicación, tus decisiones.</strong><p>El apoyo de familiares y profesionales debe respetar las preferencias de la persona usuaria.</p></div>
  </aside>;
}
