import type { Metadata } from "next";
import { ThemeProvider } from "@/components/life/ThemeProvider";

export const metadata: Metadata = {
  title: "ExoLife — Alien Life Design Studio",
  description:
    "Design scientifically-grounded alien life forms for real exoplanets — biochemistry, energy, complexity, locomotion, and senses shaped by each world's actual conditions.",
};

export default function LifeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider>
      {children}
    </ThemeProvider>
  );
}
