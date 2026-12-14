"use client";

/* ================================================================
   /picks —— 精选视频·文章跳转页（粉丝投稿 × 梅小板把关）
   ================================================================
   公开列表来自 GET /api/picks（站长审核通过的 approved 条目），
   投稿走 POST /api/picks（落库 pending，站长在 /admin 审核上架）。
   页面是纯静态壳 + client fetch，与 member 同模式；API 挂了
   显示空态不白屏。样式独立 picks.css（pk- 前缀，不碰 globals）。
   ================================================================ */

import { useCallback, useEffect, useState } from "react";
import Navbar from "@/app/components/Navbar";
import ToolHeader from "@/app/components/ToolHeader";
import SiteFooter from "@/app/components/SiteFooter";
import "./picks.css";

type PickKind = "video" | "article";

type Pick = {
  id: number;
  kind: PickKind;
  platform: string;
  title: string;
  author: string;
  url: string;
  blurb: string;
  submitter: string;
  createdAt: number;
  hasThumb?: boolean; // 后端判定能否代理出真实封面（B站/YouTube 视频）
};

type Filter = "all" | PickKind;

const PLATFORM_LABEL: Record<string, string> = {
  bilibili: "B站",
  youtube: "YouTube",
  wechat: "公众号",
  zhihu: "知乎",
  other: "其他",
};

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "全部" },
  { key: "video", label: "视频" },
  { key: "article", label: "文章" },
];

const EMPTY_FORM = { url: "", title: "", blurb: "", submitter: "" };

// 投稿人金环：按码点取首字符（emoji 代理对不劈半），同 CreditsRail 口径
function ringChar(name: string) {
  return [...name.trim()][0]?.toUpperCase() ?? "?";
}

