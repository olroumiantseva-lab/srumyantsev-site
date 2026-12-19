import fs from 'fs';
import path from 'path';

const workDir = 'D:\\ClaudeProject\\srumyantsev-site.worktrees\\stage1-p0-2026-12-19';

const linksToAdd = [
  {
    page: 'kak-obyasnit-neponyatnoe-pismo-s-pomoshchyu-ii',
    targetUrl: '/kak-podgotovitsya-k-obrashcheniyu-v-bank-ili-vedomstvo-s-pomoshchyu-ii/',
    targetTitle: 'Как подготовиться к обращению в банк или ведомство с помощью ИИ',
    desc: 'Пошаговый разбор ситуации, подготовка вопросов и документов перед визитом или звонком.'
  },
  {
    page: 'ii-kak-domashniy-repetitor-dlya-rebenka',
    targetUrl: '/kak-pomoch-rebenku-podgotovitsya-k-kontrolnoy-s-pomoshchyu-ii/',
    targetTitle: 'Как помочь ребенку подготовиться к контрольной с помощью ИИ',
    desc: 'Разбор трудных тем, создание тренировочных тестов и разбор ошибок без зубрежки.'
  },
  {
    page: 'svoya-biblioteka-promptov',
    targetUrl: '/kak-sobrat-lichnuyu-bazu-znaniy-s-pomoshchyu-neyroseti/',
    targetTitle: 'Как собрать личную базу знаний с помощью нейросети',
    desc: 'Организация заметок, документов и ссылок в единую поисковую систему под рукой.'
  },
  {
    page: '10-zadach-dlya-chatgpt-na-kazhdyy-den',
    targetUrl: '/kak-sostavit-obyavlenie-i-prodat-veshch-s-pomoshchyu-neyroseti/',
    targetTitle: 'Как составить объявление и продать вещь с помощью нейросети',
    desc: 'Описание товара, честные ответы на вопросы покупателей и подготовка текста для досок объявлений.'
  },
  {
    page: 'smeta-na-remont-s-pomoshchyu-ii',
    targetUrl: '/kak-sravnit-predlozheniya-masterov-i-vybrat-podryadchika-s-pomoshchyu-ii/',
    targetTitle: 'Как сравнить предложения мастеров и выбрать подрядчика с помощью ИИ',
    desc: 'Сравнение смет, скрытые расходы и вопросы строителям перед подписанием договора.'
  }
];

for (const item of linksToAdd) {
  const filePath = path.join(workDir, item.page, 'index.html');
  let content = fs.readFileSync(filePath, 'utf8');

  if (content.includes(item.targetUrl)) {
    console.log(`[Task 3] ${item.page}: Link already exists`);
    continue;
  }

  // Find <div class="guide-followup-links">
  const marker = '<div class="guide-followup-links">';
  const idx = content.indexOf(marker);
  if (idx !== -1) {
    const insertPos = idx + marker.length;
    const newCard = `\n      <a href="${item.targetUrl}"><strong>${item.targetTitle}</strong><span>${item.desc}</span></a>`;
    content = content.substring(0, insertPos) + newCard + content.substring(insertPos);
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`[Task 3] ${item.page}: Added contextual link to 'Читайте дальше'`);
  } else {
    console.log(`[Task 3] ${item.page}: Error - .guide-followup-links not found`);
  }
}
