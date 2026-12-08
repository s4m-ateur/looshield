type Props = {
  label: string;
  onExit: () => void;
};

export default function ReplayBanner({ label, onExit }: Props) {
  return (
    <div
      role="status"
      className="sticky top-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-2 border-y-4 border-loo-800 bg-yellow-300 px-4 py-3 text-ink shadow-md"
    >
      <p className="text-lg font-extrabold leading-snug">
        <span aria-hidden="true">⏪ </span>Replaying historical data: {label}
      </p>
      <button
        type="button"
        onClick={onExit}
        className="min-h-11 rounded-lg bg-ink px-4 text-base font-bold text-white hover:bg-stone-700"
      >
        Back to live forecast
      </button>
    </div>
  );
}
