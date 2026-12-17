import Link from "next/link";
import { Github } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-space-border mt-16">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between text-sm">
        <div className="max-w-md space-y-1">
          <p className="text-space-text font-medium">ExoExplorer</p>
          <p className="text-space-text-dim">
            Exoplanet exploration, AI-generated alien life, and an open search
            for exoplanets in TESS data.
          </p>
          <p className="text-space-text-dim text-xs">
            Planet and star data: NASA Exoplanet Archive, Gaia DR3.
          </p>
        </div>

        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-space-text-dim">
          <Link href="/about" className="hover:text-space-text transition-colors">
            About
          </Link>
          <Link href="/imprint" className="hover:text-space-text transition-colors">
            Imprint
          </Link>
          <Link href="/privacy" className="hover:text-space-text transition-colors">
            Privacy
          </Link>
          <Link href="/about#licensing" className="hover:text-space-text transition-colors">
            Content License
          </Link>
          <a
            href="https://github.com/Nearik42/exo-explorer"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-space-text transition-colors"
          >
            <Github className="h-4 w-4" />
            GitHub
          </a>
        </nav>
      </div>

      <div className="border-t border-space-border/50">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-4 text-xs text-space-text-dim">
          <p>Code GPL-3.0-only · Generated content CC BY-NC 4.0</p>
          <p>Alien images and lore are artist&apos;s impressions, not scientific predictions.</p>
        </div>
      </div>
    </footer>
  );
}
