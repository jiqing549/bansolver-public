"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import ToolGlyph from "./ToolGlyph";
import { SOLVER_URL, type Tool } from "./tools";
import { CORE_NAV_TOOLS, MEGA_CATEGORIES } from "./navMega";
import { fetchMe, type MeUser } from "../tools/ban2note/cloud";

export { SOLVER_URL };

/* ==============================================
   翻后Solver：每次点击都弹介绍（不再当日直跳）
   ============================================== */

/* 弹窗右栏第二款 Solver（GTO Fisher） */
const SOLVER2_URL = "https://gtofisher.com/r/smartpoker";

function solverJump() {
  window.open(SOLVER_URL, "_blank", "noopener,noreferrer");
}

/* ==============================================
   小图标
   ============================================== */
function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

/* ==============================================
   Navbar
   ============================================== */
export default function Navbar() {
  const pathname = usePathname() || "";
  const router = useRouter();

  const [showDeals, setShowDeals] = useState(false);
  const [wxCopied, setWxCopied] = useState(false);
  const [showSolver, setShowSolver] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  /* ---- 会员登录态：路由变化重拉 + 监听 ban2note 页广播的 bs-me 事件 ---- */
  const [me, setMe] = useState<MeUser | null>(null);

  /* ---- 优惠链接弹窗：复制董哥微信号 ---- */
  const copyWx = () => {
    const t = "huangdongnb";
    const ok = () => {
      setWxCopied(true);
      setTimeout(() => setWxCopied(false), 1600);
    };
    const fallback = () => {
      const i = document.createElement("input");
      i.value = t;
      document.body.appendChild(i);
      i.select();
      try {
        document.execCommand("copy");
        ok();
      } catch {
        /* 老浏览器复制失败就算了 */
      }
      i.remove();
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(t).then(ok).catch(fallback);
    } else {
      fallback();
    }
  };

  /* ---- Solver 介绍：每次点击都弹窗（不再当日自动直跳） ---- */
  const onSolverClick = useCallback(() => {
    setShowSolver(true);
  }, []);

  const onSolverGo = () => {
    solverJump();
    setShowSolver(false);
  };

  /* ---- 滚动状态：顶栏加深 ---- */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* ---- 路由切换时收起浮层（导航属于外部事件，需同步 UI 状态）---- */
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setMenuOpen(false);
    setMegaOpen(false);
  }, [pathname]);
  /* eslint-enable react-hooks/set-state-in-effect */

  /* ---- 会员登录态：进页/路由变化拉一次；登录登出时 ban2note 会广播 bs-me ---- */
  useEffect(() => { void fetchMe().then(setMe); }, [pathname]);
  useEffect(() => {
    const onMe = (e: Event) => setMe((e as CustomEvent).detail ?? null);
    window.addEventListener("bs-me", onMe);
    return () => window.removeEventListener("bs-me", onMe);
  }, []);

  /* ---- 会员按钮：已登录一律去会员中心（手牌库走页内按钮或会员中心入口）；未登录 ban2note 页内直接开弹窗，其他页跳过去带 cloud=1&back=原路径（登录成功送回原页，不弹手牌库） ---- */
  const onCloudClick = useCallback(() => {
    if (me) {
      router.push("/member");
    } else if (pathname === "/tools/ban2note" || pathname === "/en/tools/ban2note") {
      window.dispatchEvent(new CustomEvent("bs-open-cloud"));
    } else {
      const back = encodeURIComponent(pathname || "/");
      router.push(`/tools/ban2note?cloud=1&back=${back}`);
    }
  }, [pathname, router, me]);

  /* ---- 首页「翻后Solver」卡片广播事件：打开同一个弹窗 ---- */
  useEffect(() => {
    const onOpenSolver = () => setShowSolver(true);
    window.addEventListener("bs-open-solver", onOpenSolver);
    return () => window.removeEventListener("bs-open-solver", onOpenSolver);
  }, []);

  /* ---- 键盘：Esc 关闭浮层 ---- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowDeals(false);
        setShowSolver(false);
        setMenuOpen(false);
        setMegaOpen(false);
        return;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* ---- 浮层打开时锁滚动 ---- */
  useEffect(() => {
    if (!(menuOpen || megaOpen || showDeals || showSolver)) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen, megaOpen, showDeals, showSolver]);

  /* ---- Mega：点外部关闭；窄屏自动收起（避免状态残留锁滚动）---- */
  useEffect(() => {
    if (!megaOpen) return;
    const onDown = (e: PointerEvent) => {
      const el = e.target as Element | null;
      if (!el?.closest(".nav-mega, .nav-mega-trigger")) setMegaOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [megaOpen]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth <= 1100) setMegaOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const megaBadge = (t: Tool) => {
    if (t.id === "ban2note") {
      return <span className="nav-mega-badge nav-mega-badge--feature">主推</span>;
    }
    if (t.id === "squid") {
      return <span className="nav-mega-badge nav-mega-badge--soon">内测中</span>;
    }
    if (t.id === "pftrain") {
      return <span className="nav-mega-badge">NEW</span>;
    }
    if (t.external) {
      return <span className="nav-mega-badge nav-mega-badge--ext">外站 ↗</span>;
    }
    return null;
  };

  const renderDrawerItem = (t: Tool) => {
    const active = pathname === t.href || pathname.startsWith(t.href + "/");
    const soon = t.id === "squid";
    const content = (
      <>
        <span className="nav-drawer-glyph">
          <ToolGlyph name={t.glyph} />
        </span>
        <span className="nav-drawer-copy">
          <b>{t.title}</b>
          <i>{t.short}</i>
        </span>
        {soon ? (
          <span className="nav-drawer-soon">内测中</span>
        ) : (
          <span className="nav-drawer-arrow" aria-hidden="true">
            →
          </span>
        )}
      </>
    );
    if (soon) {
      return (
        <button
          key={t.id}
          type="button"
          className="nav-drawer-item nav-drawer-item--button nav-drawer-item--soon"
          disabled
          aria-disabled="true"
        >
          {content}
        </button>
      );
    }
    if (t.id === "solver") {
      return (
        <button
          key={t.id}
          type="button"
          className="nav-drawer-item nav-drawer-item--button"
          onClick={() => {
            setMenuOpen(false);
            onSolverClick();
          }}
        >
          {content}
        </button>
      );
    }
    return (
      <Link
        key={t.id}
        href={t.href}
        className={`nav-drawer-item${active ? " is-active" : ""}`}
        aria-current={active ? "page" : undefined}
        onClick={() => setMenuOpen(false)}
      >
        {content}
      </Link>
    );
  };

  return (
    <>
      <nav className={`navbar${scrolled ? " navbar--scrolled" : ""}`}>
        <div className="navbar-inner">
          <Link href="/" className="navbar-brand" aria-label="千算Poker 首页">
            <span className="navbar-mark" aria-hidden="true">
              <img src="/brand/qiansuan-mark.svg" alt="" />
            </span>
            <span className="navbar-brand-text">
              <span className="navbar-brand-main">千算Poker免费工具站</span>
              <span className="navbar-brand-sub">BanSolver.com</span>
            </span>
          </Link>

          <div className="navbar-links">
            {CORE_NAV_TOOLS.map((l) => {
              const active =
                pathname === l.href || pathname.startsWith(l.href + "/");
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`navbar-link navbar-link--gold${active ? " navbar-link--active" : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  {l.title}
                </Link>
              );
            })}

            <button
              type="button"
              className="navbar-link navbar-link--solver"
              onClick={onSolverClick}
            >
              翻后Solver
            </button>

            <button
              type="button"
              className={`navbar-link nav-mega-trigger${megaOpen ? " is-open" : ""}`}
              onClick={() => setMegaOpen((v) => !v)}
              aria-haspopup="true"
              aria-expanded={megaOpen}
              aria-controls="nav-mega"
            >
              <svg
                className="nav-mega-grid"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <rect x="3.5" y="3.5" width="7" height="7" rx="1.4" />
                <rect x="13.5" y="3.5" width="7" height="7" rx="1.4" />
                <rect x="3.5" y="13.5" width="7" height="7" rx="1.4" />
                <rect x="13.5" y="13.5" width="7" height="7" rx="1.4" />
              </svg>
              全部工具
              <span className="nav-mega-chev" aria-hidden="true">▾</span>
            </button>

            {/* 站长后台入口：仅白名单用户可见（真鉴权在 /api/admin/*） */}
            {me?.isAdmin ? (
              <Link href="/admin" className="navbar-link navbar-link--gold">
                后台
              </Link>
            ) : null}

            {/* —— 行动簇：优惠 + 登录，与工具族用发丝线分隔 —— */}
            <span className="navbar-action-divider" aria-hidden="true" />
            <button
              type="button"
              className="navbar-link navbar-link--cta"
              onClick={() => setShowDeals(true)}
            >
              优惠链接
            </button>

            <button
              type="button"
              className="navbar-search navbar-cloud"
              onClick={onCloudClick}
              aria-label={me ? `已登录：${me.username}，打开会员中心` : "登录"}
              title={me ? "会员中心" : "登录"}
            >
              <span className="navbar-cloud-icon" aria-hidden="true">☁</span>
              <span className="navbar-cloud-name">{me ? me.username : "登录"}</span>
            </button>
          </div>

          <div className="navbar-mobile-actions">
            <button
              type="button"
              className="navbar-icon-btn"
              onClick={onCloudClick}
              aria-label={me ? `已登录：${me.username}，打开会员中心` : "登录"}
            >
              ☁
            </button>
            <button
              type="button"
              className={`nav-burger${menuOpen ? " is-open" : ""}`}
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "关闭菜单" : "打开菜单"}
              aria-expanded={menuOpen}
              aria-controls="nav-drawer"
            >
              <span />
              <span />
            </button>
          </div>
        </div>

        {megaOpen && (
          <div
            className="nav-mega"
            id="nav-mega"
            role="dialog"
            aria-modal="true"
            aria-label="全部工具"
          >
            <div className="nav-mega-inner">
              <button
                type="button"
                className="nav-mega-close"
                onClick={() => setMegaOpen(false)}
                aria-label="关闭全部工具"
              >
                <CloseIcon />
              </button>

              <div className="nav-mega-cats">
                {MEGA_CATEGORIES.map((cat) => (
                  <section
                    key={cat.id}
                    className="nav-mega-cat"
                    aria-labelledby={`nav-mega-cat-${cat.id}`}
                  >
                    <div className="nav-mega-cat-head">
                      <span className="nav-mega-cat-num">{cat.num}</span>
                      <div>
                        <h3 id={`nav-mega-cat-${cat.id}`}>{cat.title}</h3>
                        <em>{cat.en}</em>
                      </div>
                      <span className="nav-mega-cat-count">{cat.tools.length}</span>
                    </div>
                    <p className="nav-mega-cat-desc">{cat.desc}</p>
                    <div className="nav-mega-cat-list">
                      {cat.tools.map((t) => {
                        const content = (
                          <>
                            <span className="nav-mega-row-glyph">
                              <ToolGlyph name={t.glyph} />
                            </span>
                            <span className="nav-mega-row-copy">
                              <b>{t.title}</b>
                              <i>{t.short}</i>
                            </span>
                            {megaBadge(t)}
                          </>
                        );
                        return t.id === "solver" ? (
                          <button
                            key={t.id}
                            type="button"
                            className="nav-mega-row nav-mega-row--button"
                            onClick={() => {
                              setMegaOpen(false);
                              onSolverClick();
                            }}
                          >
                            {content}
                          </button>
                        ) : t.id === "squid" ? (
                          <button
                            key={t.id}
                            type="button"
                            className="nav-mega-row nav-mega-row--button nav-mega-row--soon"
                            disabled
                            aria-disabled="true"
                          >
                            {content}
                          </button>
                        ) : (
                          <Link
                            key={t.id}
                            href={t.href}
                            className="nav-mega-row"
                            onClick={() => setMegaOpen(false)}
                          >
                            {content}
                          </Link>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>

              <div className="nav-mega-foot">
                <button
                  type="button"
                  className="nav-mega-ad"
                  onClick={() => {
                    setMegaOpen(false);
                    setShowDeals(true);
                  }}
                >
                  优惠链接 →
                </button>
                <span>
                  <kbd>esc</kbd> 关闭
                </span>
              </div>
            </div>
          </div>
        )}
      </nav>

      {megaOpen && (
        <div
          className="nav-mega-veil"
          onClick={() => setMegaOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ---- 移动端抽屉 ---- */}
      {menuOpen && (
        <div
          className="nav-drawer-overlay"
          onClick={() => setMenuOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="工具导航"
        >
          <div
            className="nav-drawer"
            id="nav-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="nav-drawer-head">
              <span className="nav-drawer-title">工具导航</span>
              <button
                type="button"
                className="nav-drawer-close"
                onClick={() => setMenuOpen(false)}
                aria-label="关闭菜单"
                autoFocus
              >
                <CloseIcon />
              </button>
            </div>

            <nav className="nav-drawer-list">
              {MEGA_CATEGORIES.map((cat) => (
                <div className="nav-drawer-group" key={cat.id}>
                  <h4>
                    <span>
                      {cat.num} {cat.title}
                    </span>
                    <em>{cat.en}</em>
                  </h4>
                  {cat.tools.map(renderDrawerItem)}
                </div>
              ))}
            </nav>

            <div className="nav-drawer-actions">
              <button
                type="button"
                className="nav-drawer-action"
                onClick={() => {
                  setMenuOpen(false);
                  setShowDeals(true);
                }}
              >
                优惠链接
              </button>
            </div>

            <p className="nav-drawer-note">全部免费 · 无需注册 · 浏览器直接跑</p>
          </div>
        </div>
      )}

      {/* ---- 优惠链接（米白纸面版，2026-11-17 桌面终稿同源） ---- */}
      {showDeals && (
        <div
          className="navbar-contact-overlay"
          onClick={() => setShowDeals(false)}
          role="dialog"
          aria-modal="true"
          aria-label="优惠链接"
        >
          <div className="dl-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="dl-close"
              onClick={() => setShowDeals(false)}
              aria-label="关闭"
            >
              <CloseIcon />
            </button>
            <div className="dl-eyebrow">BANSOLVER · DEALS</div>
            <h2 className="dl-title">优惠链接</h2>

            <a
              className="dl-deal"
              href="https://gtowizard.com/p/SMARTPOKER"
              target="_blank"
              rel="noopener noreferrer sponsored"
            >
              <div className="dl-deal-top">
                <span className="dl-no">优惠 01</span>
                <span className="dl-name">GTO Wizard</span>
                <span className="dl-desc">六周年大促，全场免费7天，三年Elite版本仅需半价！</span>
                <span className="dl-lead" />
                <span className="dl-off">−10%</span>
              </div>
              <div className="dl-deal-body">
                <p className="dl-sub">通过本站链接注册订阅，自动享受 9 折优惠。</p>
                <span className="dl-spacer" />
                <span className="dl-go">
                  前往官网<span className="dl-go-ar">↗</span>
                </span>
              </div>
            </a>

            <div className="dl-deal">
              <div className="dl-deal-top">
                <span className="dl-no">优惠 02</span>
                <span className="dl-name">董哥 · 数据软件</span>
                <span className="dl-desc">国内最专业的德扑数据软件商</span>
                <span className="dl-lead" />
              </div>
              <div className="dl-deal-body">
                <div>
                  <p className="dl-sub">H2N 安装与教学、PMA 插件、Data 插件等一应俱全，售后靠谱包教包会</p>
                  <div className="dl-chips">
                    <span className="dl-chip">Hand2Note</span>
                    <span className="dl-chip">PMA 插件</span>
                    <span className="dl-chip">Data 插件</span>
                    <span className="dl-chip">等更多</span>
                  </div>
                </div>
                <span className="dl-spacer" />
                <div className="dl-wxbox">
                  <div className="dl-wxl">加微信咨询</div>
                  <div className="dl-wx">
                    huangdongnb
                    <button
                      type="button"
                      className={`dl-copy${wxCopied ? " dl-copy--ok" : ""}`}
                      onClick={copyWx}
                    >
                      {wxCopied ? "已复制 ✓" : "复制"}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="dl-vac">
              <span>这里还可以放你的优惠</span>
              <span className="dl-lead" />
              <a href="#" onClick={(e) => e.preventDefault()}>
                广告位招租 · 微信 muston549
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ---- 翻后Solver 介绍 ---- */}
      {showSolver && (
        <div
          className="navbar-solver-overlay"
          onClick={() => setShowSolver(false)}
          role="dialog"
          aria-modal="true"
          aria-label="翻后Solver 介绍"
        >
          <div
            className="navbar-solver-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="navbar-solver-top">
              <div className="navbar-solver-kicker">翻前Solver</div>
              <button
                type="button"
                className="navbar-solver-close"
                onClick={() => setShowSolver(false)}
                aria-label="关闭"
              >
                <CloseIcon />
              </button>
            </div>
            <div className="navbar-solver-intro">
              <p className="navbar-solver-intro-hello">你好！我是千算Poker梅小板！</p>
              <p>本站将持续帮大家寻找最好用的、最便宜的翻后求解器。</p>
              <p>目前我们找到两款免费测试中，大家可以试试哪个更合口味</p>
            </div>

            <div className="navbar-solver-grid">
              {/* ---- 左栏：GTO Fisher ---- */}
              <div className="navbar-solver-col">
                <h2 className="navbar-solver-title">GTO Fisher</h2>
                <p className="navbar-solver-lead">
                  国内团队最新开发的Solver
                  <br />
                  同样基于神经网络，额外搭载了可对话的AI agent
                  <br />
                  目前功能碾压其他国产软件，即将追平GTOWizard
                  <br />
                  未来收费档位很有可能压到其他软件的25%
                  <br />
                  目前免费公测中，预计持续两个月，白嫖起来先
                </p>
                <button
                  type="button"
                  className="navbar-solver-go"
                  disabled={!SOLVER2_URL}
                  onClick={() => {
                    if (!SOLVER2_URL) return;
                    window.open(SOLVER2_URL, "_blank", "noopener,noreferrer");
                    setShowSolver(false);
                  }}
                >
                  前往 GTO Fisher ↗
                </button>
              </div>

              {/* ---- 右栏：ZenoSolver ---- */}
              <div className="navbar-solver-col navbar-solver-col--alt">
                <h2 className="navbar-solver-title">ZenoSolver</h2>
                <p className="navbar-solver-lead">
                  基于神经网络的求解器
                  <br />
                  作者是全球第一个求解器开发者Oleg Ostroumov
                  <br />
                  *可惜预计收费档位是99/刀，即将被本站淘汰
                  <br />
                  目前依旧免费beta测试，大家可以抓紧时间白嫖
                </p>
                <button type="button" className="navbar-solver-go" onClick={onSolverGo}>
                  前往 Zeno Solver ↗
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

