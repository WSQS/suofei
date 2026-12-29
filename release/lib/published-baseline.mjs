// 两种发布共用一份旧站。先用线上两条更新通道确定版本，再读精确的 tag。
// 构建时用于防回退的历史最大内容号，不能说明那次部署成功了。
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import * as A from './artifacts.mjs';
import { readAppVersionConstant, readContentRevision, SAME_APP_MODE, SHELL_STAMP_FILES, stampContentRevision } from './content-refresh.mjs';
import { readAppSiteUrl } from './live-version.mjs';
import { parseReleaseTag, RELEASE_VERSION_RE } from './version-source.mjs';
import { compareContentVersion } from '../../tools/lib/version.mjs';
import { REPO_ROOT, git, sha256 } from './util.mjs';

async function download(url) {
  for (let attempt = 1; ; attempt++) {
    let response;
    try {
      response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(12000) });
      if (response.status === 200) return Buffer.from(await response.arrayBuffer());
    } catch (e) {
      // 只重试一次网络错误。版本冲突和字节差异必须立即报告。
      if (attempt === 1) continue;
      const reason = e.cause?.code ?? e.message;
      throw new Error(`读取 ${url} 失败，重试后仍无法获取，${reason}`, { cause: e });
    }
    throw new Error(`读取 ${url} 失败，HTTP ${response.status}`);
  }
}

// 固定提交，避免多次比较期间同名引用发生变化。图标等资源必须保留原始字节。
function openTag(tag) {
  const commit = git(['rev-parse', '--verify', `refs/tags/${tag}^{commit}`]);
  if (!commit) throw new Error(`找不到线上版本对应的 tag ${tag}，请检查是否取齐发布 tag`);
  const read = (name) => execFileSync('git', ['show', `${commit}:${name}`], { cwd: REPO_ROOT, maxBuffer: 16 << 20 });
  // 只读旧构建声明的部署范围，不执行旧提交的代码，也不用本次的文件集猜旧版本。
  const source = read('release/lib/artifacts.mjs').toString('utf8');
  const list = /^export const DEPLOY_ALLOWLIST = \[([^\]]+)\];/m.exec(source)?.[1];
  const roots = list?.split(',').map((s) => /^'([\w.-]+)'$/.exec(s.trim())?.[1]);
  if (!roots?.length || roots.some((name) => !name || name === '.' || name === '..')) {
    throw new Error(`无法解析 ${tag} 的 Web 部署范围`);
  }
  const tree = git(['ls-tree', '-r', '-z', '--name-only', commit, '--', ...roots.map((p) => `web/${p}`)]);
  const files = tree?.split('\0').filter(Boolean).map((name) => name.slice('web/'.length));
  if (!files || roots.some((root) => !files.some((file) => file === root || file.startsWith(`${root}/`)))) {
    throw new Error(`${tag} 的 Web 文件清单不完整`);
  }
  return { commit, files, read };
}

async function readPublishedVersions(rehearsal) {
  const site = readAppSiteUrl({ allowOverride: rehearsal });
  if (!site.url) throw new Error(site.error);
  const get = (rel) => download(`${site.url}/${rel}`);
  const [latest, config] = await Promise.all([get(A.ANDROID_MANIFEST_REL_IN_WEB), get('app/config.js')]);
  const feed = JSON.parse(latest);
  const { contentVersion } = feed;
  const appVersion = readAppVersionConstant(config);
  if (!appVersion || !/^\d+(?:\.\d+)*$/.test(appVersion)) throw new Error('线上 app/config.js 的 APP_VERSION 无效');
  if (typeof contentVersion !== 'string' || !RELEASE_VERSION_RE.test(contentVersion)
      || feed.url !== A.androidSnapshotUrl(contentVersion) || readContentRevision(config) !== contentVersion) {
    throw new Error('线上 content/latest.json 的内容版本、快照地址或 app/config.js 修订号不一致');
  }
  return { site, get, config, feed, appVersion, contentVersion, tag: `v${appVersion}+content-${contentVersion}` };
}

export function appVersionIncreased(current, previous) {
  const parts = (v) => String(v).split('.').map((n) => /^\d+$/.test(n) ? Number(n) : NaN);
  const a = parts(current);
  const b = parts(previous);
  if (![...a, ...b].every(Number.isSafeInteger)) return false;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const delta = (a[i] ?? 0) - (b[i] ?? 0);
    if (delta !== 0) return delta > 0;
  }
  return false;
}

