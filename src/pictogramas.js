import palabras from './assets/pictogramas/palabras.png';
import personas from './assets/pictogramas/personas.png';
import emociones from './assets/pictogramas/emociones.png';
import ayuda from './assets/pictogramas/ayuda.png';

// Las láminas contienen ocho dibujos en una cuadrícula de cuatro por dos.
const sheets = { palabras, personas, emociones, ayuda };
const positions = {
  'Yo': ['palabras', 0], 'quiero': ['palabras', 1], 'necesito': ['palabras', 2],
  'me gusta': ['palabras', 3], 'no quiero': ['palabras', 4], 'aquí': ['palabras', 5],
  'ahora': ['palabras', 6], 'por favor': ['palabras', 7],
  'mi familia': ['personas', 0], 'mamá': ['personas', 1], 'papá': ['personas', 2],
  'mi cuidador': ['personas', 3], 'mi profesional de apoyo': ['personas', 4],
  'agua': ['personas', 5], 'comida': ['personas', 6], 'ir al baño': ['personas', 7],
  'descansar': ['emociones', 0], 'medicina': ['emociones', 1], 'cambiar de posición': ['emociones', 2],
  'Me siento bien': ['emociones', 3], 'Me siento preocupado': ['emociones', 4],
  'Estoy triste': ['emociones', 5], 'Siento dolor': ['emociones', 6], 'Sí': ['emociones', 7],
  'No': ['ayuda', 0], 'Para, por favor': ['ayuda', 1], 'Quiero decir algo': ['ayuda', 2],
  'Necesito ayuda': ['ayuda', 3], 'Es urgente': ['ayuda', 4],
  'Llama a alguien de confianza': ['ayuda', 5], 'Necesito cambiar de posición': ['ayuda', 6]
};

export function pictograma(texto) {
  const posicion = positions[texto];
  if (!posicion) return null;
  const [lamina, index] = posicion;
  return {
    backgroundImage: `url("${sheets[lamina]}")`,
    backgroundPosition: `${(index % 4) * 100 / 3}% ${index < 4 ? 0 : 100}%`
  };
}
