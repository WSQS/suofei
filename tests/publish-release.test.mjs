// 本地模拟 GitHub 的版本、草稿和附件状态，不使用令牌，也不创建真实 tag 或 Release。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { publishRelease, readCandidate } from '../release/publish-release.mjs';
import { sha256 } from '../release/lib/util.mjs';

const version = '2026.12.29.2';
const tag = `v0.1.5+content-${version}`;
const commit = 'candidate';
const body = '第一行\n第二行';
const files = [`suofei-${version}.apk`, `suofei-${version}.json`];

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'suofei-release-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const apk = Buffer.from([0, 1, 255, 2]);
  const json = Buffer.from(JSON.stringify({ contentVersion: version }));
  const manifest = { releaseTag: { name: tag }, contentVersion: version, sourceCommit: commit, sha256: sha256(json),
    app: { androidVariant: 'release', versionName: '0.1.5' },
    apk: { buildType: 'release', sha256: sha256(apk), builtInContentSha256: sha256(json) } };
  fs.mkdirSync(path.join(dir, 'apk'));
  fs.mkdirSync(path.join(dir, 'dist'));
  const write = (rel, bytes) => fs.writeFileSync(path.join(dir, rel), bytes);
  write(`apk/${files[0]}`, apk);
  write('dist/content.json', json);
  write('release-notes.md', body + '\n');
  write('release-manifest.json', JSON.stringify(manifest));
  return { dir, manifest, write, candidate: readCandidate(dir, tag, commit), apk, json };
}

function remote(asset) {
  return { name: asset.name, size: asset.bytes.length, state: 'uploaded', digest: `sha256:${sha256(asset.bytes)}` };
}

function server(existing) {
  const writes = [];
  let release = existing;
  async function request(endpoint, { method = 'GET', json, asset } = {}) {
    if (method === 'GET') {
      if (endpoint === `commits/${encodeURIComponent(`refs/tags/${tag}`)}` || endpoint === 'commits/refs%2Fheads%2Fmaster') return { sha: commit };
      if (endpoint === 'releases?per_page=100&page=1') return Array(100).fill({ tag_name: 'another' });
      if (endpoint === 'releases?per_page=100&page=2') return release ? [release] : [];
      assert.equal(endpoint, 'releases/7');
      return release;
    }
    writes.push(asset?.name ?? method);
    if (method === 'POST' && endpoint === 'releases') {
      assert.equal(release, undefined);
      assert.deepEqual(json, { name: tag, tag_name: tag, body, draft: true, target_commitish: commit });
      release = { ...json, id: 7, assets: [] };
    } else if (method === 'POST') {
      assert.equal(endpoint, `releases/7/assets?name=${asset.name}`);
      assert.ok(!release.assets.some((a) => a.name === asset.name));
      release.assets.push(remote(asset));
    } else {
      assert.equal(method, 'PATCH');
      assert.equal(endpoint, 'releases/7');
      assert.deepEqual(json, { draft: false });
      assert.equal(release.assets.length, 2);
      release.draft = false;
    }
    return release;
  }
  return { writes, request };
}

const existing = (assets) => ({ id: 7, tag_name: tag, name: tag, body: body.replace('\n', '\r\n'), draft: false, assets });

test('附件上传使用清单的确切 APK 与原始 JSON 字节，拒绝混批、缺说明、debug 或改动', (t) => {
  const { dir, candidate, manifest, write, apk, json } = fixture(t);
  assert.deepEqual(candidate.assets.map((a) => a.name), files);
  assert.deepEqual(candidate.assets.map((a) => a.bytes), [apk, json]);
  assert.throws(() => readCandidate(dir, tag, 'other'), /不符/);
  assert.throws(() => readCandidate(dir, tag + '2', commit), /不符/);
  const read = () => readCandidate(dir, tag, commit);
  write('release-manifest.json', JSON.stringify({ ...manifest, apk: { ...manifest.apk, builtInContentSha256: 'wrong' } }));
  assert.throws(read, /不符/);
  write('release-manifest.json', JSON.stringify(manifest));
  write('dist/content.json', Buffer.concat([json, Buffer.from('\n')]));
  assert.throws(read, /摘要/);
  write('dist/content.json', json);
  write(`apk/${files[0]}`, 'other');
  assert.throws(read, /摘要/);
  write('release-notes.md', '  ');
  assert.throws(read, /说明为空/);
  manifest.app.androidVariant = 'debug';
  write('release-manifest.json', JSON.stringify(manifest));
  assert.throws(read, /正式 APK/);
});

test('新建草稿、核对双附件再公开，重复执行没有写请求', async (t) => {
  const { candidate } = fixture(t);
  const api = server();
  assert.deepEqual(await publishRelease(candidate, api.request), { tag, uploaded: files, verified: files });
  assert.deepEqual(api.writes, ['POST', ...files, 'PATCH']);
  api.writes.length = 0;
  assert.deepEqual((await publishRelease(candidate, api.request)).uploaded, []);
  assert.deepEqual(api.writes, []);
});

test('上传中断后复用已有草稿和 APK，已公开版本同样只补缺失附件', async (t) => {
  const { candidate } = fixture(t);
  const api = server();
  await assert.rejects(publishRelease(candidate, (endpoint, opts) => {
    if (opts?.asset?.name === files[1]) throw Error('中断');
    return api.request(endpoint, opts);
  }), /中断/);
  assert.deepEqual(api.writes, ['POST', files[0]]);
  await publishRelease(candidate, api.request);
  assert.deepEqual(api.writes, ['POST', ...files, 'PATCH']);
  const partial = server(existing([remote(candidate.assets[1])]));
  await publishRelease(candidate, partial.request);
  assert.deepEqual(partial.writes, [files[0]]);
});

test('先核对所有同名附件与正文，任何冲突都不写入，即使另一个附件缺失', async (t) => {
  const { candidate } = fixture(t);
  const json = remote(candidate.assets[1]);
  for (const change of [{ digest: 'sha256:bad' }, { digest: null }, { state: 'starter' }, { size: 0 }, { name: 'other' }]) {
    const api = server(existing([{ ...json, ...change }]));
    await assert.rejects(publishRelease(candidate, api.request), /已有附件/);
    assert.deepEqual(api.writes, []);
  }
  const api = server({ ...existing([]), body: '旧正文' });
  await assert.rejects(publishRelease(candidate, api.request), /正文冲突/);
  assert.deepEqual(api.writes, []);
});

test('远端 tag 或 master 变化、查询失败或读回缺附件时，不创建或公开有问题的 Release', async (t) => {
  const { candidate } = fixture(t);
  const api = server();
  for (const [ref, error] of [[`refs/tags/${tag}`, /远端 tag/], ['refs/heads/master', /远端 master/]]) {
    await assert.rejects(publishRelease(candidate, (endpoint, opts) => {
      if (endpoint === `commits/${encodeURIComponent(ref)}`) return { sha: 'changed' };
      return api.request(endpoint, opts);
    }), error);
    assert.deepEqual(api.writes, []);
  }
  await assert.rejects(publishRelease(candidate, (endpoint, opts) => {
    if (endpoint.includes('page=2')) throw Error('读取失败');
    return api.request(endpoint, opts);
  }), /读取失败/);
  assert.deepEqual(api.writes, []);
  await assert.rejects(publishRelease(candidate, (endpoint, opts) => {
    if (opts?.asset) return {};
    return api.request(endpoint, opts);
  }), /缺少附件/);
  assert.deepEqual(api.writes, ['POST']);
});
