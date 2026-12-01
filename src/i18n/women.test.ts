import { expect, it } from 'vitest';
import { loadLang, setLang, setWomen, gendered } from '.';
it('the women\'s game in Spanish and German', async () => {
  await loadLang('es'); setLang('es'); setWomen(true);
  expect(gendered('Dice que él no renovará. Él es el capitán.')).toBe('Dice que ella no renovará. Ella es la capitana.');
  await loadLang('de'); setLang('de');
  expect(gendered('Jüngerer Bruder von X. Er ist der Kapitän.')).toBe('Jüngere Schwester von X. Sie ist die Kapitänin.');
  setWomen(false); setLang('en');
});
