type Props = {
  index?: number;
  label: string;
  title: string;
  accent?: string;
  /** "row" puts the accent next to the title on wide screens. */
  layout?: "stack" | "row";
  className?: string;
  as?: "h1" | "h2";
  titleClass?: string;
  accentClass?: string;
};

/** Label "( 03 )  CLUBS" + display title + accent line. Lines reveal via [data-reveal-line]. */
export function SectionHeading({ index, label, title, accent, layout = "stack", className = "", as = "h2", titleClass = "", accentClass = "" }: Props) {
  const H = as;
  return (
    <div className={className}>
      <p className="label section-label mb-5" data-reveal>
        {index !== undefined && <span className="mr-3 tabular">( {String(index).padStart(2, "0")} )</span>}
        {label}
      </p>
      <H className={`flex flex-col ${layout === "row" ? "lg:flex-row lg:flex-wrap lg:items-end lg:gap-x-6" : ""}`}>
        <span className="split-line">
          <span data-reveal-line className={`font-display block text-[clamp(24px,7.2vw,104px)] ${titleClass}`}>
            {title}
          </span>
        </span>
        {accent && (
          <span className="split-line">
            <span data-reveal-line className={`font-accent block text-[clamp(40px,8.4vw,124px)] text-[var(--accent)] ${accentClass}`}>
              {accent}
            </span>
          </span>
        )}
      </H>
    </div>
  );
}
