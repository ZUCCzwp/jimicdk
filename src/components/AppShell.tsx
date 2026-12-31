import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  CaretDown,
  Key,
  List,
  ListChecks,
  MagnifyingGlass,
  Megaphone,
  Moon,
  Prohibit,
  Question,
  ShoppingCart,
  SignIn,
  SignOut,
  Snowflake,
  Storefront,
  Sun,
  Translate,
  User,
  UserCircleCheck,
} from "@phosphor-icons/react";
import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import {
  ChristmasGarland,
  ChristmasHolly,
  ChristmasPromoBar,
  ChristmasSantaHat,
  ChristmasSnowfall,
} from "@/components/ChristmasDecor";
import { AnimatedOutlet } from "@/components/AnimatedOutlet";
import { NewbieWelcome } from "@/components/NewbieWelcome";
import { QueueStatusChip } from "@/components/QueueStatusChip";
import { SiteNotices, hasSiteNotices } from "@/components/SiteNotices";
import { Button, Surface } from "@heroui/react";
import { useAnnouncement } from "@/hooks/useApi";
import { useNotifications } from "@/hooks/useApi";
import { useOnboarding } from "@/hooks/useOnboarding";
import { useUser } from "@/hooks/useUser";
import { useI18n } from "@/i18n";
import type { MsgKey } from "@/i18n/messages";
import {
  cartCount,
  getCart,
  getChristmasDecor,
  getTheme,
  onCartChange,
  setChristmasDecor,
  setTheme,
  type Theme,
} from "@/lib/storage";
import FooterSocialLinks from "@/components/FooterSocialLinks";

type NavItem = { to: string; id: string; label: MsgKey; icon: ComponentType<{ size: number; weight: "bold" }> };

const nav: NavItem[] = [
  { to: "/shop", id: "shop", label: "nav.shop", icon: Storefront },
  { to: "/lookup", id: "lookup", label: "nav.lookup", icon: MagnifyingGlass },
  { to: "/redeem", id: "redeem", label: "nav.redeem", icon: Key },
  { to: "/orders", id: "orders", label: "nav.orders", icon: ListChecks },
  { to: "/cancel", id: "cancel", label: "nav.cancel", icon: Prohibit },
  { to: "/subscription", id: "sub", label: "nav.sub", icon: UserCircleCheck },
  { to: "/faq", id: "faq", label: "nav.faq", icon: Question },
];

