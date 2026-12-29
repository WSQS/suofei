// 发布检查的离线回归。模拟站点响应和旧 tag，不依赖本地 tag、网络、浏览器或签名。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { checkAppVersion, checkContentRevision, checkPublishedContent } from '../release/check-ready.mjs';
import { checkSameAppWeb, SAME_APP_MODE, stampContentRevision } from '../release/lib/content-refresh.mjs';
import { appVersionIncreased, checkReleaseMode, readPublishedBaseline } from '../release/lib/published-baseline.mjs';
import { REPO_ROOT, sha256 } from '../release/lib/util.mjs';

const old = '2026.10.23.4';
const next = '2026.12.28.2';
const app = '0.1.4';
const tag = `v${app}+content-${old}`;
const config = 'app/config.js';
const content = { contentVersion: old, formatVersion: 3, poems: [{ id: '测试作品', title: '测试' }], dynasties: ['汉'] };

function temporaryDirectory(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'suofei-release-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function fakeSite(t) {
  const outDir = temporaryDirectory(t);
  const snapshot = Buffer.from(JSON.stringify(content));
  const feed = { contentVersion: old, url: `${old}/content.json`, formatVersion: 3,
    sha256: sha256(snapshot), size: snapshot.length, minAppVersionCode: 5 };
  const shell = `const APP_VERSION = '${app}';\nconst CONTENT_REVISION = 'dev';`;
  const files = { 'index.html': '旧版', [config]: shell, 'sw.js': shell, 'app/main.js': 'main()', 'icons/old.png': Buffer.from([255, 0, 128]) };
  const gradle = 'android/app/build.gradle.kts';
  const tree = { [gradle]: `versionName = "${app}"\nversionCode = 5\n` };
  const responses = { 'content.json': snapshot, [`content/${feed.url}`]: snapshot };
  for (const [rel, data] of Object.entries(files)) {
    tree[`web/${rel}`] = Buffer.from(data);
    responses[rel] = data === shell ? shell.replace('dev', old) : data;
  }
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    requests.push(url);
    const rel = new URL(url).pathname.split('/suofei/')[1];
    const body = rel === 'content/latest.json' ? JSON.stringify(feed) : responses[rel];
    return body === undefined ? new Response(null, { status: 404 }) : new Response(body);
  });
  const loadTag = (name) => {
    assert.equal(name, tag, '只能读取与线上两个版本都相同的 tag');
    return { commit: 'test-commit', files: Object.keys(files), read: (key) => Buffer.from(tree[key]) };
  };
  return { outDir, loadTag, feed, responses, requests, tree, gradle };
}

test('自动判断和显式模式只与线上比较，残留的更高 tag 不参与判断', async (t) => {
  fakeSite(t);
  const upgrade = `v0.1.5+content-${next}`;
  const refresh = `v${app}+content-${next}`;
  for (const [candidate, mode] of [[upgrade, 'release'], [refresh, SAME_APP_MODE]]) {
    const expected = { mode, baselineTag: tag };
    assert.deepEqual(await checkReleaseMode(candidate), expected);
    assert.deepEqual(await checkReleaseMode(candidate, 'auto'), expected);
    assert.deepEqual(await checkReleaseMode(candidate, mode), expected);
  }
  await assert.rejects(checkReleaseMode(refresh, 'release'), /指定模式/);
  await assert.rejects(checkReleaseMode(upgrade, SAME_APP_MODE), /指定模式/);
  await assert.rejects(checkReleaseMode(tag, SAME_APP_MODE), /内容版本/);
  await assert.rejects(checkReleaseMode(`v0.1.3+content-${next}`), /升版须高于/);
  await assert.rejects(checkReleaseMode(`v0.1.4.0+content-${next}`), /升版须高于/);
  await assert.rejects(checkReleaseMode('v0.1.5+content-2026.10.22.1'), /内容版本/);
  await assert.rejects(checkReleaseMode('v0.1.5'), /发布 tag 无效/);
  await assert.rejects(checkReleaseMode(upgrade, 'other'), /发布模式无效/);
  assert.equal(appVersionIncreased('0.1.10', '0.1.9'), true);
  for (const value of ['0.1.4.0', '0.1.3', '0.1.x']) assert.equal(appVersionIncreased(value, app), false);
});

test('旧站按精确 tag 还原，保留旧二进制文件，正式检查忽略演练站点', async (t) => {
  const site = fakeSite(t);
  const previous = process.env.SUOFEI_SITE_URL;
  process.env.SUOFEI_SITE_URL = 'https://example.invalid/suofei';
  t.after(() => {
    if (previous === undefined) delete process.env.SUOFEI_SITE_URL;
    else process.env.SUOFEI_SITE_URL = previous;
  });
  const base = await readPublishedBaseline(site);
  assert.equal(base.tag, tag);
  assert.equal(base.versionCode, 5);
  assert.deepEqual(base.content, content);
  assert.deepEqual(fs.readFileSync(path.join(base.webDir, 'icons/old.png')), site.responses['icons/old.png']);
  assert.equal(new Set(site.requests).size, site.requests.length);
  assert.ok(site.requests.every((url) => !url.includes('example.invalid')));
  await readPublishedBaseline({ ...site, rehearsal: true });
  assert.ok(site.requests.at(-1).startsWith('https://example.invalid/'));
});

test('网络读取失败只重试一次，仍失败时报告资源和原因', async (t) => {
  const site = fakeSite(t);
  const fetch = globalThis.fetch;
  let attempts = 0;
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.endsWith('/sw.js')) {
      attempts++;
      throw new TypeError('fetch failed', { cause: { code: 'ECONNRESET' } });
    }
    return fetch(url);
  });
  await assert.rejects(readPublishedBaseline(site), /sw\.js.*ECONNRESET/);
  assert.equal(attempts, 2);
  assert.equal(fs.existsSync(path.join(site.outDir, '.work/baseline-web')), false);
});

