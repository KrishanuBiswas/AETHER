export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function formatRuntime(minutes: number): string {
  if (!minutes || minutes <= 0) return "Feature";
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function formatTimestamp(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const paddedSecs = secs.toString().padStart(2, "0");
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, "0")}:${paddedSecs}`;
  }
  return `${mins}:${paddedSecs}`;
}

export function formatMatchScore(rating: number): number {
  if (!Number.isFinite(rating) || rating <= 0) return 92;
  return Math.min(99, Math.max(68, Math.round(rating * 10 + 9)));
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (full.length !== 6) return `rgba(56, 189, 248, ${alpha})`;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return `rgba(56, 189, 248, ${alpha})`;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function pickAccentFromGenres(genreIds: number[]): {
  accentColor: string;
  secondaryAccent: string;
} {
  if (genreIds.includes(878) || genreIds.includes(10765)) {
    return { accentColor: "#38bdf8", secondaryAccent: "#6366f1" };
  }
  if (genreIds.includes(28) || genreIds.includes(10759)) {
    return { accentColor: "#f59e0b", secondaryAccent: "#ef4444" };
  }
  if (genreIds.includes(27) || genreIds.includes(53) || genreIds.includes(9648)) {
    return { accentColor: "#94a3b8", secondaryAccent: "#475569" };
  }
  if (genreIds.includes(16) || genreIds.includes(10751)) {
    return { accentColor: "#4ade80", secondaryAccent: "#22d3ee" };
  }
  if (genreIds.includes(10749) || genreIds.includes(18)) {
    return { accentColor: "#f43f5e", secondaryAccent: "#a78bfa" };
  }
  if (genreIds.includes(12) || genreIds.includes(14)) {
    return { accentColor: "#2dd4bf", secondaryAccent: "#3b82f6" };
  }
  return { accentColor: "#a78bfa", secondaryAccent: "#38bdf8" };
}
