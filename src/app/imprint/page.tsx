import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Imprint",
  description: "Legal notice (Impressum) for ExoExplorer.",
  robots: { index: false },
};

export default function ImprintPage() {
  return (
    <div className="max-w-2xl mx-auto py-12 space-y-8 text-space-text">
      <div>
        <h1 className="text-3xl font-bold mb-2">Imprint</h1>
      </div>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Angaben gemäß § 5 DDG</h2>
        <p className="text-space-text-dim leading-relaxed">
          Erik Waldenmaier
          <br />
          c/o GAM
          <br />
          Pappelallee 64
          <br />
          10437 Berlin
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Kontakt</h2>
        <p className="text-space-text-dim leading-relaxed">
          E-Mail:{" "}
          <a href="mailto:kontakt@erik-waldenmaier.de" className="text-space-cyan hover:underline">
            kontakt@erik-waldenmaier.de
          </a>
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
        <p className="text-space-text-dim leading-relaxed">
          Erik Waldenmaier
          <br />
          (Anschrift wie oben)
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Haftungsausschluss</h2>

        <h3 className="text-base font-semibold text-space-text-dim">Haftung für Inhalte</h3>
        <p className="text-space-text-dim text-sm leading-relaxed">
          Als Diensteanbieter sind wir gemäß § 7 Abs. 1 DDG für eigene Inhalte auf diesen Seiten
          nach den allgemeinen Gesetzen verantwortlich. Nach §§ 8 bis 10 DDG sind wir als
          Diensteanbieter jedoch nicht verpflichtet, übermittelte oder gespeicherte fremde
          Informationen zu überwachen oder nach Umständen zu forschen, die auf eine rechtswidrige
          Tätigkeit hinweisen. Verpflichtungen zur Entfernung oder Sperrung der Nutzung von
          Informationen nach den allgemeinen Gesetzen bleiben hiervon unberührt.
        </p>

        <h3 className="text-base font-semibold text-space-text-dim">Haftung für Links</h3>
        <p className="text-space-text-dim text-sm leading-relaxed">
          Unser Angebot enthält Links zu externen Webseiten Dritter (z. B. NASA Exoplanet Archive,
          GitHub), auf deren Inhalte wir keinen Einfluss haben. Für diese fremden Inhalte können
          wir daher keine Gewähr übernehmen. Für die Inhalte der verlinkten Seiten ist stets der
          jeweilige Anbieter oder Betreiber der Seiten verantwortlich.
        </p>

        <h3 className="text-base font-semibold text-space-text-dim">Urheberrecht</h3>
        <p className="text-space-text-dim text-sm leading-relaxed">
          Der Quellcode dieser Website steht unter GPL-3.0-only zur Verfügung (siehe{" "}
          <a
            href="https://github.com/Nearik42/exo-explorer/blob/main/LICENSE"
            className="text-space-cyan hover:underline"
          >
            LICENSE
          </a>
          ). KI-generierte Inhalte (Alien-Bilder, Lore-Texte, exportierte Karten) stehen unter
          CC BY-NC 4.0 (siehe{" "}
          <a
            href="https://github.com/Nearik42/exo-explorer/blob/main/CONTENT-LICENSE.md"
            className="text-space-cyan hover:underline"
          >
            CONTENT-LICENSE.md
          </a>
          ). Zugrundeliegende NASA-Missionsdaten unterliegen den Nutzungsbedingungen der NASA.
        </p>
      </section>
    </div>
  );
}
