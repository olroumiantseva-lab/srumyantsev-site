import fs from 'fs';
import path from 'path';

const WORKTREE_DIR = 'D:\\ClaudeProject\\srumyantsev-site.worktrees\\stage1-p0-2026-12-19';

// Parse CLI args for --skip
const args = process.argv.slice(2);
let skipFile = null;
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith('--skip=')) {
    skipFile = args[i].replace('--skip=', '');
  } else if (args[i] === '--skip' && args[i + 1]) {
    skipFile = args[i + 1];
    i++;
  }
}

function getHtmlFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      // Exclude specific directories
      const relPath = path.relative(WORKTREE_DIR, filePath).replace(/\\/g, '/');
      if (
        relPath.startsWith('node_modules') ||
        relPath.startsWith('artifacts') ||
        relPath.startsWith('.git') ||
        relPath.startsWith('.github') ||
        relPath === '_not-found' ||
        relPath === 'proverjdo' ||
        relPath === 'demo-autoservice' ||
        relPath === 'hermes-seo' ||
        relPath === 'tools' ||
        relPath === 'cases'
      ) {
        return;
      }
      getHtmlFiles(filePath, fileList);
    } else if (file === 'index.html') {
      const relPath = path.relative(WORKTREE_DIR, filePath).replace(/\\/g, '/');
      // Exclude root index.html and specified skipFile
      if (relPath === 'index.html' || (skipFile && relPath === skipFile)) {
        return;
      }
      fileList.push(filePath);
    }
  });
  return fileList;
}

const footerHtml = `
<footer class="site-shared-footer" aria-label="Подвал сайта">
  <div class="site-shared-footer-inner">
    <div class="site-shared-footer-meta">
      <a class="site-shared-footer-brand" href="/">Дед попался в нейросети</a>
      <p>© 2026 ИП Румянцев Сергей Сергеевич · ИНН 402807838797 · ОГРНИП 325400000062800 · НПД, без НДС</p>
      <p><a href="mailto:svroumiantsev@gmail.com">svroumiantsev@gmail.com</a> · <a href="tel:+79950572545">+7 995 057-25-45</a> · <a href="https://t.me/Svroum">@Svroum</a></p>
    </div>
    <nav class="site-shared-footer-nav" aria-label="Ссылки в подвале">
      <a href="/guides/">Гайды</a>
      <a href="/#services">Сервисы</a>
      <a href="/praktikumy/">Практикумы</a>
      <a href="/cases/">Кейсы</a>
      <a href="/#author">Об авторе</a>
      <a href="/tools/document/privacy/">Политика ПД</a>
      <a href="/tools/document/offer/">Оферта</a>
      <a href="/tools/document/refund/">Возврат</a>
    </nav>
  </div>
</footer>
`.trim();

const stylesheetLink = '<link rel="stylesheet" href="/site-footer.css?v=1">';

const htmlFiles = getHtmlFiles(WORKTREE_DIR);
let updatedCount = 0;

for (const filePath of htmlFiles) {
  let content = fs.readFileSync(filePath, 'utf8');

  // Check for http-equiv="refresh" redirect pages
  if (content.includes('http-equiv="refresh"')) {
    continue;
  }

  // Check if footer already exists
  if (content.includes('site-shared-footer') || content.includes('class="site-shared-footer"')) {
    continue;
  }

  let modified = false;

  // Add stylesheet link before </head> if not present
  if (!content.includes('site-footer.css')) {
    if (content.includes('</head>')) {
      content = content.replace('</head>', `  ${stylesheetLink}\n</head>`);
      modified = true;
    }
  }

  // Add footer before </main> or before </body>
  if (!content.includes('site-shared-footer')) {
    if (content.includes('</main>')) {
      content = content.replace('</main>', `  ${footerHtml}\n</main>`);
      modified = true;
    } else if (content.includes('</body>')) {
      content = content.replace('</body>', `  ${footerHtml}\n</body>`);
      modified = true;
    }
  }

  if (modified) {
    fs.writeFileSync(filePath, content, 'utf8');
    updatedCount++;
    console.log(`Updated: ${path.relative(WORKTREE_DIR, filePath)}`);
  }
}

console.log(`Total pages updated: ${updatedCount}`);
