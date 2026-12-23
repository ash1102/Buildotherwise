import React, { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Compass, BookOpen, ClipboardList, LogOut, Map as MapIcon, Menu, MoreHorizontal, PenLine, Settings as SettingsIcon, X } from "lucide-react";
import { useJournalContext } from "@/components/journal/JournalContext";
import { useAuth } from "@/lib/AuthContext";
import { resumePath } from "@/lib/tabs";

const LINKS = [
  { to: "/", label: "Discovery", end: true },
  { to: "/workbook", label: "Workbook" },
  { to: "/journal", label: "Journal" },
  { to: "/map", label: "Life Map" },
  { to: "/discovery-map", label: "Discovery Map" },
  { to: "/record", label: "Discovery Record" },
  { to: "/my-records", label: "My Records" },
  { to: "/program-library", label: "Library" },
  { to: "/tribe-threads", label: "Tribe Threads" },
  { to: "/aspects", label: "Aspects" },
  { to: "/about", label: "About" },
  { to: "/mission", label: "Mission" },
  { to: "/programs", label: "Programs" },
  { to: "/get-involved", label: "Get involved" },
  { to: "/contact", label: "Contact" },
];

/** What someone can reach before logging in: the welcome, Getting Started, and the pages about the program and Build Otherwise. */
const PUBLIC_LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/getting-started", label: "Getting Started" },
  { to: "/about", label: "About" },
  { to: "/mission", label: "Mission" },
  { to: "/programs", label: "Programs" },
  { to: "/get-involved", label: "Get involved" },
  { to: "/contact", label: "Contact" },
];

/** Bottom tab bar on screens below 1024px, signed-in only. Each entry points at an existing route. */
const TAB_LINKS = [
  { to: "/", label: "Discovery", icon: Compass, prefixes: ["/"] },
  { to: "/workbook", label: "Workbook", icon: BookOpen, prefixes: ["/workbook", "/module", "/lesson", "/getting-started"] },
  { to: "/journal", label: "Journal", icon: PenLine, prefixes: ["/journal"] },
  { to: "/map", label: "Life Map", icon: MapIcon, prefixes: ["/map"] },
  { to: "/record", label: "Records", icon: ClipboardList, prefixes: ["/record", "/my-records"] },
];

const linkClass = ({ isActive }) =>
  `rounded-md px-3 py-2 text-[15px] transition ${
    isActive ? "bg-secondary font-semibold text-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
  }`;

