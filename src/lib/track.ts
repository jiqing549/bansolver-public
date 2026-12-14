/**
 * 前端埋点入口：fire-and-forget，不阻塞交互、不抛错、不影响任何业务逻辑。
 * 服务端见 functions/api/track.js（白名单 + 原子累加），数据落 D1 events 表。
 *
 * 用法：track("tab", "detail") / track("upload_ok", "gg:1k-10k")
 * 同一页面会话内对「同事件同维度」只上报一次，避免 React 重渲染重复计数；
 * 需要重复计数的场景（如反复切 tab）用 trackAlways。
 */
const seen = new Set<string>();

function send(name: string, key: string): void {
  if (typeof window === "undefined") return;
  const payload = JSON.stringify({ n: name, k: key });
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([payload], { type: "application/json" }));
      return;
    }
    void fetch("/api/track", { method: "POST", body: payload, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
  } catch {
    /* 埋点失败一律静默 */
  }
}

/** 页面会话内同一 (事件, 维度) 只报一次（用于「是否用过某功能」类） */
export function track(name: string, key = ""): void {
  const id = name + "\u0000" + key;
  if (seen.has(id)) return;
  seen.add(id);
  send(name, key);
}

/** 每次都报（用于「点了多少次」类，如 tab 切换、训练作答） */
export function trackAlways(name: string, key = ""): void {
  send(name, key);
}

/** 手数分桶：埋点里只存量级，不存精确值（无可识别性） */
export function handsBucket(hands: number): string {
  if (hands <= 0) return "0";
  if (hands < 1_000) return "<1k";
  if (hands < 10_000) return "1k-10k";
  if (hands < 50_000) return "10k-50k";
  return "50k+";
}
