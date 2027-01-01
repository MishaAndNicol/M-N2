"use client";

import { useEffect, useState } from "react";

const R2 = "https://pub-ec215c62cdcd4adab55bb1f5a972d743.r2.dev/home";
type Phase = "morning" | "day" | "evening" | "night";
type HerCity = "nitra" | "brno";

const OBJECT_POSITION: Record<string, string> = {
  "suwon-morning": "72% 50%",
  "suwon-day": "42% 45%",
  "suwon-evening": "45% 42%",
  "suwon-night": "50% 32%",
  "nitra-morning": "50% 42%",
  "nitra-day": "50% 42%",
  "nitra-evening": "45% 38%",
  "nitra-night": "65% 45%",
  "brno-morning": "55% 38%",
  "brno-day": "50% 68%",
  "brno-evening": "60% 32%",
  "brno-night": "50% 38%",
};

function phaseFor(hour: number): Phase {
  if (hour >= 5 && hour < 10) return "morning";
  if (hour >= 10 && hour < 17) return "day";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

function cityTime(timeZone: string, now: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone, hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(now);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  return { label: `${String(hour).padStart(2, "0")}:${minute}`, phase: phaseFor(hour) };
}

export function HomeSplit() {
  const [now, setNow] = useState<Date | null>(null);
  const [herCity, setHerCity] = useState<HerCity>("nitra");

  useEffect(() => {
    const saved = window.localStorage.getItem("her-city");
    if (saved === "brno" || saved === "nitra") setHerCity(saved);
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(t);
  }, []);

  const pick = (c: HerCity) => {
    setHerCity(c);
    window.localStorage.setItem("her-city", c);
  };

  const suwon = now ? cityTime("Asia/Seoul", now) : { label: "--:--", phase: "day" as Phase };
  const her = now
    ? cityTime(herCity === "nitra" ? "Europe/Bratislava" : "Europe/Prague", now)
    : { label: "--:--", phase: "day" as Phase };

  return (
    <section className="relative h-[100dvh] min-h-[560px] overflow-hidden bg-black">
      {/* Suwon, left */}
      <div className="home-side-left absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={`suwon-${suwon.phase}`} src={`${R2}/suwon-${suwon.phase}.jpg`} alt=""
          style={{ objectPosition: OBJECT_POSITION[`suwon-${suwon.phase}`] }}
          className="home-kenburns absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/25" />
      </div>
      {/* Her city, right */}
      <div className="home-side-right absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={`${herCity}-${her.phase}`} src={`${R2}/${herCity}-${her.phase}.jpg`} alt=""
          style={{ objectPosition: OBJECT_POSITION[`${herCity}-${her.phase}`] }}
          className="home-kenburns absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/25" />
      </div>

      {/* Bottom left: Suwon */}
      <div className="absolute bottom-10 left-6 z-10 text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.55)] md:bottom-14 md:left-12">
        <p className="font-poster text-xl font-semibold uppercase tracking-[0.18em] md:text-3xl">Suwon</p>
        <p className="font-poster text-7xl font-bold leading-none md:text-[10rem]">{suwon.label}</p>
        <p className="mt-2 font-display text-lg italic md:text-2xl">Misha, {suwon.phase}</p>
      </div>

      {/* Bottom right: her city, with visible Nitra / Brno switch */}
      <div className="absolute bottom-10 right-6 z-10 text-right text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.55)] md:bottom-14 md:right-12">
        <div className="mb-2 flex items-center justify-end gap-2 font-poster text-sm uppercase tracking-[0.18em] md:text-base">
          {(["nitra", "brno"] as HerCity[]).map((c, i) => (
            <span key={c} className="flex items-center gap-2">
              {i > 0 && <span aria-hidden className="opacity-60">·</span>}
              <button
                onClick={() => pick(c)}
                aria-pressed={herCity === c}
                className={`uppercase tracking-[0.18em] transition-opacity hover:opacity-100 ${herCity === c ? "opacity-100 underline underline-offset-4" : "opacity-55"}`}
              >
                {c}
              </button>
            </span>
          ))}
        </div>
        <p className="font-poster text-xl font-semibold uppercase tracking-[0.18em] md:text-3xl">{herCity}</p>
        <p className="font-poster text-7xl font-bold leading-none md:text-[10rem]">{her.label}</p>
        <p className="mt-2 font-display text-lg italic md:text-2xl">Nicol, {her.phase}</p>
      </div>
    </section>
  );
}
