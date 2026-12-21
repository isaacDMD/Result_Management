"use client";

export type BadgeData = {
  competition: string;
  venue: string;
  participant: { name: string; school: string; short_code: string; track?: string };
  qr: string;
  solved: number[];
  problems?: Array<{ number: number; title: string; points: number; solved: boolean }>;
  score: number;
  max_score: number;
};

export function BadgeApp({
  initial,
  error: initialError,
  adminView = false,
  onClose,
}: {
  initial: BadgeData | null;
  error: string | null;
  adminView?: boolean;
  onClose?: () => void;
}) {
  const data = initial;
  const error = initialError;

  if (error) {
    return (
      <div className="flex min-h-full items-center justify-center bg-[#12202b] p-6 text-white">
        <p>{error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-full items-center justify-center bg-[#f7f1e6] p-6">
        <p>Chargement du badge…</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-[#12202b] p-4">
      <div className="w-full max-w-sm space-y-4">
        <article className="w-full rounded-[2rem] bg-[#f7f1e6] p-6 text-center text-[#12202b] shadow-xl">
          <p className="text-xs tracking-[0.22em] text-[#9a5b12] uppercase">{data.competition}</p>
          <h1 className="mt-3 font-heading text-3xl">{data.participant.name}</h1>
          <p className="text-sm text-[#5c6b75]">
            {data.participant.track === "avance"
              ? "TC2 · Intermédiaire à expert"
              : data.participant.track === "facile"
                ? "TC1 · Facile"
                : data.participant.school || data.venue}
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={data.qr} alt={`QR code de ${data.participant.name}`} className="mx-auto mt-5 w-56 rounded-2xl bg-white p-3" />
          <p className="mt-4 font-heading text-3xl tracking-[0.24em]">{data.participant.short_code}</p>
          <p className="mt-3 text-sm">
            Score actuel : {data.score} / {data.max_score}
          </p>
          <p className="mt-4 text-xs leading-5 text-[#5c6b75]">
            Présentez ce QR code au surveillant après chaque problème résolu. Ce badge est personnel.
          </p>
        </article>
        <section className="rounded-[2rem] bg-[#f7f1e6] p-5 text-[#12202b]">
          <h2 className="font-heading text-xl">Problèmes résolus</h2>
          {(data.problems ?? []).length === 0 ? (
            <p className="mt-3 text-sm text-[#5c6b75]">Aucun groupe n&apos;est encore assigné. Les problèmes apparaîtront ensuite.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {(data.problems ?? []).map((problem) => (
                <li key={problem.number} className="flex items-center justify-between gap-3">
                  <span>
                    P{problem.number} · {problem.title}
                  </span>
                  <span>{problem.solved ? `+${problem.points}` : "—"}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <a href="/classement" className="underline">
              Voir le classement
            </a>
            {onClose ? (
              <button type="button" className="inline-flex min-h-11 items-center underline" onClick={onClose}>
                Fermer mon badge
              </button>
            ) : null}
            {adminView ? (
              <a href="/admin" className="underline">
                Retour à l&apos;organisation
              </a>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
