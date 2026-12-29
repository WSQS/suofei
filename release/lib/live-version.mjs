// 构建时只读取线上内容号，供历史版本防回退检查使用。
// 发布检查对整份旧站的核验见 published-baseline.mjs。
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { REPO_ROOT, display, exists } from './util.mjs';

const ENDPOINT_KT_REL = 'android/app/src/main/java/dev/sopho/suofei/update/UpdateProtocol.kt';

/** 正式检查固定使用 Android 客户端的更新站点。本地演练可以指定测试站点。 */
export function readAppSiteUrl({ allowOverride = true } = {}) {
  const fromEnv = (process.env.SUOFEI_SITE_URL || '').trim();
  if (allowOverride && fromEnv) return { url: fromEnv.replace(/\/+$/, ''), source: '环境变量 SUOFEI_SITE_URL' };

  const p = path.join(REPO_ROOT, ENDPOINT_KT_REL);
  if (!exists(p)) return { url: null, source: null, error: `读不到 ${display(p)}` };
  const m = /const val BASE_URL: String = "([^"]+)"/.exec(fs.readFileSync(p, 'utf8'));
  if (!m) return { url: null, source: null, error: `在 ${ENDPOINT_KT_REL} 里找不到 BASE_URL 常量` };
  return { url: m[1].trim().replace(/\/+$/, ''), source: `${ENDPOINT_KT_REL} 的 BASE_URL（单一来源）` };
}

/** 构建入口同步执行，取不到时返回原因，不能把空值算作已检查。 */
export function readLiveContentVersion({ timeoutMs = 6000 } = {}) {
  const site = readAppSiteUrl();
  if (!site.url) return { contentVersion: null, doc: null, siteUrl: null, source: null, error: site.error };

  const script = `
    const url = process.argv[1];
    const fail = (why) => process.stdout.write(JSON.stringify({ error: why }));
    const mod = url.startsWith('https:') ? require('https') : require('http');
    const req = mod.get(url, { headers: { 'user-agent': 'suofei-check-ready' }, timeout: ${timeoutMs} }, (r) => {
      let d = '';
      r.on('data', (c) => (d += c));
      r.on('end', () => {
        if (r.statusCode !== 200) return fail('HTTP ' + r.statusCode);
        let doc;
        try { doc = JSON.parse(d); } catch (e) { return fail('不是合法 JSON：' + e.message); }
        if (typeof doc.contentVersion !== 'string' || doc.contentVersion === '') return fail('清单里没有 contentVersion');
        process.stdout.write(JSON.stringify({ contentVersion: doc.contentVersion, formatVersion: doc.formatVersion, sha256: doc.sha256, minAppVersionCode: doc.minAppVersionCode }));
      });
    });
    req.on('timeout', () => { req.destroy(); fail('请求超时（' + ${timeoutMs} + 'ms）'); });
    req.on('error', (e) => fail(String((e && e.message) || e)));
  `;

  const r = spawnSync(process.execPath, ['-e', script, `${site.url}/content/latest.json`], {
    encoding: 'utf8',
    timeout: timeoutMs + 3000,
  });
  let parsed = null;
  try {
    parsed = JSON.parse((r.stdout || '').trim() || '{}');
  } catch {
    /* 落到下面统一当失败 */
  }
  if (!parsed || !parsed.contentVersion) {
    const errTail = (r.stderr || '').trim().split('\n').filter(Boolean).slice(-2).join(' / ');
    return {
      contentVersion: null,
      doc: null,
      siteUrl: site.url,
      source: site.source,
      error:
        parsed?.error ||
        (r.error ? String(r.error.message) : '子进程没有返回可解析的结果') + (errTail ? `（子进程 stderr：${errTail}）` : ''),
    };
  }
  return {
    contentVersion: parsed.contentVersion,
    doc: parsed,
    siteUrl: site.url,
    source: site.source,
    error: null,
  };
}