// 封面：有真实封面走代理（失败 onError 降级占位），没有直接类型化占位。
// 独立小组件是为了让 onError 状态留在单卡内部，不拖累整列表。
function PickCover({ p }: { p: Pick }) {
  const [failed, setFailed] = useState(false);
  const ph = p.kind === "video" ? "▶" : "▤";
  if (!p.hasThumb || failed) {
    return (
      <div className={`pk-cover pk-cover--ph pk-cover--${p.kind}`} aria-hidden="true">
        <span>{ph}</span>
      </div>
    );
  }
  return (
    <div className="pk-cover">
      {/* 封面代理同源直出图片字节；静态导出用 <img> 即可 */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/api/picks/thumb?id=${p.id}`}
        alt={`${p.title} 的封面`}
        loading="lazy"
        onError={() => setFailed(true)}
      />
      <span className="pk-cover-play" aria-hidden="true">
        {ph}
      </span>
    </div>
  );
}

function PickCard({ p }: { p: Pick }) {
  return (
    <a className="pk-card" href={p.url} target="_blank" rel="noopener noreferrer">
      <PickCover p={p} />
      <div className="pk-body">
        <div className="pk-badges">
          <span className={`pk-kind pk-kind--${p.kind}`}>
            {p.kind === "video" ? "▶ 视频" : "▤ 文章"}
          </span>
          <span className="pk-plat">{PLATFORM_LABEL[p.platform] ?? p.platform}</span>
        </div>
        <h3 className="pk-title">{p.title}</h3>
        {p.author ? <p className="pk-author">{p.author}</p> : null}
        <p className="pk-blurb">“{p.blurb}”</p>
        <div className="pk-foot">
          <span className="pk-submitter">
            <span className="pk-ring" aria-hidden="true">
              {ringChar(p.submitter)}
            </span>
            {p.submitter} 投稿
          </span>
          <span className="pk-go">去看 ↗</span>
        </div>
      </div>
    </a>
  );
}

export default function PicksPage() {
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [listErr, setListErr] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const refresh = useCallback(async () => {
    setListErr(null);
    try {
      const r = await fetch("/api/picks");
      const j = await r.json().catch(() => null);
      if (!r.ok || !j?.ok) throw new Error(j?.error ?? "加载失败");
      setPicks(j.picks as Pick[]);
    } catch (e) {
      setPicks([]);
      setListErr(e instanceof Error ? e.message : "加载失败");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // ESC 关投稿弹窗
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // 弹窗打开时锁背景滚动
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const shown = (picks ?? []).filter((p) => filter === "all" || p.kind === filter);
  const countOf = (f: Filter) =>
    f === "all" ? (picks ?? []).length : (picks ?? []).filter((p) => p.kind === f).length;

  const openModal = () => {
    setForm(EMPTY_FORM);
    setFormErr(null);
    setDone(false);
    setOpen(true);
  };

  const submit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setFormErr(null);
    try {
      const r = await fetch("/api/picks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j?.ok) throw new Error(j?.error ?? "提交失败，稍后再试");
      setDone(true);
    } catch (e) {
      setFormErr(e instanceof Error ? e.message : "提交失败，稍后再试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />
      <section className="section" style={{ paddingTop: "4.75rem" }}>
        <div className="section-inner" style={{ maxWidth: "1100px" }}>
          <ToolHeader
            kicker="社区 / 精选"
            title="精选视频·文章"
            desc="粉丝投稿 × 梅小板把关，只放真值得看的"
            glyph="solver"
            backLabel="← 工具台"
            backHref="/"
            actions={
              <button type="button" className="pk-submit-btn" onClick={openModal}>
                我要投稿
              </button>
            }
          />

          {/* 筛选 tabs + 计数 */}
          <div className="pk-tabs" role="tablist" aria-label="内容类型筛选">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={filter === f.key}
                className={`pk-tab${filter === f.key ? " pk-tab--on" : ""}`}
                onClick={() => setFilter(f.key)}
              >
                {f.label}
                <span className="pk-tab-count">{countOf(f.key)}</span>
              </button>
            ))}
          </div>

          {/* 卡片墙 */}
          {picks === null ? (
            <p className="pk-hint">加载中…</p>
          ) : listErr ? (
            <div className="pk-empty">
              <p className="pk-empty-title">内容加载失败</p>
              <p className="pk-hint">{listErr}</p>
              <button type="button" className="pk-submit-btn" onClick={() => void refresh()}>
                重试
              </button>
            </div>
          ) : shown.length === 0 ? (
            <div className="pk-empty">
              <p className="pk-empty-title">这里还空着</p>
              <p className="pk-hint">第一条精品内容，等你来投</p>
              <button type="button" className="pk-submit-btn" onClick={openModal}>
                我要投稿
              </button>
            </div>
          ) : (
            <div className="pk-grid">
              {shown.map((p) => (
                <PickCard key={p.id} p={p} />
              ))}
            </div>
          )}

          {/* 投稿说明 */}
          <p className="pk-note">
            投稿须知：B站 / YouTube / 公众号 / 知乎 的德扑好内容均可；站长把关后上架，
            每人每小时最多投 5 条。
            <br />
            禁止提交赌博推广、代理、代充或拉人内容；违者封号并删除数据。
          </p>
        </div>
      </section>
      <SiteFooter />

      {/* 投稿弹窗 */}
      {open ? (
        <div
          className="pk-modal"
          role="dialog"
          aria-modal="true"
          aria-label="投稿精选内容"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="pk-modal-card">
            {done ? (
              <div className="pk-done">
                <p className="pk-done-title">已收到 ✓</p>
                <p className="pk-hint">站长把关通过后就会出现在这里</p>
                <button type="button" className="pk-submit-btn" onClick={() => setOpen(false)}>
                  好的
                </button>
              </div>
            ) : (
              <>
                <h2 className="pk-modal-title">投一条精品</h2>
                <label className="pk-field">
                  <span>链接 *</span>
                  <input
                    value={form.url}
                    onChange={(e) => setForm({ ...form, url: e.target.value })}
                    placeholder="B站 / YouTube / 公众号 / 知乎 文章链接"
                    autoFocus
                  />
                </label>
                <label className="pk-field">
                  <span>标题 *</span>
                  <input
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="给内容起个名（80 字内）"
                    maxLength={80}
                  />
                </label>
                <label className="pk-field">
                  <span>一句推荐 *</span>
                  <input
                    value={form.blurb}
                    onChange={(e) => setForm({ ...form, blurb: e.target.value })}
                    placeholder="说说为什么值得看（60 字内）"
                    maxLength={60}
                  />
                </label>
                <label className="pk-field">
                  <span>署名</span>
                  <input
                    value={form.submitter}
                    onChange={(e) => setForm({ ...form, submitter: e.target.value })}
                    placeholder="留空则显示「匿名」（12 字内）"
                    maxLength={12}
                  />
                </label>
                {formErr ? <p className="pk-form-err">{formErr}</p> : null}
                <div className="pk-modal-btns">
                  <button type="button" className="pk-cancel-btn" onClick={() => setOpen(false)}>
                    取消
                  </button>
                  <button
                    type="button"
                    className="pk-submit-btn"
                    disabled={submitting}
                    onClick={() => void submit()}
                  >
                    {submitting ? "提交中…" : "提交投稿"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