/** 推送与手动触发共用同一判断。构建后仍须重新核对完整的线上基线。 */
export async function checkReleaseMode(tag, requested = 'auto') {
  const next = parseReleaseTag(tag);
  if (!next || tag !== `v${next.appVersion}+content-${next.contentVersion}`) throw new Error(`发布 tag 无效，${tag}`);
  if (!['auto', 'release', SAME_APP_MODE].includes(requested)) throw new Error(`发布模式无效，${requested}`);
  const base = await readPublishedVersions(false);
  if (compareContentVersion(next.contentVersion, base.contentVersion) <= 0) throw new Error(`内容版本须高于线上 ${base.contentVersion}`);
  const mode = next.appVersion === base.appVersion ? SAME_APP_MODE : 'release';
  if (mode === 'release' && !appVersionIncreased(next.appVersion, base.appVersion)) {
    throw new Error(`升版须高于线上应用版本 ${base.appVersion}`);
  }
  if (requested !== 'auto' && mode !== requested) {
    throw new Error(`指定模式 ${requested} 与线上 ${base.tag} → ${tag} 的判断 ${mode} 不符`);
  }
  return { mode, baselineTag: base.tag };
}

/** 每次检查只取一份快照。全部核对通过后才交给作品比较和浏览器。 */
export async function readPublishedBaseline({ outDir, rehearsal = false, loadTag = openTag }) {
  const { site, get, config, feed, appVersion, contentVersion, tag } = await readPublishedVersions(rehearsal);
  const { commit, files, read } = loadTag(tag);
  const gradle = read('android/app/build.gradle.kts').toString('utf8');
  const versionName = /^\s*versionName\s*=\s*"([^"]+)"/m.exec(gradle)?.[1];
  const versionCode = Number(/^\s*versionCode\s*=\s*(\d+)\s*$/m.exec(gradle)?.[1]);
  if (versionName !== appVersion || !Number.isSafeInteger(versionCode) || versionCode < 1) {
    throw new Error(`${tag} 的 Android versionName 或 versionCode 无效，与线上应用版本不符`);
  }
  if (feed.minAppVersionCode !== A.MIN_APP_VERSION_CODE || feed.minAppVersionCode > versionCode) {
    throw new Error(`${tag} 的 versionCode=${versionCode} 与线上 minAppVersionCode=${feed.minAppVersionCode} 不兼容`);
  }
  const [snapshot, webContent] = await Promise.all([get(`content/${feed.url}`), get(A.WEB_CONTENT_NAME)]);
  if (sha256(snapshot) !== feed.sha256 || (feed.size !== undefined && feed.size !== snapshot.length)
      || !webContent.equals(snapshot)) throw new Error('线上 Web 内容、Android 快照、清单摘要或长度不一致');
  const content = JSON.parse(snapshot);
  if (content.contentVersion !== contentVersion || content.formatVersion !== feed.formatVersion
      || feed.formatVersion !== A.SUPPORTED_FORMAT_VERSION || !Array.isArray(content.poems) || !content.poems.length) {
    throw new Error('线上快照与更新清单的版本、支持格式或作品数量不符');
  }

  // 基线使用旧 tag 的部署文件集合。应用升版后，新站可能增加或移除资源。
  for (const rel of ['index.html', 'app/main.js', ...SHELL_STAMP_FILES]) {
    if (!files.includes(rel)) throw new Error(`${tag} 缺 web/${rel}`);
  }
  async function verifyAsset(rel) {
    let expected = read(`web/${rel}`);
    if (SHELL_STAMP_FILES.includes(rel)) {
      if (readAppVersionConstant(expected) !== appVersion) throw new Error(`${tag} 的 ${rel} 应用版本不符`);
      expected = Buffer.from(stampContentRevision(expected, contentVersion, rel).text);
    }
    const actual = rel === 'app/config.js' ? config : await get(rel);
    if (!actual.equals(expected)) throw new Error(`线上 ${rel} 与 ${tag} 的发布字节不一致`);
    return [rel, actual];
  }
  // 复用连接，每批最多同时取两个文件。慢连接超时或内容不符时不再发出下一批请求。
  const assets = [];
  const batchSize = 2;
  for (let i = 0; i < files.length; i += batchSize) {
    assets.push(...await Promise.all(files.slice(i, i + batchSize).map(verifyAsset)));
  }
  const webDir = path.join(outDir, '.work', 'baseline-web');
  for (const [rel, bytes] of [...assets, [A.WEB_CONTENT_NAME, snapshot]]) {
    const dest = path.join(webDir, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, bytes);
  }
  return { tag, commit, appVersion, versionName, versionCode, contentVersion, content, webDir, files,
    sha256: feed.sha256, detail: `${site.url} → ${tag}，versionCode=${versionCode}，${files.length} 个 Web 文件，快照 sha256=${feed.sha256}` };
}
