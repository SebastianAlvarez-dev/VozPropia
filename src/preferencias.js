import { esMisFrases } from './tablero.js';
export const categoriasBase = ['Palabras', 'Personas', 'Necesidades', 'Sentimientos', 'Decisiones', 'Ayuda', 'Mis frases'];
const defaults = { category: 'Palabras', suggestions: true, communication: 'Pictogramas y texto', notes: '' };
export function normalizarPreferencias(value) {
  return { category: typeof value?.category === 'string' && value.category.startsWith('personal:') && esMisFrases(value.category.slice(9)) ? 'Mis frases' : typeof value?.category === 'string' && (categoriasBase.includes(value.category) || value.category.startsWith('personal:')) ? value.category : defaults.category, suggestions: typeof value?.suggestions === 'boolean' ? value.suggestions : true, communication: ['Pictogramas y texto', 'Texto'].includes(value?.communication) ? value.communication : defaults.communication, notes: typeof value?.notes === 'string' ? value.notes.slice(0, 300) : '' };
}
