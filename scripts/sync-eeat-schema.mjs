import fs from 'fs';
import path from 'path';

// Parse command line args
const args = process.argv.slice(2);
let skipList = [];

for (const arg of args) {
  if (arg.startsWith('--skip=')) {
    skipList = arg.replace('--skip=', '').split(',').map(s => s.trim()).filter(Boolean);
  }
}

const workDir = 'D:\\ClaudeProject\\srumyantsev-site.worktrees\\stage1-p0-2026-12-19';

// Find all index.html files under guides/ or root that contain schema.org/Article
// Let's check how guides are structured or search all index.html files across the repo.
// The prompt says: "обновляет JSON-LD Article в гайдах"
// Let's find all index.html files that have "@type": "Article" (or similar).

function walkDir(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      if (file === 'node_modules' || file === '.git' || file === '_next' || file === 'supabase') continue;
      walkDir(filePath, fileList);
    } else if (file === 'index.html') {
      fileList.push(filePath);
    }
  }
  return fileList;
}

const allIndexes = walkDir(workDir);
let updatedCount = 0;
let skippedCount = 0;

for (const filePath of allIndexes) {
  // Relative path from workDir to check against skip list
  const relPath = path.relative(workDir, filePath).replace(/\\/g, '/');
  
  // Check if this is in skipList
  const shouldSkip = skipList.some(skip => relPath === skip || relPath.startsWith(skip));
  if (shouldSkip) {
    skippedCount++;
    continue;
  }

  let content = fs.readFileSync(filePath, 'utf8');
  if (!content.includes('"@type": "Article"') && !content.includes('"@type":"Article"')) {
    continue;
  }

  // Parse JSON-LD scripts
  const scriptRegex = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let modified = false;
  
  let newContent = content.replace(scriptRegex, (match, jsonText) => {
    try {
      let data = JSON.parse(jsonText);
      // Can be an object or array of objects or @graph
      let isArticleSchema = false;

      function processNode(node) {
        if (!node || typeof node !== 'object') return;
        const type = node['@type'];
        const isArticle = type === 'Article' || (Array.isArray(type) && type.includes('Article'));
        if (isArticle) {
          isArticleSchema = true;
          // 1. Update author
          if (!node.author) {
            node.author = {
              "@type": "Person",
              "@id": "https://srumyantsev.ru/#author",
              "name": "Сергей Румянцев",
              "url": "https://srumyantsev.ru/#author"
            };
            modified = true;
          } else {
            if (typeof node.author === 'object') {
              if (node.author['@id'] !== 'https://srumyantsev.ru/#author') {
                node.author['@id'] = 'https://srumyantsev.ru/#author';
                modified = true;
              }
              if (node.author['url'] !== 'https://srumyantsev.ru/#author' && node.author['url'] !== 'https://srumyantsev.ru/') {
                // Wait, prompt says: author adds "@id": "https://srumyantsev.ru/#author" and "url": "https://srumyantsev.ru/#author"
                node.author['url'] = 'https://srumyantsev.ru/#author';
                modified = true;
              }
            }
          }

          // 2. Update publisher
          if (!node.publisher) {
            node.publisher = {
              "@type": "Person",
              "@id": "https://srumyantsev.ru/#author",
              "name": "Сергей Румянцев",
              "url": "https://srumyantsev.ru/"
            };
            modified = true;
          }
        }

        // Recursively check @graph or other nested objects
        for (const key in node) {
          if (node[key] && typeof node[key] === 'object') {
            processNode(node[key]);
          }
        }
      }

      if (Array.isArray(data)) {
        data.forEach(item => processNode(item));
      } else if (data['@graph'] && Array.isArray(data['@graph'])) {
        data['@graph'].forEach(item => processNode(item));
      } else {
        processNode(data);
      }

      if (isArticleSchema && modified) {
        return `<script type="application/ld+json">\n${JSON.stringify(data, null, 2)}\n</script>`;
      }
    } catch (e) {
      // JSON parse error, ignore
    }
    return match;
  });

  if (modified) {
    fs.writeFileSync(filePath, newContent, 'utf8');
    updatedCount++;
    console.log(`[EEAT Sync] Updated Article schema in: ${relPath}`);
  }
}

console.log(`[EEAT Sync] Done. Updated: ${updatedCount}, Skipped: ${skippedCount}`);
