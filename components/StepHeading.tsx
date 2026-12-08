type Props = {
  step: number | string;
  id: string;
  children: React.ReactNode;
  dark?: boolean;
};

/** Numbered section heading: a big orange step badge + title. */
export default function StepHeading({ step, id, children, dark = false }: Props) {
  return (
    <h2 id={id} className={`flex items-center gap-3 text-xl font-extrabold ${dark ? "text-white" : "text-ink"}`}>
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-loo-500 to-red-600 text-lg font-black text-white shadow"
      >
        {step}
      </span>
      {children}
    </h2>
  );
}
