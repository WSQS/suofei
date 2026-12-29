#!/usr/bin/env node
// 仅用于工作流正式发布步骤。先检查同名资产，再补缺，全部读回一致后才公开草稿。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as A from './lib/artifacts.mjs';
import { parseReleaseTag } from './lib/version-source.mjs';
import { sha256 } from './lib/util.mjs';

export function readCandidate(outDir, tag, commit) {
  const m = JSON.parse(fs.readFileSync(A.manifestPath(outDir), 'utf8'));
  const version = parseReleaseTag(tag);
  if (!version || tag !== `v${version.appVersion}+content-${version.contentVersion}` || tag !== m.releaseTag.name
      || version.contentVersion !== m.contentVersion || version.appVersion !== m.app.versionName
      || !commit || commit !== m.sourceCommit || m.app.androidVariant !== 'release' || m.apk?.buildType !== 'release'
      || m.apk.builtInContentSha256 !== m.sha256) {
    throw new Error('发布 tag、提交或正式 APK 与清单不符');
  }
  const body = fs.readFileSync(path.join(outDir, 'release-notes.md'), 'utf8').trimEnd();
  if (!body) throw new Error('发布说明为空');
  function asset(file, name, digest, type) {
    const bytes = fs.readFileSync(file);
    if (!bytes.length || sha256(bytes) !== digest) throw new Error(`${name} 与构建清单摘要不同`);
    return { name, bytes, digest: `sha256:${digest}`, type };
  }
  const apk = A.apkFileName(m.contentVersion, 'release');
  return { tag, commit, body, assets: [
    asset(path.join(A.apkDir(outDir), apk), apk, m.apk.sha256, 'application/vnd.android.package-archive'),
    asset(A.distPath(outDir), `suofei-${m.contentVersion}.json`, m.sha256, 'application/json'),
  ] };
}

function missingAssets(candidate, release) {
  if (release.tag_name !== candidate.tag || release.name !== candidate.tag || release.prerelease
      || release.body?.replaceAll('\r\n', '\n').trimEnd() !== candidate.body) {
    throw new Error('已有 Release 的版本、标题或正文冲突，停止发布');
  }
  const missing = new Map(candidate.assets.map((a) => [a.name, a]));
  for (const remote of release.assets) {
    const want = missing.get(remote.name);
    if (!want || remote.state !== 'uploaded' || remote.size !== want.bytes.length || remote.digest !== want.digest) {
      throw new Error(`已有附件 ${remote.name} 与候选不符或无法核验，保留原件并停止发布`);
    }
    missing.delete(remote.name);
  }
  return [...missing.values()];
}

export async function publishRelease(candidate, request) {
  const { tag, commit, body } = candidate;

  // 按 tag 查询单条 Release 会漏掉草稿。带写权限分页列出，网络错误不能视为不存在。
  let release;
  for (let page = 1; ; page++) {
    const rows = await request(`releases?per_page=100&page=${page}`);
    for (const row of rows) {
      if (row.tag_name !== tag) continue;
      if (release) throw new Error(`多个 Release 使用 ${tag}`);
      release = row;
    }
    if (rows.length < 100) break;
  }
  // 构建和旧站升级验证可能耗时数分钟，写入前重新确认两个远端引用。
  const remote = await request(`commits/${encodeURIComponent(`refs/tags/${tag}`)}`);
  if (remote.sha !== commit) throw new Error('远端 tag 已不再指向本次提交');
  const master = await request(`commits/${encodeURIComponent('refs/heads/master')}`);
  if (master.sha !== commit) throw new Error('远端 master 已更新，停止发布旧提交');
  if (!release) {
    release = await request('releases', { method: 'POST', json: { tag_name: tag, target_commitish: commit, name: tag, body, draft: true } });
    if (!release.draft) throw new Error('未取得 Release 草稿');
  }
  const endpoint = `releases/${release.id}`;
  const missing = missingAssets(candidate, release);
  for (const asset of missing) {
    await request(`${endpoint}/assets?name=${encodeURIComponent(asset.name)}`, { method: 'POST', asset });
  }
  const verify = (current) => {
    if (missingAssets(candidate, current).length) throw new Error('读回 Release 时缺少附件');
  };
  const current = await request(endpoint);
  verify(current);
  if (current.draft) {
    const published = await request(endpoint, { method: 'PATCH', json: { draft: false } });
    verify(published);
    if (published.draft) throw new Error('Release 仍为草稿');
  }
  return { tag, uploaded: missing.map((a) => a.name), verified: candidate.assets.map((a) => a.name) };
}

async function github(endpoint, { method = 'GET', json, asset } = {}) {
  const host = asset ? 'uploads.github.com' : 'api.github.com';
  const response = await fetch(`https://${host}/repos/${process.env.GITHUB_REPOSITORY}/${endpoint}`, {
    method, redirect: 'error', signal: AbortSignal.timeout(120000),
    headers: { Authorization: `Bearer ${process.env.GH_TOKEN}`, 'Content-Type': asset?.type ?? 'application/json' },
    body: asset?.bytes ?? JSON.stringify(json),
  });
  if (!response.ok) throw new Error(`GitHub ${method} ${endpoint} 失败，HTTP ${response.status}`);
  return response.json();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const candidate = readCandidate(A.OUT_DEFAULT, process.env.RELEASE_TAG, process.env.RELEASE_TAG_SHA);
  console.log(await publishRelease(candidate, github));
}
