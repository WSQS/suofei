// 说明只用同一次就绪检查的旧站、候选内容和更新清单。构建防回退用的最大版本号可能从未上线。
import fs from 'node:fs';
import path from 'node:path';
import { diffPublishedPoems } from './content-refresh.mjs';
import { readAppSiteUrl } from './live-version.mjs';
import { git, REPO_ROOT } from './util.mjs';

// master 只允许 Merge Commit。以第一父链为界，排除任务分支里合入 master 的提交。
export function mergedPulls(history, base, pulls) {
  const byCommit = new Map();
  for (const pr of pulls) {
    const sha = pr.merge_commit_sha;
    if (byCommit.has(sha)) throw new Error(`合并提交 ${sha} 对应多个 PR`);
    byCommit.set(sha, pr);
  }
  const merged = [];
  let previous = base;
  for (const line of history.split('\n')) {
    const [commit, parent, second] = line.split(' ');
    if (parent !== previous) throw new Error('线上提交不在候选版本的第一父链上');
    previous = commit;
    const pr = byCommit.get(commit);
    if (!second && !pr) continue; // 历史上也有直接提交。
    if (!Number.isSafeInteger(pr?.number) || pr.number < 1 || !pr.title?.trim()) {
      throw new Error(`找不到合并提交 ${commit} 对应的 PR 和标题`);
    }
    merged.push(pr);
  }
  return merged;
}

// 标题来自 GitHub 和诗源，只作为单行文字显示。
function text(value) {
  return value.replace(/\s+/g, ' ').trim().replace(/[\\`*_{}[\]()|~]/g, '\\$&')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('@', '&#64;');
}

export function renderNotes(ctx, { pulls, repo, site, supplement = '' }) {
  const { baseline, dist, manifest, androidManifest, sameAppRefresh } = ctx;
  const before = baseline.content;
  const { app, sourceCommit } = manifest;
  const delta = diffPublishedPoems({ before, after: dist, baselineTag: baseline.tag });
  const { added, migrated, reordered } = delta;
  const groups = dist.dynasties.filter((name) => !before.dynasties.includes(name));
  const count = (doc, name) => doc.poems.filter((p) => p.dynasty === name).length;
  const links = pulls.map((pr) => `- [#${pr.number} ${text(pr.title)}](${repo}/pull/${pr.number})`);
  const lines = [
    sameAppRefresh ? `本次更新诗集，应用版本保持在 ${app.versionName}（版本码 ${app.versionCode}）。`
      : `应用从 ${baseline.appVersion} 升至 ${app.versionName}，Android 版本码从 ${baseline.versionCode} 升至 ${app.versionCode}。`,
    '', `内容版本 \`${before.contentVersion} → ${dist.contentVersion}\``,
  ];
  if (supplement) lines.push('', supplement);
  lines.push('', '## 诗集变化', '', added.length
    ? `新增 ${added.length} 首，收录作品从 ${before.poems.length} 首增至 ${dist.poems.length} 首。`
    : `本次没有新增作品，仍收录 ${dist.poems.length} 首。`);
  if (groups.length) lines.push(`新增${groups.map(text).join('、')}分组。`);
  if (added.length) lines.push('', ...added.map((p) => `- ${text(p.dynasty)} · ${text(p.author)}《${text(p.title)}》`));
  if (migrated.length) lines.push('', `${migrated.length} 首作品更新了来源记录路径，诗歌原文未变。`);
  if (reordered.length) lines.push('', `调整了 ${reordered.length} 首作品的目录顺序。`);
  lines.push('', '| 朝代 | 更新前 | 更新后 |', '|---|---:|---:|',
    ...dist.dynasties.map((name) => `| ${text(name)} | ${count(before, name)} | ${count(dist, name)} |`),
    '', '## 如何更新', '',
    `- **Android**　${sameAppRefresh ? '已安装同版应用可在「关于」页检查内容更新，无需重装。' : '下载本页 APK 可升级应用。仅更新诗集可在「关于」页检查内容更新。'}首次安装即可离线阅读完整诗集。`,
    `- 本次内容格式为 ${dist.formatVersion}，最低兼容版本码为 ${androidManifest.minAppVersionCode}。不兼容的旧应用会保留原内容。覆盖安装需要相同签名，卸载会清除本地数据。`,
    `- **[在线阅读](${site}/)**　看到更新提示后可刷新页面。清除站点数据后需重新联网。早期使用 ASCII 作品编号的书签需要重新保存。`,
    `- 附件 \`suofei-${dist.contentVersion}.json\` 保存本次完整诗集，与 APK 内置内容和网站内容一致。`,
    '', '自动检查覆盖浏览器升级和 Android 单元测试，未验证实体设备上的覆盖安装、长时间阅读或无障碍体验。',
    '', '## 本次合并的 PR', '', ...(links.length ? links : ['本次没有合并 PR。']));
  const body = lines.join('\n') + '\n';
  const review = [
    '# 发布核对稿', '', `- 线上版本 \`${baseline.tag}\`，内容 SHA-256 \`${baseline.sha256}\``,
    `- 候选版本 \`${manifest.releaseTag.name}\`，内容 SHA-256 \`${manifest.sha256}\``,
    `- [核对提交范围](${repo}/compare/${baseline.commit}...${sourceCommit})，共 ${pulls.length} 个 PR`,
    `- 逐版补充${supplement ? '已采用' : '未提供'}。请对照合并记录核对功能描述和升级须知。`,
    ...[...migrated, ...reordered].map((p) => `- ${text(p.id)} 变动字段 ${p.fields.join('、')}`),
    '', '---', '', body,
  ].join('\n');
  return { body, review };
}

export function writeReleaseNotes(ctx, pullsFile) {
  const { outDir, baseline, manifest, dist } = ctx;
  const history = git(['log', '--first-parent', '--reverse', '--format=%H %P', `${baseline.commit}..${manifest.sourceCommit}`]);
  if (!history) throw new Error('无法确定本次发布的提交范围');
  const records = fs.readFileSync(pullsFile, 'utf8').split('\n').filter(Boolean).map((s) => JSON.parse(s));
  const pulls = mergedPulls(history, baseline.commit, records);
  const file = path.join(REPO_ROOT, 'release/notes', `${dist.contentVersion}.md`);
  const supplement = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim() : '';
  const site = readAppSiteUrl({ allowOverride: false });
  if (!site.url) throw new Error(site.error);
  const { body, review } = renderNotes(ctx, { pulls, repo: 'https://github.com/WSQS/suofei', site: site.url, supplement });
  fs.writeFileSync(path.join(outDir, 'release-notes.md'), body);
  fs.writeFileSync(path.join(outDir, 'release-review.md'), review);
  console.log(`已生成发布说明和核对稿，${baseline.tag} → ${manifest.releaseTag.name}，${pulls.length} 个 PR`);
}