/** The compact sticky header. Destinations collapse into a menu before they can run off the screen. */
export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { openPanel } = useJournalContext();
  const { isAuthenticated, user, logout } = useAuth();
  const { pathname, search } = useLocation();
  const links = isAuthenticated ? LINKS.filter(link => ["/program-library","/tribe-threads","/discovery-map","/my-records"].includes(link.to)) : PUBLIC_LINKS;

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname, search]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <>
    <header className="no-print sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        <Link to="/" aria-label="Entrepalooza home" onClick={() => { setMenuOpen(false); window.dispatchEvent(new CustomEvent("entrepalooza:companion",{detail:{intent:"close"}})); if(pathname==="/"&&!search) window.scrollTo({top:0,behavior:"smooth"}); }} className="flex shrink-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-[13px] font-semibold text-primary-foreground"
          >
            E
          </span>
          <span className="min-w-0">
            <span className="block whitespace-nowrap text-[16px] font-semibold leading-tight text-foreground">Entrepalooza</span>
            <span className="hidden text-[12px] leading-tight text-muted-faint sm:block">Build Otherwise</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden min-w-0 items-center gap-x-1 xl:flex">
          {(isAuthenticated ? ["/", "/workbook", "/journal", "/map", "/record"].map(to => LINKS.find(link => link.to === to)) : PUBLIC_LINKS.slice(0, 5))
            .map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} onClick={()=>{if(link.to==="/"){window.dispatchEvent(new CustomEvent("entrepalooza:companion",{detail:{intent:"close"}}));if(pathname==="/"&&!search)window.scrollTo({top:0,behavior:"smooth"});}}} className={linkClass}>
                {link.label}
              </NavLink>
            ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {isAuthenticated ? (
            <>
              {user?.role === "admin" ? (
                <Link
                  to="/preview"
                  className="hidden rounded-md px-2 py-2 text-[14px] font-medium text-accent-ink transition hover:bg-secondary 2xl:inline-flex"
                >
                  Preview
                </Link>
              ) : null}
              <button
                type="button"
                id="journal-trigger"
                onClick={openPanel}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-[14px] font-medium text-primary-foreground transition hover:bg-primary/90"
              >
                <PenLine className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Add a note</span>
                <span className="sm:hidden">Note</span>
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center rounded-md bg-primary px-3 py-2 text-[14px] font-medium text-primary-foreground transition hover:bg-primary/90"
            >
              Log in
            </Link>
          )}
          {isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={() => setMenuOpen((value) => !value)}
                aria-expanded={menuOpen}
                aria-controls="site-menu"
                className="inline-flex items-center gap-1 rounded-md border border-input bg-card px-2.5 py-2 text-[14px] font-medium text-foreground transition hover:bg-secondary xl:hidden"
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                <span>More</span>
              </button>
            </>
          ) : null}
          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            aria-label={menuOpen ? "Close the menu" : "Open the menu"}
            className={`inline-flex items-center justify-center rounded-md border border-input bg-card p-2 text-foreground transition hover:bg-secondary ${
              isAuthenticated ? "hidden xl:inline-flex" : "xl:hidden"
            }`}
          >
            {menuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav
          id="site-menu"
          aria-label={isAuthenticated ? "More tools" : "Main"}
          className={`max-h-[70vh] overflow-y-auto border-t border-border bg-card px-4 py-2 sm:px-6 ${
            isAuthenticated ? "" : "xl:hidden"
          }`}
        >
          <ul className="mx-auto grid max-w-6xl gap-0.5 py-1 sm:grid-cols-2">
            {links.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} end={link.end} className={({ isActive }) => `block ${linkClass({ isActive })}`}>
                  {link.label}
                </NavLink>
              </li>
            ))}
            {isAuthenticated ? (
              <>
                {user?.role === "admin" ? (
                  <li className="mt-1 border-t border-border pt-1 2xl:hidden">
                    <NavLink to="/preview" className={({ isActive }) => `block ${linkClass({ isActive })}`}>
                      Preview
                    </NavLink>
                  </li>
                ) : null}
                <li className="mt-1 border-t border-border pt-1">
                  <NavLink to="/settings" className={({ isActive }) => `flex items-center gap-2 ${linkClass({ isActive })}`}>
                    <SettingsIcon className="h-4 w-4" aria-hidden="true" />
                    Settings
                  </NavLink>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={async () => {
                      await logout(false);
                      window.location.href = "/";
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-[15px] text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Log out
                  </button>
                </li>
              </>
            ) : null}
          </ul>
        </nav>
      ) : null}
    </header>

      {isAuthenticated ? (
        <nav
          aria-label="Main tabs"
          className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur xl:hidden"
        >
          <ul className="mx-auto grid max-w-md grid-cols-5 pt-1 pb-[env(safe-area-inset-bottom)] pl-[calc(0.5rem+env(safe-area-inset-left))] pr-[calc(0.5rem+env(safe-area-inset-right))]">
            {TAB_LINKS.map(({ to, label, icon: Icon, prefixes }) => {
              // Nested pages (a module, a lesson, a record) keep their parent tab highlighted.
              const active = prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
              return (
                <li key={to}>
                  <Link
                    to={to === "/" || to === "/record" ? to : active ? to : resumePath(to)}
                    replace
                    aria-current={active ? "page" : undefined}
                    onClick={() => {
                      // Tapping the tab you are already on returns it to the top, as native tab bars do.
                      if(to==="/")window.dispatchEvent(new CustomEvent("entrepalooza:companion",{detail:{intent:"close"}}));
                      if (active) window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={`flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-md text-[12px] transition ${
                      active ? "font-semibold text-primary" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </>
  );
}