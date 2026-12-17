interface InfoBoxProps {
  children: React.ReactNode;
  variant?: "info" | "warning" | "speculative";
  title?: string;
}

const variantStyles = {
  info: {
    icon: "💡",
    borderColor: "var(--color-life-accent-primary)",
    bg: "rgba(0, 245, 212, 0.05)",
  },
  warning: {
    icon: "⚠️",
    borderColor: "#f59e0b",
    bg: "rgba(245, 158, 11, 0.05)",
  },
  speculative: {
    icon: "🔮",
    borderColor: "var(--color-life-accent-secondary)",
    bg: "rgba(123, 97, 255, 0.05)",
  },
};

export function InfoBox({ children, variant = "info", title }: InfoBoxProps) {
  const style = variantStyles[variant];

  return (
    <div
      className="my-6 rounded-lg p-4"
      style={{
        borderLeft: `4px solid ${style.borderColor}`,
        background: style.bg,
      }}
    >
      {title && (
        <p
          className="font-semibold mb-2 text-sm uppercase tracking-wide"
          style={{ color: style.borderColor }}
        >
          {style.icon} {title}
        </p>
      )}
      <div className="text-life-text-primary">{children}</div>
    </div>
  );
}
