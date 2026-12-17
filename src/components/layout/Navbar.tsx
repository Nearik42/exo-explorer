"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Globe, Orbit, Menu, X, Images, Heart, Database, Dna, ChevronDown,
  BookOpen, FlaskConical, Telescope, Trophy, LayoutDashboard, Home, Brain,
  Crosshair, Map, Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useFavorites } from "@/lib/useFavorites";

interface DropdownItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface NavDropdownProps {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  items: DropdownItem[];
  isActive: boolean;
  pathname: string;
  favCount?: number;
}

function NavDropdown({ label, icon: Icon, items, isActive, pathname }: NavDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div ref={ref} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        className={cn(
          "relative flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200",
          isActive
            ? "text-space-cyan"
            : "text-space-text-dim hover:text-space-text hover:bg-space-surface-light/50"
        )}
        onClick={() => setOpen(!open)}
      >
        {isActive && (
          <motion.div
            layoutId="navbar-active"
            className="absolute inset-0 bg-space-accent/15 rounded-lg"
            transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
          />
        )}
        <span className="relative z-10 flex items-center gap-2">
          <Icon className="h-4 w-4" />
          {label}
          <ChevronDown className={cn("h-3 w-3 transition-transform", open && "rotate-180")} />
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-0 mt-1 w-52 rounded-lg border border-space-border bg-space-bg/95 backdrop-blur-xl shadow-xl overflow-hidden z-50"
          >
            {items.map((item) => {
              const itemActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 text-sm font-medium transition-all",
                    itemActive
                      ? "bg-space-accent/15 text-space-cyan"
                      : "text-space-text-dim hover:text-space-text hover:bg-space-surface-light/50"
                  )}
                >
                  <item.icon className={cn("h-4 w-4", item.badge && item.badge > 0 ? "fill-current text-red-400" : "")} />
                  {item.label}
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="ml-auto text-[10px] font-mono bg-red-400/20 text-red-400 px-1.5 py-0.5 rounded-full leading-none">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const EXOATLAS_ITEMS: DropdownItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/map", label: "Star Map", icon: Map },
  { href: "/universe", label: "Universe Scale", icon: Sparkles },
  { href: "/explorer", label: "Database", icon: Database },
  { href: "/rankings", label: "Rankings", icon: Trophy },
  { href: "/favorites", label: "Favorites", icon: Heart },
];

const EXOLIFE_ITEMS: DropdownItem[] = [
  { href: "/life", label: "Overview", icon: Dna },
  { href: "/life/learn", label: "Learn", icon: BookOpen },
  { href: "/life/design-your-alien", label: "Design Alien", icon: FlaskConical },
  { href: "/life/gallery", label: "Gallery", icon: Images },
];

const EXOHUNTER_ITEMS: DropdownItem[] = [
  { href: "/exohunter/ml", label: "ML Hunter", icon: Brain },
  { href: "/exohunter/gooper1", label: "Gooper-1", icon: Sparkles },
  { href: "/exohunter/toi-scout", label: "TOI Scout", icon: Telescope },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { count: favCount } = useFavorites();

  const isHome = pathname === "/";
  const isExoExplorer = ["/dashboard", "/explorer", "/rankings", "/favorites", "/planet", "/star", "/map", "/universe"].some(p => pathname.startsWith(p));
  const isExolife = pathname.startsWith("/life");
  const isExoHunter = pathname.startsWith("/exohunter");

  // Add badge to favorites
  const exoAtlasItems = EXOATLAS_ITEMS.map(item =>
    item.href === "/favorites" ? { ...item, badge: favCount } : item
  );

  return (
    <nav className="sticky top-0 z-50 border-b border-space-border bg-space-bg/80 backdrop-blur-xl">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative">
              <Orbit className="h-8 w-8 text-space-cyan" />
              <div className="absolute inset-0 h-8 w-8 rounded-full bg-space-cyan/20 blur-md group-hover:bg-space-cyan/30 transition-colors" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-space-accent to-space-cyan bg-clip-text text-transparent">
              ExoExplorer
            </span>
          </Link>

          {/* Desktop nav — 3 dropdowns: ExoExplorer, ExoLife, ExoHunter */}
          <div className="hidden md:flex items-center gap-1">
            <NavDropdown
              label="ExoExplorer"
              icon={Orbit}
              items={exoAtlasItems}
              isActive={isExoExplorer && !isExoHunter}
              pathname={pathname}
            />

            <NavDropdown
              label="ExoLife"
              icon={Dna}
              items={EXOLIFE_ITEMS}
              isActive={isExolife}
              pathname={pathname}
            />

            <NavDropdown
              label="ExoHunter"
              icon={Crosshair}
              items={EXOHUNTER_ITEMS}
              isActive={isExoHunter}
              pathname={pathname}
            />
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 text-space-text-dim hover:text-space-text transition-colors"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden border-t border-space-border bg-space-bg/95 backdrop-blur-xl overflow-hidden"
          >
            <div className="px-4 py-3 space-y-1">
              {/* ExoExplorer section */}
              <div>
                <p className="px-4 py-1 text-xs font-semibold text-space-text-dim uppercase tracking-wider">ExoExplorer</p>
                {exoAtlasItems.map((item) => {
                  const itemActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all pl-8",
                        itemActive ? "bg-space-accent/15 text-space-cyan" : "text-space-text-dim hover:text-space-text hover:bg-space-surface-light/50"
                      )}
                    >
                      <item.icon className={cn("h-5 w-5", item.badge && item.badge > 0 ? "fill-current text-red-400" : "")} />
                      {item.label}
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="ml-auto text-[10px] font-mono bg-red-400/20 text-red-400 px-1.5 py-0.5 rounded-full leading-none">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>

              {/* ExoLife section */}
              <div className="pt-2 border-t border-space-border/50 mt-2">
                <p className="px-4 py-1 text-xs font-semibold text-space-text-dim uppercase tracking-wider">ExoLife</p>
                {EXOLIFE_ITEMS.map((item) => {
                  const itemActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all pl-8",
                        itemActive ? "bg-space-accent/15 text-space-cyan" : "text-space-text-dim hover:text-space-text hover:bg-space-surface-light/50"
                      )}
                    >
                      <item.icon className="h-5 w-5" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>

              {/* ExoHunter section */}
              <div className="pt-2 border-t border-space-border/50 mt-2">
                <p className="px-4 py-1 text-xs font-semibold text-space-text-dim uppercase tracking-wider">ExoHunter</p>
                {EXOHUNTER_ITEMS.map((item) => {
                  const itemActive = pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all pl-8",
                        itemActive ? "bg-space-accent/15 text-space-cyan" : "text-space-text-dim hover:text-space-text hover:bg-space-surface-light/50"
                      )}
                    >
                      <item.icon className="h-5 w-5" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