function itemActive(item: NavItem, pathname: string) {
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

function navButtonClass(active: boolean) {
  return `button text-base ${active ? "button--secondary" : "button--ghost"}`;
}

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const announcement = useAnnouncement();
  const notifications = useNotifications();
  const { user, logout } = useUser();
  const { readyForNotices } = useOnboarding();
  const { locale, setLocale, t } = useI18n();
  const [theme, setThemeState] = useState<Theme>(() => getTheme());
  const [xmasOn, setXmasOn] = useState<boolean>(() => getChristmasDecor());
  const [cartQty, setCartQty] = useState(() => cartCount());
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [noticesOpen, setNoticesOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const noticesAvailable = hasSiteNotices(announcement, notifications);
  const onNoticesOpenChange = useCallback((next: boolean) => setNoticesOpen(next), []);

  useEffect(() => {
    setTheme(theme);
  }, [theme]);

  useEffect(() => {
    setChristmasDecor(xmasOn);
  }, [xmasOn]);

  useEffect(() => onCartChange(() => setCartQty(cartCount(getCart()))), []);

  useEffect(() => {
    setMenuOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen && !userMenuOpen) return;
    function onPointer(event: PointerEvent) {
      const target = event.target as Node;
      if (menuOpen && !menuRef.current?.contains(target)) setMenuOpen(false);
      if (userMenuOpen && !userMenuRef.current?.contains(target)) setUserMenuOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [menuOpen, userMenuOpen]);

  function openNotices() {
    setMenuOpen(false);
    setNoticesOpen(true);
  }

  return (
    <div className="flex min-h-[100dvh] flex-col overflow-x-clip text-foreground">
      {xmasOn ? <ChristmasSnowfall /> : null}
      <header className="app-header">
        <ChristmasPromoBar />
        <div className="app-header-inner flex h-16 w-full items-center justify-between gap-2 px-3 sm:h-20 sm:px-8 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-4">
          <NavLink className="group flex shrink-0 items-center gap-2 justify-self-start text-foreground sm:gap-2.5" to="/">
            <span className="relative inline-flex shrink-0">
              <BrandLogo className="size-8 transition-transform group-hover:scale-110 sm:size-9" />
              {xmasOn ? <ChristmasSantaHat /> : null}
            </span>
            <span className="hidden text-lg font-semibold tracking-tight sm:inline">Viraltok CDK</span>
          </NavLink>

          <nav className="hidden items-center justify-center gap-1 lg:flex">
            {nav.map((item) => (
              <NavLink
                key={item.id}
                className={navButtonClass(itemActive(item, location.pathname))}
                end={item.to !== "/shop"}
                to={item.to}
              >
                <item.icon size={24} weight="bold" />
                {t(item.label)}
              </NavLink>
            ))}
            <button
              className={navButtonClass(noticesOpen)}
              type="button"
              onClick={openNotices}
            >
              <Megaphone size={24} weight="bold" />
              {t("nav.notices")}
              {noticesAvailable ? (
                <span className="ml-0.5 size-1.5 rounded-full bg-[color:var(--accent)]" aria-hidden />
              ) : null}
            </button>
          </nav>

          <div className="flex shrink-0 items-center justify-end justify-self-end gap-1 sm:gap-2">
            <div className="relative lg:hidden" ref={menuRef}>
              <button
                aria-label={t("nav.menu")}
                className={`${navButtonClass(menuOpen)} !px-2.5 sm:!px-4`}
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
              >
                <List size={22} weight="bold" />
                <span className="hidden sm:inline">{t("nav.menu")}</span>
              </button>
              {menuOpen && (
                <Surface className="absolute right-0 top-[calc(100%+0.5rem)] z-30 min-w-52 max-w-[calc(100vw-1.5rem)] rounded-2xl p-2">
                  {nav.map((item) => (
                    <NavLink
                      key={item.id}
                      className={`${navButtonClass(itemActive(item, location.pathname))} w-full justify-start`}
                      end={item.to !== "/shop"}
                      to={item.to}
                    >
                      <item.icon size={22} weight="bold" />
                      {t(item.label)}
                    </NavLink>
                  ))}
                  <button
                    className={`${navButtonClass(noticesOpen)} w-full justify-start`}
                    type="button"
                    onClick={openNotices}
                  >
                    <Megaphone size={22} weight="bold" />
                    {t("nav.notices")}
                  </button>
                </Surface>
              )}
            </div>

            <QueueStatusChip />
            <NavLink
              aria-label={t("nav.cart")}
              className={`button relative shrink-0 !px-2.5 text-base sm:!px-4 ${location.pathname === "/cart" ? "button--secondary" : "button--ghost"}`}
              to="/cart"
            >
              <ShoppingCart size={22} weight="bold" />
              <span className="hidden md:inline">{t("nav.cart")}</span>
              {cartQty > 0 && (
                <span className="ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[color:var(--accent)] px-1 text-[11px] font-bold text-[color:var(--accent-foreground)]">
                  {cartQty > 99 ? "99+" : cartQty}
                </span>
              )}
            </NavLink>
            <Button
              aria-label={locale === "zh" ? t("lang.toEn") : t("lang.toZh")}
              className="shrink-0 !min-w-10 !px-2 sm:!px-4"
              size="lg"
              variant="ghost"
              onPress={() => setLocale(locale === "zh" ? "en" : "zh")}
            >
              <Translate size={20} weight="bold" />
              <span className="hidden md:inline">{locale === "zh" ? "EN" : "中"}</span>
            </Button>
            <Button
              isIconOnly
              aria-label={theme === "dark" ? t("theme.toLight") : t("theme.toDark")}
              className="shrink-0 !min-w-10"
              size="lg"
              variant="ghost"
              onPress={() => setThemeState(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <Sun size={22} weight="bold" /> : <Moon size={22} weight="bold" />}
            </Button>
            {user ? (
              <div className="relative shrink-0" ref={userMenuRef}>
                <button
                  aria-label={t("nav.account")}
                  className={`${navButtonClass(userMenuOpen || location.pathname.startsWith("/account"))} !px-2.5 sm:!px-4`}
                  type="button"
                  onClick={() => setUserMenuOpen((open) => !open)}
                >
                  <User size={22} weight="bold" />
                  <span className="hidden max-w-[10ch] truncate md:inline">
                    {user.display_name || user.username}
                  </span>
                  <CaretDown
                    className={`hidden transition-transform md:inline ${userMenuOpen ? "rotate-180" : ""}`}
                    size={16}
                    weight="bold"
                  />
                </button>
                {userMenuOpen && (
                  <Surface className="absolute right-0 top-[calc(100%+0.5rem)] z-30 min-w-44 max-w-[calc(100vw-1.5rem)] rounded-2xl p-2">
                    <NavLink
                      className={`${navButtonClass(location.pathname.startsWith("/account"))} w-full justify-start`}
                      to="/account"
                    >
                      <User size={22} weight="bold" />
                      {t("nav.account")}
                    </NavLink>
                    <button
                      className={`${navButtonClass(false)} w-full justify-start`}
                      type="button"
                      onClick={() => {
                        logout();
                        setUserMenuOpen(false);
                        navigate("/", { replace: true });
                      }}
                    >
                      <SignOut size={22} weight="bold" />
                      {t("account.logout")}
                    </button>
                  </Surface>
                )}
              </div>
            ) : (
              <NavLink
                aria-label={t("nav.login")}
                className={`button shrink-0 !px-2.5 text-base sm:!px-4 ${location.pathname.startsWith("/login") ? "button--secondary" : "button--ghost"}`}
                to="/login"
              >
                <SignIn size={22} weight="bold" />
                <span className="hidden md:inline">{t("nav.login")}</span>
              </NavLink>
            )}
          </div>
        </div>
        {xmasOn ? <ChristmasGarland /> : null}
      </header>

      <NewbieWelcome />
      <SiteNotices
        announcement={announcement}
        notifications={notifications}
        autoPrompt={readyForNotices}
        open={noticesOpen}
        onOpenChange={onNoticesOpenChange}
      />

      <main
        className={
          location.pathname === "/login"
            ? "w-full flex-1"
            : "mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-8 sm:py-10 md:py-16"
        }
      >
        <AnimatedOutlet />
      </main>
      <footer className={`app-footer ${location.pathname === "/login" ? "mt-0" : "mt-8"}`}>
        <div className="app-footer-inner relative mx-auto w-full max-w-6xl overflow-hidden px-5 py-10 text-sm sm:px-8 sm:py-14">
          <div className="relative">
            <p aria-hidden="true" className="app-footer-watermark">
              VIRALTOK CDK
            </p>
            <div className="relative z-10 grid grid-cols-2 gap-8 sm:gap-10 lg:grid-cols-6">
            <div className="col-span-2">
              <div className="flex items-center gap-2.5">
                <BrandLogo className="size-9" />
                <span className="text-lg font-bold tracking-tight text-foreground">Viraltok CDK</span>
              </div>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
                {locale === "zh"
                  ? "游客可浏览并使用 Stripe 支付。支付成功后会立即发放卡密。"
                  : "Guests can browse and pay with Stripe. After payment, codes are issued immediately."}
              </p>
              <FooterSocialLinks />
            </div>

            <div>
              <h4 className="footer-column-title">SHOP</h4>
              <ul className="mt-3 space-y-2">
                <li>
                  <NavLink className="footer-link" to="/shop">
                    {t("nav.shop")}
                  </NavLink>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="footer-column-title">LOOKUP</h4>
              <ul className="mt-3 space-y-2">
                <li>
                  <NavLink className="footer-link" to="/lookup">
                    {t("nav.lookup")}
                  </NavLink>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="footer-column-title">INFO</h4>
              <ul className="mt-3 space-y-2">
                <li>
                  <NavLink className="footer-link" to="/guide">
                    {t("nav.guide")}
                  </NavLink>
                </li>
                <li>
                  <NavLink className="footer-link" to="/faq">
                    {t("nav.faq")}
                  </NavLink>
                </li>
                <li>
                  <button className="footer-link" type="button" onClick={openNotices}>
                    {t("nav.notices")}
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="footer-column-title">ORDERS</h4>
              <ul className="mt-3 space-y-2">
                <li>
                  <NavLink className="footer-link" to="/orders">
                    {t("nav.orders")}
                  </NavLink>
                </li>
                <li>
                  <NavLink className="footer-link" to="/cancel">
                    {t("nav.cancel")}
                  </NavLink>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="footer-column-title">ACCOUNT</h4>
              <ul className="mt-3 space-y-2">
                <li>
                  <NavLink className="footer-link" to="/subscription">
                    {t("nav.sub")}
                  </NavLink>
                </li>
                <li>
                  <NavLink className="footer-link" to="/account">
                    {t("nav.account")}
                  </NavLink>
                </li>
              </ul>
            </div>
            </div>
          </div>

          <div className="relative z-10 mt-12 flex flex-col items-center justify-between gap-4 border-t border-border/70 pt-8 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
              <p className="text-sm text-muted">
                © {new Date().getFullYear()} Viraltok CDK. All rights reserved.
              </p>
              {xmasOn ? (
                <span className="xmas-badge">
                  <ChristmasHolly className="h-3.5 w-auto" />
                  <span>{t("xmas.greeting")}</span>
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              <button
                className={`footer-toggle-btn ${xmasOn ? "footer-toggle-btn--xmas-active" : ""}`}
                type="button"
                aria-label={xmasOn ? t("xmas.hide") : t("xmas.show")}
                aria-pressed={xmasOn}
                title={xmasOn ? t("xmas.hide") : t("xmas.show")}
                onClick={() => setXmasOn((prev) => !prev)}
              >
                <Snowflake size={18} weight={xmasOn ? "fill" : "bold"} />
              </button>
              <button
                className="footer-toggle-btn"
                type="button"
                aria-label={theme === "dark" ? t("theme.toLight") : t("theme.toDark")}
                onClick={() => setThemeState(theme === "dark" ? "light" : "dark")}
              >
                {theme === "dark" ? <Sun size={18} weight="bold" /> : <Moon size={18} weight="bold" />}
              </button>
              <button
                className="footer-toggle-btn footer-toggle-btn--lang"
                type="button"
                aria-label={locale === "zh" ? t("lang.toEn") : t("lang.toZh")}
                onClick={() => setLocale(locale === "zh" ? "en" : "zh")}
              >
                <Translate size={18} weight="bold" />
                <span className="ml-1">{locale === "zh" ? "中文" : "EN"}</span>
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
