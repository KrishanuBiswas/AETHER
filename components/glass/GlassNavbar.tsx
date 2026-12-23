"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Bookmark, Compass, Film, Home, PlayCircle, Search, Sparkles, Tv } from "lucide-react";
import Link from "next/link";
import { InstallAppButton } from "@/components/InstallAppButton";
import { cn } from "@/lib/utils";

export type NavSection = "home" | "originals" | "movies" | "tv" | "mylist";

interface GlassNavbarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onOpenSearch: () => void;
  myListCount: number;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: typeof Home }> = [
  { id: "home", label: "Home", icon: Home },
  { id: "originals", label: "Originals", icon: Sparkles },
  { id: "movies", label: "Films", icon: Film },
  { id: "tv", label: "Series", icon: Tv },
  { id: "mylist", label: "My List", icon: Bookmark },
];

export function GlassNavbar({
  activeSection,
  onSelectSection,
  onOpenSearch,
  myListCount,
}: GlassNavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 30 }}
      className="pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center px-2.5 pt-3.5 sm:px-4 sm:pt-5"
    >
      <nav
        aria-label="Primary"
        className={cn(
          "pointer-events-auto relative flex max-w-full items-center gap-0.5 rounded-full border border-white/15 px-1.5 py-1.5 backdrop-blur-2xl transition-colors duration-300 sm:gap-1.5 sm:px-2.5",
          "shadow-[0_14px_42px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-1px_0_rgba(0,0,0,0.18)]",
          scrolled ? "bg-[#0a0d14]/55 border-white/20" : "bg-white/[0.08]"
        )}
        style={{
          WebkitBackdropFilter: "blur(28px) saturate(180%)",
          backdropFilter: "blur(28px) saturate(180%)",
        }}
      >
        {/* Brand mark */}
        <button
          type="button"
          onClick={() => onSelectSection("home")}
          className="group flex shrink-0 cursor-pointer items-center gap-2 rounded-full py-1 pl-1 pr-1 text-white transition-opacity hover:opacity-90 sm:py-1.5 sm:pl-2.5 sm:pr-3"
          aria-label="AETHER Home"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#06070a] shadow-[0_2px_12px_rgba(255,255,255,0.3)]">
            <PlayCircle className="h-4 w-4 fill-[#06070a] stroke-white" strokeWidth={2} />
          </span>
          <span className="hidden text-xs font-bold tracking-[0.22em] text-white sm:inline">
            AETHER
          </span>
        </button>

        <span className="hidden h-4 w-px bg-white/15 sm:block" aria-hidden="true" />

        {/* Nav Links */}
        <div className="no-scrollbar flex min-w-0 items-center gap-0.5 overflow-x-auto sm:gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                aria-label={item.label}
                className={cn(
                  "tv-focus relative flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-200 sm:px-3.5",
                  isActive ? "text-white" : "text-white/65 hover:text-white"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: "spring", stiffness: 460, damping: 34 }}
                    className="absolute inset-0 -z-10 rounded-full border border-white/20 bg-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]"
                  />
                )}
                <Icon className="h-4 w-4 sm:hidden" />
                <span className="hidden sm:inline">{item.label}</span>
                {item.id === "mylist" && myListCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-sky-400 px-1 text-[9px] font-bold text-[#06070a] sm:static sm:ml-0.5 sm:h-4 sm:min-w-4 sm:bg-white/20 sm:text-[10px] sm:font-semibold sm:text-white">
                    {myListCount}
                  </span>
                )}
              </button>
            );
          })}
          <Link
            href="/browse/"
            aria-label="Browse"
            className="tv-focus relative flex shrink-0 items-center justify-center gap-1.5 rounded-full px-2 py-1.5 text-xs font-medium whitespace-nowrap text-white/70 transition-colors duration-200 hover:text-white sm:px-3.5"
          >
            <Compass className="h-4 w-4 sm:hidden" />
            <span className="hidden sm:inline">Browse</span>
          </Link>
        </div>

        <span className="hidden h-4 w-px bg-white/15 sm:block" aria-hidden="true" />

        {/* Search Trigger */}
        <motion.button
          type="button"
          onClick={onOpenSearch}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.95 }}
          className="tv-focus flex shrink-0 cursor-pointer items-center gap-2 rounded-full border border-white/12 bg-white/[0.08] p-2 text-xs font-medium text-white/85 transition-colors hover:bg-white/[0.16] hover:text-white sm:py-1.5 sm:pl-3 sm:pr-2.5"
          aria-label="Open Spotlight Search (Ctrl+K or Cmd+K)"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Search</span>
          <kbd className="hidden rounded-md border border-white/15 bg-black/25 px-1.5 py-0.5 font-mono text-[10px] text-white/60 lg:inline">
            ⌘K
          </kbd>
        </motion.button>

        {/* PWA Install / Download Trigger */}
        <InstallAppButton />
      </nav>
    </motion.header>
  );
}
