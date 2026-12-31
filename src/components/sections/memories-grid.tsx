"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { ProtectedPhoto } from "@/lib/protected-photo";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { getAuthInstance, getDb } from "@/lib/firebase";

type Memory = {
  id: string;
  title: string;
  date: string;
  image: string;
  category: string;
  rotate: string;
  short: string;
  long: string;
  order?: number;
};


const CATEGORIES = ["Us", "Places", "Kitchen", "Games", "Sweet"];

function Doodles() {
  return (
    <>
      {/* Original doodles: star, heart, Snowy the commander, moon */}
      <svg aria-hidden viewBox="0 0 100 100" className="pointer-events-none absolute bottom-24 left-[46%] hidden h-14 w-14 text-[#d9a441] opacity-70 lg:block dark:text-[#e8c877]">
        <path d="M50 8 L61 38 L93 39 L67 58 L76 90 L50 71 L24 90 L33 58 L7 39 L39 38 Z" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
      <svg aria-hidden viewBox="0 0 100 100" className="pointer-events-none absolute right-[6%] top-[46%] hidden h-12 w-12 text-[#d98a94] opacity-80 lg:block">
        <path d="M50 84 C20 60 12 42 22 28 C31 16 47 18 50 32 C53 18 69 16 78 28 C88 42 80 60 50 84 Z" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
      <svg aria-hidden viewBox="0 0 120 100" className="pointer-events-none absolute bottom-36 right-[4%] hidden h-20 w-24 text-[#8a6bb8] opacity-80 lg:block dark:text-[#c9b3ea]">
        <path d="M28 38 L34 14 L52 30 L72 30 L90 14 L96 38 C104 48 104 66 94 76 C80 90 44 90 30 76 C20 66 20 48 28 38 Z" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M42 56 q6 5 12 0 M70 56 q6 5 12 0 M58 68 q4 4 8 0 M8 60 h22 M10 72 l20 -4 M114 60 H92 M112 72 l-20 -4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <p aria-hidden className="pointer-events-none absolute bottom-28 right-[5%] hidden rotate-[-3deg] font-hand text-2xl text-[#8a6bb8] lg:block dark:text-[#c9b3ea]">
        the commander!
      </p>
      <svg aria-hidden viewBox="0 0 100 100" className="pointer-events-none absolute bottom-[38%] left-[44%] hidden h-14 w-14 text-[#e8c877] opacity-0 lg:block dark:opacity-80">
        <path d="M66 10 A42 42 0 1 0 90 66 A34 34 0 1 1 66 10 Z" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
      {/* Misha and Nicol, little stick figures holding hands, with Snowy */}
      <svg aria-hidden viewBox="0 0 220 120" className="pointer-events-none absolute bottom-24 left-[4%] hidden h-24 w-44 text-[#8a6bb8] opacity-85 lg:block dark:text-[#c9b3ea]">
        {/* Misha: glasses */}
        <circle cx="52" cy="26" r="14" fill="none" stroke="currentColor" strokeWidth="2.5" />
        <circle cx="46" cy="26" r="5" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="58" cy="26" r="5" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M52 40 v34 M52 52 l-18 14 M52 52 l24 12 M52 74 l-14 30 M52 74 l14 30" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        {/* Nicol: curls and moon pendant */}
        <circle cx="128" cy="26" r="14" fill="none" stroke="currentColor" strokeWidth="2.5" />
        <path d="M114 22 q-6 -12 6 -14 q2 -8 10 -4 q10 -4 12 6 q10 4 2 12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M128 40 v34 M128 52 l-24 12 M128 52 l18 14 M128 74 l-14 30 M128 74 l14 30" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M132 44 a6 6 0 1 0 4 10 a5 5 0 1 1 -4 -10 Z" fill="currentColor" />
        {/* heart above their hands */}
        <path d="M90 34 C80 24 70 30 74 40 C77 47 90 54 90 54 C90 54 103 47 106 40 C110 30 100 24 90 34 Z" fill="none" stroke="#d98a94" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Snowy at their feet */}
        <path d="M168 88 l4 -12 l10 8 l14 0 l10 -8 l4 12 q6 8 0 16 q-8 8 -21 8 q-13 0 -21 -8 q-6 -8 0 -16 Z" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M178 98 q4 3 8 0 M196 98 q4 3 8 0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {/* Snowy paw prints wandering up the left page */}
      <svg aria-hidden viewBox="0 0 60 160" className="pointer-events-none absolute left-[3%] top-[30%] hidden h-36 w-14 text-[#8a6bb8] opacity-50 lg:block dark:text-[#c9b3ea]">
        <g fill="currentColor">
          <ellipse cx="18" cy="140" rx="7" ry="9" /><circle cx="8" cy="128" r="3.5" /><circle cx="18" cy="124" r="3.5" /><circle cx="28" cy="128" r="3.5" />
          <ellipse cx="42" cy="96" rx="7" ry="9" /><circle cx="32" cy="84" r="3.5" /><circle cx="42" cy="80" r="3.5" /><circle cx="52" cy="84" r="3.5" />
          <ellipse cx="18" cy="52" rx="7" ry="9" /><circle cx="8" cy="40" r="3.5" /><circle cx="18" cy="36" r="3.5" /><circle cx="28" cy="40" r="3.5" />
        </g>
      </svg>
    </>
  );
}

