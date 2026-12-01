export function nombreValido(nombre) {
  return /^\p{L}[\p{L}\p{M}]*(?:[ '\u2019]+\p{L}[\p{L}\p{M}]*)*$/u.test(nombre.trim());
}

export function filtrarNombre(nombre) {
  return nombre.replace(/[^\p{L}\p{M} '\u2019]/gu, '');
}
