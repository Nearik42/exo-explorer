import type { MDXComponents } from "mdx/types";
import { Tooltip } from "@/components/life/mdx/Tooltip";
import { InfoBox } from "@/components/life/mdx/InfoBox";
import { SourceRef } from "@/components/life/mdx/SourceRef";

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    ...components,
    Tooltip,
    InfoBox,
    SourceRef,
    h1: (props) => (
      <h1
        className="text-3xl font-bold mt-8 mb-4 text-life-text-primary"
        {...props}
      />
    ),
    h2: (props) => (
      <h2
        className="text-2xl font-semibold mt-8 mb-3 text-life-text-primary"
        {...props}
      />
    ),
    h3: (props) => (
      <h3
        className="text-xl font-semibold mt-6 mb-2 text-life-text-primary"
        {...props}
      />
    ),
    p: (props) => (
      <p
        className="mb-4 leading-relaxed text-life-text-secondary"
        {...props}
      />
    ),
    ul: (props) => (
      <ul
        className="mb-4 ml-6 list-disc space-y-1 text-life-text-secondary"
        {...props}
      />
    ),
    ol: (props) => (
      <ol
        className="mb-4 ml-6 list-decimal space-y-1 text-life-text-secondary"
        {...props}
      />
    ),
    a: (props) => (
      <a
        className="hover:opacity-80 transition-opacity text-life-accent-primary"
        {...props}
      />
    ),
    blockquote: (props) => (
      <blockquote
        className="my-4 pl-4 italic border-l-[3px] border-life-accent-primary text-life-text-secondary"
        {...props}
      />
    ),
    hr: () => (
      <hr
        className="my-8 border-life-border"
      />
    ),
  };
}
