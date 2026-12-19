import fs from 'fs';
import path from 'path';

const workDir = 'D:\\ClaudeProject\\srumyantsev-site.worktrees\\stage1-p0-2026-12-19';

const linksToAdd = [
  {
    page: 'kak-obyasnit-neponyatnoe-pismo-s-pomoshchyu-ii',
    targetUrl: '/kak-podgotovitsya-k-obrashcheniyu-v-bank-ili-vedomstvo-s-pomoshchyu-ii/',
    targetTitle: 'Как подготовиться к обращению в банк или ведомство с помощью ИИ'
  },
  {
    page: 'ii-kak-domashniy-repetitor-dlya-rebenka',
    targetUrl: '/kak-pomoch-rebenku-podgotovitsya-k-kontrolnoy-s-pomoshchyu-ii/',
    targetTitle: 'Как помочь ребенку подготовиться к контрольной с помощью ИИ'
  },
  {
    page: 'svoya-biblioteka-promptov',
    targetUrl: '/kak-sobrat-lichnuyu-bazu-znaniy-s-pomoshchyu-neyroseti/',
    targetTitle: 'Как собрать личную базу знаний с помощью нейросети'
  },
  {
    page: '10-zadach-dlya-chatgpt-na-kazhdyy-den',
    targetUrl: '/kak-sostavit-obyavlenie-i-prodat-veshch-s-pomoshchyu-neyroseti/',
    targetTitle: 'Как составить объявление и продать вещь с помощью нейросети'
  },
  {
    page: 'smeta-na-remont-s-pomoshchyu-ii',
    targetUrl: '/kak-sravnit-predlozheniya-masterov-i-vybrat-podryadchika-s-pomoshchyu-ii/',
    targetTitle: 'Как сравнить предложения мастеров и выбрать подрядчика с помощью ИИ'
  }
];

for (const item of linksToAdd) {
  const filePath = path.join(workDir, item.page, 'index.html');
  let content = fs.readFileSync(filePath, 'utf8');

  if (content.includes(item.targetUrl)) {
    console.log(`[Task 3] ${item.page}: Link already exists`);
    continue;
  }

  // Look for .guide-followup or similar block
  const followupIndex = content.indexOf('class="guide-followup"');
  if (followupIndex !== -1) {
    // Let's find where list items or paragraphs inside followup are, or insert inside <ul> or at the end of section
    // Let's check what's around guide-followup
    const snippet = content.substring(followupIndex, followupIndex + 500);
    console.log(`[Task 3] ${item.page} followup snippet:\n${snippet}\n---`);
  } else {
    console.log(`[Task 3] ${item.page}: no .guide-followup found`);
  }
}