function Entry({ m, detailed, flip, onOpen }: {
  m: Memory; detailed: boolean; flip: boolean; onOpen: () => void;
}) {
  return (
    <article className={`flex items-start gap-4 md:gap-5 ${flip ? "flex-row-reverse" : ""}`}>
      <button
        onClick={onOpen}
        aria-label={m.title}
        className={`relative w-[46%] shrink-0 bg-white p-2 pb-3 shadow-[0_10px_24px_rgba(60,40,20,0.28)] transition-transform hover:rotate-0 dark:bg-neutral-100 ${m.rotate}`}
      >
        <span className="absolute -top-2.5 left-1/2 z-10 h-5 w-20 -translate-x-1/2 rotate-[-4deg] bg-amber-200/70 dark:bg-pink-200/50" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <ProtectedPhoto image={m.image} alt={m.title} className="aspect-[4/5] w-full object-cover" />
      </button>
      <div className="min-w-0 pt-1">
        <p className="diary-date font-hand text-2xl font-semibold leading-none md:text-[1.7rem]">{m.date}</p>
        <h3 className="mt-1 font-hand text-3xl font-semibold leading-none md:text-4xl">{m.title}</h3>
        <p className="mt-2 font-hand text-[1.35rem] leading-[1.15] opacity-90 md:text-2xl">
          {detailed ? m.long : m.short}
        </p>
      </div>
    </article>
  );
}

