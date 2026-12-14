/** The approved lifecycle stages, from concept to expansion, as a connected timeline. */
export function Lifecycle({ stages }: { stages: string[] }) {
  return (
    <ol className="relative grid gap-4 sm:grid-cols-3 lg:grid-cols-6 lg:gap-0">
      <span
        aria-hidden="true"
        className="absolute top-4 right-[8%] left-[8%] hidden h-px bg-line lg:block"
      />
      {stages.map((stage, index) => (
        <li key={stage} className="relative flex items-center gap-3 lg:flex-col lg:text-center">
          <span className="relative z-10 inline-flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-canvas text-xs font-bold text-primary">
            {index + 1}
          </span>
          <span className="text-sm font-medium text-ink lg:mt-3 lg:px-2">{stage}</span>
        </li>
      ))}
    </ol>
  );
}
