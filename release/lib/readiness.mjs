// check-ready 把当前模式所有未通过的适用项传入，含跳过、缺席和环境不可用的检查。
// 硬失败在调用前已退出。其余情况由同一个决定给出发布结论和进程退出码。
export function decideReadiness({ sameAppRefresh, variant, notGreen }) {
  const blockers = notGreen.map((check) => check.id);
  if (variant === 'debug') {
    return { ready: false, exitCode: 0, kind: 'rehearsal-debug', blockers };
  }
  const ready = variant === 'release' && blockers.length === 0;
  const mode = sameAppRefresh ? 'same-app' : 'release';
  return { ready, exitCode: ready ? 0 : 1, kind: `${mode}-${ready ? 'ready' : 'not-ready'}`, blockers };
}