test('旧站、快照、tag 缺失或相互冲突时拒绝使用，不写入可供升级测试的旧站', async (t) => {
  for (const [name, change, reason] of [
    ['缺 tag', (s) => { s.loadTag = () => { throw Error('缺 tag'); }; }, /缺 tag/],
    ['旧站缺资源', (s) => { delete s.responses['icons/old.png']; }, /HTTP 404/],
    ['快照地址', (s) => { s.feed.url = '../content.json'; }, /快照地址/],
    ['版本冲突', (s) => { s.responses[config] = s.responses[config].replace(old, next); }, /修订号/],
    ['旧 worker', (s) => { s.responses['sw.js'] = s.responses['sw.js'].replace(old, 'dev'); }, /sw.js/],
    ['旧图标字节', (s) => { s.responses['icons/old.png'] = Buffer.from([254, 0, 128]); }, /old.png/],
    ['内容摘要', (s) => { s.feed.sha256 = '0'.repeat(64); }, /摘要/],
    ['内容长度', (s) => { s.feed.size++; }, /长度/],
    ['Web 与快照', (s) => { s.responses['content.json'] = '{}'; }, /线上 Web 内容/],
    ['格式', (s) => { s.feed.formatVersion++; }, /格式/],
    ['最低应用版本', (s) => { s.feed.minAppVersionCode = 4; }, /minAppVersionCode/],
    ['Android 名称', (s) => { s.tree[s.gradle] = s.tree[s.gradle].replace(app, '0.1.5'); }, /versionName/],
    ['Android 版本码', (s) => { s.tree[s.gradle] = s.tree[s.gradle].replace('= 5', '= 0'); }, /versionCode/],
  ]) {
    await t.test(name, async (subtest) => {
      const site = fakeSite(subtest);
      change(site);
      await assert.rejects(readPublishedBaseline(site), reason);
      assert.equal(fs.existsSync(path.join(site.outDir, '.work/baseline-web')), false);
    });
  }
});

test('同版本仅允许盖章，拒绝在已盖章的文件中改代码、增删资源或改动二进制字节', async (t) => {
  const site = fakeSite(t);
  const base = await readPublishedBaseline(site);
  const dir = path.join(site.outDir, 'web');
  fs.cpSync(base.webDir, dir, { recursive: true });
  for (const name of ['sw.js', config]) fs.writeFileSync(path.join(dir, name), site.responses[name].replace(old, next));
  fs.writeFileSync(path.join(dir, 'content.json'), '新内容');
  assert.deepEqual(checkSameAppWeb(base, dir, next), []);
  for (const name of ['sw.js', config, 'app/main.js', 'icons/old.png']) fs.appendFileSync(path.join(dir, name), 'x');
  fs.unlinkSync(path.join(dir, 'index.html'));
  fs.writeFileSync(path.join(dir, 'app/new.js'), '');
  assert.deepEqual(checkSameAppWeb(base, dir, next).sort(), [...base.files, 'app/new.js'].sort());
});

test('两种模式都保留已发布作品。应用升版允许等量，同版本刷新要求新增', () => {
  const baseline = { tag, content, sha256: '测试' };
  const dist = structuredClone(content);
  const c = { dist, baseline, sameAppRefresh: false };
  assert.match(checkPublishedContent(c), /新增 0 首/);
  c.sameAppRefresh = true;
  assert.throws(() => checkPublishedContent(c), /没有新增作品/);
  dist.poems.push({ id: '新增测试作品', title: '新增' });
  assert.match(checkPublishedContent(c), /新增 1 首/);
  c.sameAppRefresh = false;
  dist.poems[0].title = '改题';
  assert.throws(() => checkPublishedContent(c), /已发布作品/);
  dist.poems.shift();
  assert.throws(() => checkPublishedContent(c), /删掉/);
});

test('应用版本、内容修订各自核对两份部署文件、Android 与构建清单', (t) => {
  const outDir = temporaryDirectory(t);
  const dir = path.join(outDir, 'web');
  fs.mkdirSync(path.join(dir, 'app'), { recursive: true });
  const android = { androidVariant: 'release', versionName: app, webAppVersion: app, webSwAppVersion: app,
    tagAppVersion: app, webContentRevision: next, webSwContentRevision: next };
  const releaseTag = { name: `v${app}+content-${next}`, appVersion: app, isReleaseAnchor: true };
  const c = { outDir, manifest: { app: android, releaseTag, contentVersion: next } };
  const write = (file, version = app, rev = next) => {
    const source = fs.readFileSync(path.join(REPO_ROOT, 'web', file), 'utf8').replace(/APP_VERSION = '[^']*'/, `APP_VERSION = '${version}'`);
    fs.writeFileSync(path.join(dir, file), rev === 'dev' ? source : stampContentRevision(source, rev).text);
  };
  write(config);
  write('sw.js');
  checkAppVersion(c);
  checkContentRevision(c);
  for (const file of ['sw.js', config]) {
    for (const revision of [old, 'dev']) {
      write(file, app, revision);
      checkAppVersion(c);
      assert.throws(() => checkContentRevision(c), /CONTENT_REVISION/);
    }
    write(file, '0.1.5');
    assert.throws(() => checkAppVersion(c), /应用版本/);
    write(file);
  }
  android.webSwContentRevision = old;
  assert.throws(() => checkContentRevision(c), /CONTENT_REVISION/);
  android.versionName = '0.1.5';
  assert.throws(() => checkAppVersion(c), /Android/);
  android.versionName = app;
  releaseTag.name = tag;
  assert.throws(() => checkAppVersion(c), /tag/);
});
