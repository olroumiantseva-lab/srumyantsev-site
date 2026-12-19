import fs from 'fs';
import path from 'path';

const workDir = 'D:\\ClaudeProject\\srumyantsev-site.worktrees\\stage1-p0-2026-12-19';

const pages = [
  'kak-razgovarivat-s-ii-chtoby-poluchat-luchshie-otvety',
  'kak-razobratsya-v-instruktsii-k-tehnike-s-pomoshchyu-ii',
  'kak-sdelat-neyroset-lichnym-pomoshchnikom',
  'kak-uchit-inostrannyy-yazyk-s-pomoshchyu-neyroseti',
  'kak-vesti-bolshoy-proekt-s-pomoshchyu-neyroseti'
];

for (const p of pages) {
  const filePath = path.join(workDir, p, 'index.html');
  const webpPath = path.join(workDir, p, 'cover.webp');
  const img = fs.existsSync(webpPath) ? `https://srumyantsev.ru/${p}/cover.webp` : 'https://srumyantsev.ru/logo.png';
  
  let content = fs.readFileSync(filePath, 'utf8');
  if (content.includes('property="og:image"')) {
    console.log(`[Task 1] ${p}: og:image already exists`);
  } else {
    const tag = `    <meta property="og:image" content="${img}">`;
    content = content.replace('</head>', `${tag}\n</head>`);
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`[Task 1] ${p}: added og:image -> ${img}`);
  }
}
