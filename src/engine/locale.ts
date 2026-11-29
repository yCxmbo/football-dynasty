/* The interface's locale for dates (set by the language setting; the engine's own messages stay in English). */
let locale = 'en-GB';
export const getLocale = () => locale;
export function setLocale(l: string) { locale = l; }
