"use client";

interface SourceRefProps {
  authors: string;
  year: number | string;
  url?: string;
}

export function SourceRef({ authors, year, url }: SourceRefProps) {
  const label = `(${authors}, ${year})`;

  if (url) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-sm hover:opacity-80 transition-opacity text-life-accent-primary"
      >
        {label}
      </a>
    );
  }

  return (
    <span className="text-sm text-life-text-secondary">
      {label}
    </span>
  );
}