export function MemoriesGrid() {
  // Entries live in Firestore (collection "memories"), readable only by
  // the two signed-in accounts - nothing personal ships in the JS bundle.
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [filter, setFilter] = useState("Us");
  const [active, setActive] = useState<Memory | null>(null);
  const [detailed, setDetailed] = useState(false);
  const [spread, setSpread] = useState(0);
  const [perSpread, setPerSpread] = useState(4);

  useEffect(() => {
    const auth = getAuthInstance();
    const db = getDb();
    if (!auth || !db) { setLoadState("error"); return; }
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return; // auth gate shows the login card instead
      try {
        const snap = await getDocs(query(collection(db, "memories"), orderBy("order")));
        setMemories(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Memory, "id">) })));
        setLoadState("ready");
      } catch {
        setLoadState("error");
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setPerSpread(mq.matches ? 2 : 4);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const filtered = memories.filter((m) => m.category === filter);
  const spreads = Math.max(1, Math.ceil(filtered.length / perSpread));
  const page = Math.min(spread, spreads - 1);
  const shown = filtered.slice(page * perSpread, page * perSpread + perSpread);
  const leftPage = shown.slice(0, Math.ceil(perSpread / 2));
  const rightPage = shown.slice(Math.ceil(perSpread / 2));

  const pickFilter = (c: string) => { setFilter(c); setSpread(0); };

  return (
    <div className="diary relative mx-auto flex min-h-[calc(100dvh-8.5rem)] w-full max-w-[1500px] flex-col px-6 py-7 md:px-12 md:py-9">
      <Doodles />
      {/* Left page header, on the paper */}
      <div className="relative z-10 md:w-1/2 md:pr-10">
        <h2 className="font-hand text-6xl font-semibold leading-none md:text-7xl">our diary</h2>
        <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => pickFilter(c)}
              className={`font-hand text-2xl leading-none transition-opacity hover:opacity-100 ${
                filter === c
                  ? "diary-date font-bold underline decoration-wavy underline-offset-4 opacity-100"
                  : "opacity-55"
              }`}
            >
              {c}
            </button>
          ))}
          <span className="ml-2 font-hand text-xl opacity-40">·</span>
          <button onClick={() => setDetailed(false)} className={`font-hand text-2xl leading-none ${!detailed ? "font-bold underline underline-offset-4" : "opacity-55"}`}>Short</button>
          <button onClick={() => setDetailed(true)} className={`font-hand text-2xl leading-none ${detailed ? "font-bold underline underline-offset-4" : "opacity-55"}`}>Detailed</button>
        </div>
      </div>

      {loadState !== "ready" && (
        <p className="relative z-10 mt-10 font-hand text-3xl opacity-70">
          {loadState === "loading" ? "opening our diary…" : "the diary could not be opened just now."}
        </p>
      )}
      {loadState === "ready" && memories.length === 0 && (
        <p className="relative z-10 mt-10 font-hand text-3xl opacity-70">no pages yet.</p>
      )}

      {/* The spread: two pages on desktop, one page on phone */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${filter}-${page}-${perSpread}`}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.28 }}
          className="relative z-10 mt-8 grid flex-1 gap-10 md:grid-cols-2 md:gap-0"
        >
          <div className="flex flex-col justify-around gap-10 md:pr-12">
            {leftPage.map((m, i) => (
              <Entry key={m.id} m={m} detailed={detailed} flip={i % 2 === 1} onOpen={() => setActive(m)} />
            ))}
          </div>
          <div className="flex flex-col justify-around gap-10 md:pl-12">
            {rightPage.map((m, i) => (
              <Entry key={m.id} m={m} detailed={detailed} flip={i % 2 === 0} onOpen={() => setActive(m)} />
            ))}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Page turning */}
      <div className="relative z-10 mt-8 flex items-end justify-between">
        <button
          onClick={() => setSpread(Math.max(0, page - 1))}
          disabled={page === 0}
          className="font-hand text-3xl text-[#8a6bb8] transition-opacity enabled:hover:opacity-70 disabled:opacity-0 dark:text-[#c9b3ea]"
        >
          ← turn back
        </button>
        <p className="font-hand text-2xl opacity-60">{page + 1} / {spreads}</p>
        <button
          onClick={() => setSpread(Math.min(spreads - 1, page + 1))}
          disabled={page >= spreads - 1}
          className="font-hand text-3xl text-[#8a6bb8] transition-opacity enabled:hover:opacity-70 disabled:opacity-0 dark:text-[#c9b3ea]"
        >
          turn the page →
        </button>
      </div>


      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-[#f7efdd] text-[#3a2f28] dark:bg-[#141a3d] dark:text-[#e8e4f5]"
          >
            <div className="mx-auto grid h-full max-w-6xl items-center gap-8 overflow-y-auto p-6 md:grid-cols-2 md:p-12">
              <div className="relative bg-white p-3 pb-4 shadow-xl -rotate-1 dark:bg-neutral-100">
                <span className="absolute -top-2.5 left-1/2 z-10 h-5 w-24 -translate-x-1/2 rotate-[-4deg] bg-amber-200/70 dark:bg-pink-200/50" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <ProtectedPhoto image={active.image} alt={active.title} className="max-h-[70vh] w-full object-cover" />
              </div>
              <div className="flex flex-col justify-center">
                <p className="diary-date font-hand text-3xl font-semibold">{active.date}</p>
                <h2 className="font-hand text-6xl font-semibold leading-none">{active.title}</h2>
                <p className="mt-6 max-w-md font-hand text-3xl leading-[1.15]">{detailed ? active.long : active.short}</p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button onClick={() => setDetailed(!detailed)} className="font-hand text-2xl underline underline-offset-4">
                    {detailed ? "Short version" : "Detailed version"}
                  </button>
                  <button aria-label="Previous" onClick={() => setActive(memories[(memories.indexOf(active) - 1 + memories.length) % memories.length])} className="grid h-9 w-9 place-items-center rounded-full border border-current/40"><ChevronLeft className="h-4 w-4" /></button>
                  <button aria-label="Next" onClick={() => setActive(memories[(memories.indexOf(active) + 1) % memories.length])} className="grid h-9 w-9 place-items-center rounded-full border border-current/40"><ChevronRight className="h-4 w-4" /></button>
                </div>
              </div>
            </div>
            <button onClick={() => setActive(null)} aria-label="Close" className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-black/40 text-white backdrop-blur">
              <X className="h-5 w-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
