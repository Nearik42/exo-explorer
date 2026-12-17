import Link from "next/link";

const articles = [
  {
    slug: "life-on-europa",
    title: "Could There Be Life on Europa?",
    excerpt:
      "Jupiter's icy moon hides a vast ocean beneath its frozen surface — and it might be teeming with microbial life.",
    readingTime: "5 min",
    planet: "Europa",
  },
  {
    slug: "enceladus-geysers",
    title: "Enceladus: Geysers from Another World",
    excerpt:
      "Saturn's tiny moon shoots plumes of water into space, carrying hints of hydrothermal activity from its ocean floor.",
    readingTime: "5 min",
    planet: "Enceladus",
  },
  {
    slug: "titan-methane-life",
    title: "Titan: Life Without Water?",
    excerpt:
      "With methane lakes and a thick atmosphere, Titan challenges our definition of what life needs to survive.",
    readingTime: "5 min",
    planet: "Titan",
  },
  {
    slug: "mars-ancient-life",
    title: "Mars: Was There Once Life?",
    excerpt:
      "From ancient riverbeds to a controversial meteorite, Mars keeps teasing us with the possibility of past life.",
    readingTime: "5 min",
    planet: "Mars",
  },
  {
    slug: "what-are-biosignatures",
    title: "What Are Biosignatures?",
    excerpt:
      "How do scientists detect life on worlds they can never visit? The answer lies in light, chemistry, and a lot of patience.",
    readingTime: "5 min",
    planet: "General",
  },
];

export default function LearnPage() {
  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <h1
        className="text-3xl font-bold mb-2 text-life-text-primary"
      >
        Learn
      </h1>
      <p className="mb-10 text-life-text-secondary">
        Deep dives into the science of extraterrestrial life.
      </p>

      <div className="grid gap-6">
        {articles.map((article) => (
          <Link
            key={article.slug}
            href={`/life/learn/${article.slug}`}
            className="block rounded-xl p-6 transition-all hover:scale-[1.01] bg-life-bg-secondary border border-life-border"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  className="text-xl font-semibold mb-2 text-life-text-primary"
                >
                  {article.title}
                </h2>
                <p
                  className="text-sm leading-relaxed text-life-text-secondary"
                >
                  {article.excerpt}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <span
                  className="text-xs px-2 py-1 rounded-full text-life-accent-primary"
                  style={{
                    background: "rgba(0, 245, 212, 0.1)",
                  }}
                >
                  {article.planet}
                </span>
                <span
                  className="text-xs text-life-text-secondary"
                >
                  {article.readingTime}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
