import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description:
    "What ExoExplorer is, who built it, and how its code and generated content are licensed.",
};

export default function AboutPage() {
  return (
    <div className="max-w-2xl mx-auto py-12 space-y-12 text-space-text">
      <div>
        <h1 className="text-3xl font-bold mb-2">About ExoExplorer</h1>
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">What is ExoExplorer?</h2>
        <p className="text-space-text-dim leading-relaxed">
          ExoExplorer is a full-stack project built around three ideas: explore real data, imagine
          responsibly, and hunt in the open. The <strong className="text-space-text">ExoAtlas</strong>{" "}
          side visualizes more than 6,000 confirmed exoplanets straight from the NASA Exoplanet
          Archive, with habitability scoring, JWST atmosphere data, and real TESS light curves —
          nothing here is simulated or invented.
        </p>
        <p className="text-space-text-dim leading-relaxed">
          The <strong className="text-space-text">ExoLife</strong> design studio lets you imagine
          alien life for any of those worlds, constrained by each planet&apos;s actual measured
          conditions. The AI-generated images and lore are speculative art, not scientific
          predictions — we label them that way everywhere they appear, on principle.
        </p>
        <p className="text-space-text-dim leading-relaxed">
          <strong className="text-space-text">ExoHunter</strong> is an open research lab. It
          publishes the results of an early ML prototype (Gooper-1) that searched TESS light curves
          for planet candidates, including where it disagrees with NASA&apos;s ExoMiner classifier.
          No planet has been confirmed; the current state of the search is documented in{" "}
          <a
            href="https://github.com/Nearik42/exoplanet-search-tess"
            className="text-space-cyan hover:underline"
          >
            exoplanet-search-tess
          </a>
          .
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Who&apos;s behind it</h2>
        <p className="text-space-text-dim leading-relaxed">
          ExoExplorer is a side project by Erik Waldenmaier in Berlin. I design, build and run AI
          automation for day-to-day operations; this site is where I build software with AI coding
          agents on a subject I care about. I set the direction and acceptance criteria and review
          the changes, the agents write the code. The source is on{" "}
          <a
            href="https://github.com/Nearik42/exo-explorer"
            className="text-space-cyan hover:underline"
          >
            GitHub
          </a>
          .
        </p>
      </section>

      <section id="licensing" className="space-y-4 scroll-mt-20">
        <h2 className="text-xl font-semibold">Licensing</h2>
        <p className="text-space-text-dim leading-relaxed">
          ExoExplorer uses a dual license: the application{" "}
          <strong className="text-space-text">code</strong> is licensed under{" "}
          <a
            href="https://github.com/Nearik42/exo-explorer/blob/main/LICENSE"
            className="text-space-cyan hover:underline"
          >
            GPL-3.0-only
          </a>
          . AI-generated <strong className="text-space-text">content</strong> — alien images, lore
          texts, and exported alien/planet cards — is licensed separately under{" "}
          <a
            href="https://github.com/Nearik42/exo-explorer/blob/main/CONTENT-LICENSE.md"
            className="text-space-cyan hover:underline"
          >
            CC BY-NC 4.0
          </a>
          , so it can be shared and remixed non-commercially with attribution, but not sold.
          External code contributions are accepted under the CLA in{" "}
          <a
            href="https://github.com/Nearik42/exo-explorer/blob/main/CONTRIBUTING.md"
            className="text-space-cyan hover:underline"
          >
            CONTRIBUTING.md
          </a>
          . The underlying NASA mission data itself remains public domain / subject to NASA&apos;s
          own usage policies.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Contact</h2>
        <p className="text-space-text-dim leading-relaxed">
          <a href="mailto:kontakt@erik-waldenmaier.de" className="text-space-cyan hover:underline">
            kontakt@erik-waldenmaier.de
          </a> ·{" "}
          <a href="https://erik-waldenmaier.de/" className="text-space-cyan hover:underline">
            erik-waldenmaier.de
          </a>
        </p>
        <p className="text-space-text-dim text-sm">
          For legal notices, see the{" "}
          <Link href="/imprint" className="text-space-cyan hover:underline">
            Imprint
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
