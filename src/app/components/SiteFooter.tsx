"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ToolGlyph from "./ToolGlyph";
import { NAV_TOOLS } from "./tools";
import { langSwitch } from "./langSwitch";

/** 工具页统一页脚：品牌 + 工具索引 + 语言切换 + 回工具台。 */
export default function SiteFooter({ note }: { note?: string }) {
  const pathname = usePathname() || "";
  const lang = langSwitch(pathname);
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-top">
          <Link href="/" className="site-footer-brand">
            <span className="navbar-mark" aria-hidden="true">
              <img src="/brand/qiansuan-mark.svg" alt="" />
            </span>
            <span className="site-footer-brand-text">
              <b>千算Poker免费工具站</b>
              <i>BanSolver.com</i>
            </span>
          </Link>

          <nav className="site-footer-nav" aria-label="工具索引">
            {NAV_TOOLS.map((t) => (
              <Link key={t.href} href={t.href}>
                <ToolGlyph name={t.glyph} />
                {t.title}
              </Link>
            ))}
            <Link href="/guide">攻略 · FAQ</Link>
            <Link href={lang.href} title={lang.toEn ? "Switch to English" : "切换到中文"}>
              {lang.toEn ? "English" : "中文"}
            </Link>
          </nav>
        </div>

        <p className="site-footer-disclaimer">
          {lang.toEn ? (
            <>
              本站为独立第三方工具，与任何品牌无隶属或合作关系；仅提供牌谱分析与训练功能，不提供投注、充值或代收付入口。
              <br />
              拒绝赌博：禁止利用本站组织赌博、担任代理、代充代付或拉人，违者封号并删除数据。
            </>
          ) : (
            <>
              Independent third-party tool. Not affiliated with any brand; analysis and training only — no betting, top-up or payment-processing entry.
              <br />
              No gambling: organizing gambling, acting as an agent, topping up accounts, or recruiting players through this site is prohibited; violations lead to account suspension and data deletion.
            </>
          )}
        </p>

        <div className="site-footer-bottom">
          <p>
            © {new Date().getFullYear()} BanSolver · 梅小板联系微信 muston549 欢迎提建议找bug
            {note ? ` · ${note}` : ""}
          </p>
          <Link href="/" className="site-footer-back">
            回到工具台 ↑
          </Link>
        </div>
      </div>
    </footer>
  );
}
