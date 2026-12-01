#!/usr/bin/env node
/**
 * 《山海鎏金录》一键合规自检与离线 ZIP 打包脚本
 * - 检查 dist/ 下所有 JS 语法（node --check）
 * - 扫描小红书小工具容器禁止的 API、外链、模块语法与常见 ES2018+ 语法
 * - 将 dist/ 内容平铺打包到 shanhai-cards.zip（确保 index.html 位于 zip 根目录）
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const OUT_ZIP = path.join(ROOT, 'shanhai-cards.zip');

function walk(dir, list = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, list);
    else list.push(full);
  }
  return list;
}

const files = walk(DIST);
if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('ERROR: dist/index.html missing!');
  process.exit(1);
}

const BANNED = [
  { name: 'fetch()', re: /\bfetch\s*\(/ },
  { name: 'XMLHttpRequest', re: /\bXMLHttpRequest\b/ },
  { name: 'WebSocket', re: /\bWebSocket\b/ },
  { name: 'navigator.clipboard', re: /navigator\.clipboard/ },
  { name: 'execCommand', re: /execCommand\s*\(/ },
  { name: 'eval()', re: /\beval\s*\(/ },
  { name: 'new Function', re: /new\s+Function\s*\(/ },
  { name: 'window.open', re: /window\.open\s*\(/ },
  { name: 'window.prompt', re: /window\.prompt\s*\(/ },
  { name: 'External http(s) URL', re: /https?:\/\// },
  { name: 'ES module script', re: /type=["']module["']/ },
  { name: 'Inline onclick', re: /\sonclick=/i },
  { name: 'String.replaceAll (post-Chrome 61)', re: /\.replaceAll\s*\(/ }
];

let errors = 0;
let totalBytes = 0;

for (const f of files) {
  const rel = path.relative(DIST, f).replace(/\\/g, '/');
  const st = fs.statSync(f);
  totalBytes += st.size;
  const ext = path.extname(f).toLowerCase();

  if (ext === '.js') {
    try {
      execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
    } catch (e) {
      console.error('SYNTAX ERROR:', rel, e.stderr ? e.stderr.toString() : e.message);
      errors++;
    }
  }

  if (ext === '.html' || ext === '.css' || ext === '.js') {
    const txt = fs.readFileSync(f, 'utf8');
    for (const rule of BANNED) {
      if (rule.re.test(txt)) {
        console.error(`BANNED [${rule.name}] in ${rel}`);
        errors++;
      }
    }
  }
}

if (errors > 0) {
  console.error(`\nFAILED: ${errors} compliance error(s) found.`);
  process.exit(1);
}

console.log(`AUDIT PASS: ${files.length} files (${(totalBytes / 1024 / 1024).toFixed(2)} MiB uncompressed)`);

if (fs.existsSync(OUT_ZIP)) fs.unlinkSync(OUT_ZIP);

/* 使用系统 python3 / python 或 PowerShell Compress-Archive 压缩 dist 内容（index.html 在根） */
const pyCmd = `
import os, zipfile
dist = r'''${DIST}'''
zp = r'''${OUT_ZIP}'''
with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    for r, _, fs_list in os.walk(dist):
        for fn in sorted(fs_list):
            fp = os.path.join(r, fn)
            zf.write(fp, os.path.relpath(fp, dist).replace('\\\\', '/'))
with zipfile.ZipFile(zp) as zc:
    names = zc.namelist()
    assert 'index.html' in names, 'index.html not at zip root!'
    print('ZIP_OK:', len(names), 'entries,', os.path.getsize(zp), 'bytes')
`;

try {
  const pyExe = process.platform === 'win32' ? 'python' : 'python3';
  const out = execFileSync(pyExe, ['-c', pyCmd], { encoding: 'utf8' });
  console.log(out.trim());
} catch (e) {
  if (process.platform === 'win32') {
    execFileSync('powershell', [
      '-NoProfile', '-Command',
      `Set-Location '${DIST}'; Compress-Archive -Path * -DestinationPath '${OUT_ZIP}' -Force`
    ], { stdio: 'inherit' });
    console.log('ZIP_OK (PowerShell):', fs.statSync(OUT_ZIP).size, 'bytes');
  } else {
    execFileSync('zip', ['-r', OUT_ZIP, '.', '-x', '*.DS_Store'], { cwd: DIST, stdio: 'inherit' });
  }
}

const zipSize = fs.statSync(OUT_ZIP).size;
if (zipSize > 10 * 1024 * 1024) {
  console.error('ERROR: ZIP exceeds 10 MiB Xiaohongshu hard limit!');
  process.exit(1);
}
console.log(`DONE: ${OUT_ZIP} (${(zipSize / 1024 / 1024).toFixed(2)} MiB)`);
