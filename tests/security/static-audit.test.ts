import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|css|html)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

const projectRoot = process.cwd();
const filesToAudit = [
  path.join(projectRoot, 'index.html'),
  ...collectSourceFiles(path.join(projectRoot, 'src')),
];

test('TC-S01: Zero Chinese APIs, SDKs, CDNs, or AI models referenced anywhere in application code', () => {
  const bannedPatterns = [
    /aliyun/i,
    /aliyuncs/i,
    /tencent/i,
    /qcloud/i,
    /baidu/i,
    /bytedance/i,
    /huawei/i,
    /deepseek/i,
    /tongyi/i,
    /dashscope/i,
    /qwen/i,
    /moonshot/i,
    /minimax/i,
    /zhipu/i,
    /ernie/i,
  ];

  for (const file of filesToAudit) {
    const content = fs.readFileSync(file, 'utf-8');
    for (const pattern of bannedPatterns) {
      assert.equal(
        pattern.test(content),
        false,
        `Banned Chinese vendor/model pattern ${pattern} found in ${file}`
      );
    }
  }
});

test('TC-S02: Zero external network calls, zero CDNs, zero telemetry/exfiltration in src/ and index.html', () => {
  const networkPatterns = [
    /\bfetch\s*\(/,
    /\bXMLHttpRequest\b/,
    /\bsendBeacon\b/,
    /\bnew\s+WebSocket\s*\(/,
    /https?:\/\/[a-zA-Z0-9.-]+/,
    /fonts\.googleapis\.com/i,
    /cdn\.jsdelivr\.net/i,
    /unpkg\.com/i,
  ];

  for (const file of filesToAudit) {
    const content = fs.readFileSync(file, 'utf-8');
    // Ignore the regex literal inside localLogger.ts that strips URLs from logs
    const sanitizedContent = file.endsWith('localLogger.ts')
      ? content.replace(/\/https\?:\\\/\\\/\[\^\\s\]\+\/gi/g, '')
      : content;

    for (const pattern of networkPatterns) {
      assert.equal(
        pattern.test(sanitizedContent),
        false,
        `External network/CDN pattern ${pattern} found in ${file}`
      );
    }
  }
});

test('TC-S03: Zero XSS sinks, dynamic eval, or .env secret reads in application code', () => {
  const unsafePatterns = [
    /\beval\s*\(/,
    /\bnew\s+Function\s*\(/,
    /dangerouslySetInnerHTML/,
    /\.innerHTML\s*=/,
    /process\.env\.[A-Z0-9_]+/,
  ];

  for (const file of filesToAudit) {
    const content = fs.readFileSync(file, 'utf-8');
    for (const pattern of unsafePatterns) {
      assert.equal(
        pattern.test(content),
        false,
        `Unsafe security pattern ${pattern} found in ${file}`
      );
    }
  }
});
