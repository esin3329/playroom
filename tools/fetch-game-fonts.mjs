// play/ 게임이 쓰는 글자만 골라 Google Fonts의 OFL 글꼴을 부분 집합으로 내려받는다.
// 화면 문구를 바꾼 뒤 실행한다: node tools/fetch-game-fonts.mjs
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';

const play = new URL('../play/', import.meta.url), out = new URL('shared/fonts/', play);
const FONTS = {
  'East Sea Dokdo': [['hwatu'], '400'], 'Gowun Batang': [['hwatu'], '400;700'], 'Song Myung': [['hwatu'], '400'],
  'Bagel Fat One': [['camo'], '400'], 'IBM Plex Sans KR': [['camo', 'salvage'], '400;600'], 'Do Hyeon': [['salvage'], '400'],
};
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');

async function get(url, kind) {
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(`${r.status} ${url.slice(0, 90)}`);
  return r[kind]();
}
await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
let css = '/* tools/fetch-game-fonts.mjs가 생성한다. 글꼴은 모두 SIL Open Font License 1.1. */\n', n = 0;
for (const [family, [dirs, weights]] of Object.entries(FONTS)) {
  let text = ascii;
  for (const d of dirs) for (const f of await readdir(new URL(d + '/', play)).catch(() => [])) if (/\.(js|html)$/.test(f)) text += await readFile(new URL(`${d}/${f}`, play), 'utf8');
  const chars = [...new Set(text)].filter(c => c > ' ' && c < '\u{ffff}').sort();
  for (let i = 0; i < chars.length; i += 400) {
    const sheet = await get(`https://fonts.googleapis.com/css2?family=${family.replaceAll(' ', '+')}:wght@${weights}&display=swap&text=${encodeURIComponent(chars.slice(i, i + 400).join(''))}`, 'text');
    for (const [block] of sheet.matchAll(/@font-face \{[^}]+\}/g)) {
      const name = `${family.toLowerCase().replaceAll(' ', '-')}-${n++}.woff2`, url = block.match(/url\(([^)]+)\)/)[1];
      await writeFile(new URL(name, out), Buffer.from(await get(url, 'arrayBuffer')));
      css += block.replace(url, `fonts/${name}`) + '\n';
    }
  }
  console.log(family, chars.length);
}
await writeFile(new URL('shared/fonts.css', play), css);
