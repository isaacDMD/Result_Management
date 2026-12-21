"use client";

type BadgeItem = {
  token: string;
  qr: string;
  participant: { name: string; school: string; short_code: string };
};

export function BadgesPrint({ title, items }: { title: string; items: BadgeItem[] }) {
  return (
    <div className="bg-white p-6 text-black">
      <div className="mb-6 flex items-center justify-between print:hidden">
        <h1 className="font-heading text-3xl">{title}</h1>
        <button className="rounded-lg bg-black px-4 py-2 text-white" onClick={() => window.print()}>
          Imprimer
        </button>
      </div>
      {items.length === 0 ? <p>Aucun participant à imprimer.</p> : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <article key={item.token} className="break-inside-avoid rounded-2xl border p-4 text-center">
            <p className="text-xs uppercase tracking-[0.18em]">{title}</p>
            <h2 className="mt-2 text-xl font-semibold">{item.participant.name}</h2>
            <p className="text-sm">{item.participant.school}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.qr} alt="" className="mx-auto mt-3 w-40" />
            <p className="mt-2 font-mono text-lg tracking-[0.2em]">{item.participant.short_code}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
