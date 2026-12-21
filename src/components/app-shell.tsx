import Link from "next/link";
import { QrCode, Radio, Shield, Trophy } from "lucide-react";

const links = [
  { href: "/", label: "Accueil" },
  { href: "/admin", label: "Organisation" },
  { href: "/scan", label: "Surveillant" },
  { href: "/classement", label: "Classement" },
];

export function AppShell({
  children,
  current,
}: {
  children: React.ReactNode;
  current: string;
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-[radial-gradient(circle_at_top,_#f7efe0,_#f4f1ea_42%,_#e7eef2)] text-[#12202b]">
      <header className="sticky top-0 z-20 border-b border-[#d9cbb3]/70 bg-[#f7f1e6]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-[#12202b] text-[#f3c56b]">
              <QrCode className="size-5" />
            </span>
            <span>
              <span className="block font-heading text-lg leading-none">Jury QR</span>
              <span className="text-xs text-[#5c6b75]">Validation des résultats en salle</span>
            </span>
          </Link>
          <nav className="flex flex-wrap gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-3 py-1.5 text-sm ${
                  current === link.href
                    ? "bg-[#12202b] text-white"
                    : "text-[#31414c] hover:bg-white/70"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
      <footer className="border-t border-[#d9cbb3]/70 px-4 py-4 text-center text-xs text-[#5c6b75]">
        Serveur local, QR codes uniques, points attribués uniquement après scan par un surveillant.
      </footer>
    </div>
  );
}

export function RoleCard({
  href,
  title,
  text,
  icon,
}: {
  href: string;
  title: string;
  text: string;
  icon: "admin" | "scan" | "board";
}) {
  const Icon = icon === "admin" ? Shield : icon === "scan" ? Radio : Trophy;
  return (
    <Link
      href={href}
      className="rounded-3xl border border-[#e2d4bc] bg-white/80 p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <Icon className="mb-4 size-6 text-[#9a5b12]" />
      <h2 className="font-heading text-xl">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-[#4d5c66]">{text}</p>
    </Link>
  );
}
