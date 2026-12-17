import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Datenschutzerklärung für ExoExplorer.",
  robots: { index: false },
};

export default function PrivacyPage() {
  return (
    <div className="max-w-2xl mx-auto py-12 space-y-8 text-space-text">
      <div>
        <h1 className="text-3xl font-bold mb-2">Privacy Policy</h1>
      </div>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">1. Verantwortlicher</h2>
        <p className="text-space-text-dim leading-relaxed">
          Erik Waldenmaier, c/o GAM, Pappelallee 64, 10437 Berlin
          <br />
          Kontakt:{" "}
          <a href="mailto:kontakt@erik-waldenmaier.de" className="text-space-cyan hover:underline">
            kontakt@erik-waldenmaier.de
          </a>
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">2. Server-Logfiles</h2>
        <p className="text-space-text-dim text-sm leading-relaxed">
          Beim Aufruf dieser Website erhebt der Webserver (Reverse Proxy) automatisch technische
          Zugriffsdaten, wie sie beim Betrieb jeder Website anfallen (z. B. IP-Adresse, Datum/Uhrzeit
          des Zugriffs, aufgerufene URL, Referrer, User-Agent). Diese Verarbeitung erfolgt auf Basis
          berechtigten Interesses (Art. 6 Abs. 1 lit. f DSGVO) zur Gewährleistung eines
          störungsfreien und sicheren Betriebs.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">3. Rate-Limiting für Alien-Generierung</h2>
        <p className="text-space-text-dim text-sm leading-relaxed">
          Um Missbrauch der KI-gestützten Alien-Generierung zu verhindern, speichert die Anwendung
          bei jeder Generierungsanfrage die anfragende IP-Adresse (im Klartext, nicht gehasht) sowie
          optional einen vom Client übermittelten technischen Fingerprint-Wert in einer lokalen
          SQLite-Datenbank. Diese Einträge dienen ausschließlich der Durchsetzung eines Limits (3
          Generierungen pro 24 Stunden) und werden nach Ablauf eines gleitenden 24-Stunden-Fensters
          automatisch bereinigt (stündlicher Cleanup-Lauf). Es findet keine Verknüpfung mit anderen
          Daten oder Profilbildung statt. Rechtsgrundlage: berechtigtes Interesse (Art. 6 Abs. 1
          lit. f DSGVO) an der Verhinderung von Missbrauch kostenpflichtiger KI-Dienste.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">4. Weitergabe an Drittanbieter (Alien-Generierung)</h2>
        <p className="text-space-text-dim text-sm leading-relaxed">
          Wird eine Alien-Generierung ausgelöst, werden die dafür notwendigen Eingaben (gewählte
          Welt- und Biologie-Parameter) serverseitig an folgende Drittanbieter zur Verarbeitung
          weitergeleitet: fal.ai (Bildgenerierung, Flux Dev) und OpenAI (Lore-Text-Generierung, o4-mini).
          Es werden keine Nutzerkonten angelegt, keine Tracking-Cookies gesetzt und keine
          Kontaktdaten an diese Anbieter übermittelt — lediglich die für die Generierung
          erforderlichen technischen Parameter. Beide Anbieter verarbeiten Daten gemäß ihren eigenen
          Datenschutzbestimmungen.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">5. Analyse/Statistik</h2>
        <p className="text-space-text-dim text-sm leading-relaxed">
          Diese Website ist für die Einbindung von{" "}
          <a
            href="https://plausible.io"
            className="text-space-cyan hover:underline"
          >
            Plausible Analytics
          </a>{" "}
          vorbereitet (cookielos, keine personenbezogenen Profile, keine geräteübergreifende
          Nachverfolgung). Die Integration ist{" "}
          <span className="inline-flex items-center rounded-md border border-space-success/40 bg-space-success/10 px-1.5 py-0.5 text-space-success font-mono text-sm">
            aktuell inaktiv
          </span>{" "}
          und wird erst aktiv, sobald ein Plausible-Konto eingerichtet und die entsprechende
          Konfiguration gesetzt ist. Diese Erklärung wird zu diesem Zeitpunkt aktualisiert.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">6. Keine Nutzerkonten, keine Tracking-Cookies</h2>
        <p className="text-space-text-dim text-sm leading-relaxed">
          Die Anwendung erfordert kein Nutzerkonto und setzt keine Cookies zu Tracking- oder
          Marketingzwecken. Lokale Funktionen wie Favoriten werden ausschließlich im Browser des
          Nutzers gespeichert (Local Storage) und nicht an den Server übertragen.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">7. Ihre Rechte</h2>
        <p className="text-space-text-dim text-sm leading-relaxed">
          Sie haben nach der DSGVO das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der
          Verarbeitung, Datenübertragbarkeit sowie Widerspruch gegen die Verarbeitung Sie betreffender
          personenbezogener Daten. Wenden Sie sich hierzu an die oben genannte Kontaktadresse. Sie
          haben zudem das Recht, sich bei einer Datenschutzaufsichtsbehörde zu beschweren.
        </p>
      </section>
    </div>
  );
}
