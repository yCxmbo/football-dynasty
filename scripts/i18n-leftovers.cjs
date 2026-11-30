// Lists interface text in screens that isn't wrapped in tr(): JSX text with two or more words.
// Run: node scripts/i18n-leftovers.cjs   (exit code 1 if anything is found)
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'screens');
const files = [...fs.readdirSync(dir).filter((f) => f.endsWith('.tsx')).map((f) => path.join(dir, f)), path.join(__dirname, '..', 'src', 'App.tsx')];
const IGNORE = /^(GK|CB|LB|RB|DM|CM|AM|LW|RW|ST|U21|U18|xG|vs?|FD|W|D|L|P|GF|GA|GD|Pts|#|%|—|·|→|←|\d+)$/;
let n = 0;
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8').split('\n');
  let textLine = false; // the line before was JSX text, so this one may continue it
  src.forEach((line, i) => {
    for (const m of line.matchAll(/>([^<>{}]*[A-Za-z]{2}[^<>{}]*)</g)) {
      const prev = line[m.index - 1];
      const t = m[1].trim();
      if (prev === '=' || prev === '-' || !t || IGNORE.test(t)) continue;
      if (/=>|&&|\|\||==|\b[a-z_]\w*\.[a-z]\w*|[A-Za-z_]\(|\?\s*'|'\s*:|\(\w+:|^;|\?$/.test(t)) continue; // code, not text
      if (t.split(/\s+/).length < 2 && !/^[A-Z][a-z]+$/.test(t)) continue;
      console.log(`${path.relative(process.cwd(), f)}:${i + 1}: ${t}`); n++;
    }
    // text that starts a line inside JSX ("Suggested formation: <strong>…"), right after an element's opening tag
    const prev = (src[i - 1] ?? '').trim();
    const lead = /^\s+([A-Z][a-z]+(?:[ ,]+[\w'’.:-]+)+)\s*(?:[<{]|$)/.exec(line);
    textLine = !!lead && (textLine || /(^<[a-z][^>]*>|^<[a-z][^>]*[^/]>\s*$|>$)/.test(prev)) && !/[=;]|\b(const|let|return|if|else|import)\b/.test(lead[1]);
    if (textLine) { console.log(`${path.relative(process.cwd(), f)}:${i + 1}: ${lead[1]}`); n++; }
  });
}
console.log(`${n} unwrapped`);
process.exit(n ? 1 : 0);
