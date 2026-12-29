// 直接检查两种发布说明的最终正文，避免上次发布的作品、数量或兼容要求混入本次。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { mergedPulls, renderNotes } from '../release/lib/release-notes.mjs';
import { REPO_ROOT } from '../release/lib/util.mjs';

const repo = 'https://github.com/WSQS/suofei';
const site = 'https://wsqs.github.io/suofei';
const oldPoem = { id: '项羽-垓下歌', dynasty: '汉', author: '项羽', title: '垓下歌' };
const newPoem = { id: '刘过-唐多令', dynasty: '宋', author: '刘过', title: '唐多令·芦叶满汀洲' };
const pulls = [
  { merge_commit_sha: 'b', number: 2, title: '录入作品' },
  { merge_commit_sha: 'a', number: 1, title: '整理 [发布](url) & <内容> @someone\n新行' },
  { merge_commit_sha: 'old', number: 3, title: '属于另一批' },
];

function context(refresh) {
  const content = { contentVersion: '2026.10.20.1', poems: [oldPoem], dynasties: ['汉'] };
  const dist = { ...content, contentVersion: '2026.10.23.4', formatVersion: 3 };
  if (refresh) Object.assign(dist, { poems: [oldPoem, newPoem], dynasties: ['汉', '宋'] });
  return {
    sameAppRefresh: refresh, dist,
    baseline: { content, tag: 'v0.1.4+content-2026.10.20.1', appVersion: '0.1.4', versionCode: 5, sha256: 'old-digest', commit: 'old' },
    androidManifest: { minAppVersionCode: 5 },
    manifest: { app: { versionName: refresh ? '0.1.4' : '0.1.5', versionCode: refresh ? 5 : 6 },
      releaseTag: { name: 'candidate' }, previousVersion: '2026.10.22.1', sourceCommit: 'b', sha256: 'new-digest' },
  };
}

test('只列基线到候选之间合入主线的 PR，按合并顺序放在末尾，标题不能注入链接或另起一行', () => {
  const selected = mergedPulls('direct old\na direct first\nb a second', 'old', pulls);
  assert.deepEqual(selected.map((pr) => pr.number), [1, 2]);
  const { body, review } = renderNotes(context(true), { repo, site, pulls: selected, supplement: '本次逐版补充。' });
  assert.match(body, /本次逐版补充。/);
  assert.ok(body.endsWith(`- [#2 录入作品](${repo}/pull/2)\n`));
  assert.ok(body.includes(`[#1 整理 \\[发布\\]\\(url\\) &amp; &lt;内容&gt; &#64;someone 新行](${repo}/pull/1)`));
  assert.doesNotMatch(body, /属于另一批|old-digest|new-digest/);
  assert.ok(review.endsWith(body));
  assert.match(review, /old-digest[\s\S]*new-digest[\s\S]*compare\/old\.\.\.b/);
});

test('主线范围、合并提交和 PR 不能互相印证时拒绝生成', () => {
  assert.throws(() => mergedPulls('a other x', 'old', pulls), /第一父链/);
  assert.throws(() => mergedPulls('missing old x', 'old', pulls), /找不到合并提交/);
  assert.throws(() => mergedPulls('a old x', 'old', [...pulls, pulls[1]]), /多个 PR/);
  assert.deepEqual(mergedPulls('d old', 'old', []), []);
});

test('同版本刷新使用真实旧版，列新增作品与分组，忽略防回退候选和旧模板中的上一批事实', () => {
  const { body } = renderNotes(context(true), { repo, site, pulls: [] });
  assert.match(body, /保持在 0\.1\.4（版本码 5）/);
  assert.match(body, /2026\.10\.20\.1 → 2026\.10\.23\.4/);
  assert.match(body, /新增 1 首，收录作品从 1 首增至 2 首/);
  assert.match(body, /宋 · 刘过《唐多令·芦叶满汀洲》/);
  assert.match(body, /\| 宋 \| 0 \| 1 \|/);
  assert.match(body, /新增宋分组/);
  assert.match(body, /suofei-2026\.10\.23\.4\.json/);
  assert.doesNotMatch(body, /垓下歌|望岳|22 首|2026\.10\.22\.1|@\w+@/);
});

test('应用升版可无逐版补充和新增作品，最低兼容码独立于本版版本码', () => {
  const { body } = renderNotes(context(false), { repo, site, pulls: [] });
  assert.match(body, /0\.1\.4 升至 0\.1\.5.*从 5 升至 6/);
  assert.match(body, /没有新增作品，仍收录 1 首/);
  assert.match(body, /内容格式为 3，最低兼容版本码为 5/);
  assert.match(body, /覆盖安装需要相同签名/);
  assert.match(body, /本次没有合并 PR/);
  assert.doesNotMatch(body, /刘过|宋分组|22 首|2026\.10\.22\.1/);
});

test('工作流自动选择模式，干跑也生成两份说明，发布与 Pages 仅在正式运行时执行', () => {
  const yml = fs.readFileSync(path.join(REPO_ROOT, '.github/workflows/release.yml'), 'utf8');
  assert.match(yml, /default: auto/);
  assert.match(yml, /inputs.mode \|\| 'auto'/);
  assert.match(yml, /dry_run:[\s\S]*?default: true/);
  assert.match(yml, /--source-date-epoch "\$\(git log -1 --format=%ct HEAD\)"/);
  assert.match(yml, /pull-requests: read/);
  assert.match(yml, /gh api --paginate .*state=closed&base=master/);
  assert.match(yml, /--release-notes .*pulls\.jsonl[\s\S]+release-review\.md[\s\S]+actions\/upload-artifact/);
  assert.doesNotMatch(yml, /--clobber|release\/notes\/release-notes|m\.previousVersion/);
  for (const step of ['actions/configure-pages', 'actions/upload-pages-artifact', 'node release/publish-release.mjs', 'actions/deploy-pages']) {
    const prefix = yml.slice(0, yml.indexOf(step));
    assert.ok(yml.includes(step));
    assert.match(prefix.slice(prefix.lastIndexOf('if: ${{')), /^if: \$\{\{ github.event_name == 'push' \|\| \(github.event_name == 'workflow_dispatch' && inputs.dry_run == false\) \}\}/);
  }
});
