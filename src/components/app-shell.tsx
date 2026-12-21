"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QrCode, Radio, Shield, Trophy } from "lucide-react";
import { api } from "@/lib/client";

type StaffSession = { name: string; role: "admin" | "proctor" } | null;

export function AppShell({
  children,
  current,
}: {
  children: React.ReactNode;
  current: string;
}) {
  const router = useRouter();
  const [staff, setStaff] = useState<StaffSession>(null);

  useEffect(() => {
    void api<{ staff: StaffSession }>("/api/staff/session")
      .then((session) => setStaff(session.staff))
      .catch(() => setStaff(null));
  }, []);

  const links = [
    { href: "/", label: "Accueil" },
    { href: "/classement", label: "Classement" },
    { href: "/mon-badge", label: "Mon badge" },
    ...(staff?.role === "admin" ? [{ href: "/admin", label: "Organisation" }] : []),
    ...(staff ? [{ href: "/scan", label: "Surveillant" }] : []),
    ...(!staff ? [{ href: "/acces", label: "Accès staff" }] : []),
  ];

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
              <span className="text-xs text-[#5c6b75]">
                {staff ? `${staff.name} · ${staff.role === "admin" ? "Admin" : "Surveillant"}` : "Classement et badges"}
              </span>
            </span>
          </Link>
          <nav className="flex flex-wrap items-center gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-3 py-1.5 text-sm ${
                  current === link.href ? "bg-[#12202b] text-white" : "text-[#31414c] hover:bg-white/70"
                }`}
              >
                {link.label}
              </Link>
            ))}
            {staff ? (
              <button
                className="rounded-full px-3 py-1.5 text-sm text-[#31414c] hover:bg-white/70"
                onClick={() =>
                  void api("/api/staff/session", { method: "DELETE" }).then(() => {
                    setStaff(null);
                    router.push("/");
                    router.refresh();
                  })
                }
              >
                Quitter
              </button>
            ) : null}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
      <footer className="border-t border-[#d9cbb3]/70 px-4 py-4 text-center text-xs text-[#5c6b75]">
        Le badge s&apos;ouvre avec le nom et l&apos;email d&apos;inscription. Les notes restent réservées au staff.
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
