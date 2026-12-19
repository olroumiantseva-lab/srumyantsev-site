import fs from 'fs';
import path from 'path';

const workDir = 'D:\\ClaudeProject\\srumyantsev-site.worktrees\\stage1-p0-2026-12-19';

const faqPages = [
  'ii-v-poezdke-perevod-menyu-marshrut',
  'kak-nauchit-blizkogo-polzovatsya-neyrosetyu',
  'pochemu-neyroset-otkazyvaetsya-otvechat'
];

for (const p of faqPages) {
  const filePath = path.join(workDir, p, 'index.html');
  const content = fs.readFileSync(filePath, 'utf8');
  console.log(`=== ${p} ===`);
  // Let's inspect where FAQ is in the HTML
  const faqIdx = content.indexOf('faq');
  if (faqIdx !== -1) {
    console.log(content.substring(faqIdx - 100, faqIdx + 1000));
  } else {
    console.log('No faq found');
  }
}
