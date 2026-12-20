// Lieux peints des origines (scripts/origines.py, prompts T) : un tableau par origine, montré en grand au choix de l'origine.
const art = import.meta.glob<string>('../assets/origines/*.webp', { eager: true, query: '?url', import: 'default' });
/** Lieu peint d'une origine, ou undefined tant qu'il n'est pas peint. */
export const originPlace = (id: string): string | undefined => art[`../assets/origines/${id}.webp`];
