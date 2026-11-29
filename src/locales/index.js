import de from './de.json';
import fr from './fr.json';
import it from './it.json';
import en from './en.json';

export const texts = { de, fr, it, en };
export const langs = Object.keys(texts);
// German lives at /, the others at /fr/, /it/, /en/.
export const langPath = lang => (lang === 'de' ? '' : `${lang}/`);
