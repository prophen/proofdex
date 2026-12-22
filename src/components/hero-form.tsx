"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function HeroForm() {
  const router = useRouter();
  const [handle, setHandle] = useState("");
  const [github, setGithub] = useState("");
  const [error, setError] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = handle.trim().replace(/^@+/, "");
    if (!cleaned) {
      setError("An X handle is required.");
      return;
    }
    const gh = github.trim().replace(/^@+/, "");
    const query = gh ? `?gh=${encodeURIComponent(gh)}` : "";
    router.push(`/card/${encodeURIComponent(cleaned)}${query}`);
  }

  return (
    <form
      onSubmit={onSubmit}
      className="w-full max-w-xl rounded-3xl border border-amber-200/20 bg-stone-950/70 p-5 shadow-[0_0_80px_rgba(245,196,81,0.08)] backdrop-blur"
    >
      <label className="block text-xs uppercase tracking-[0.24em] text-amber-200/80">
        X handle
        <input
          value={handle}
          onChange={(event) => setHandle(event.target.value)}
          placeholder="@pixel_builder"
          className="mt-2 w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-base text-stone-50 outline-none ring-amber-300/40 placeholder:text-stone-500 focus:ring-2"
          autoComplete="off"
          required
        />
      </label>
      <label className="mt-4 block text-xs uppercase tracking-[0.24em] text-stone-400">
        GitHub username <span className="normal-case tracking-normal">(optional)</span>
        <input
          value={github}
          onChange={(event) => setGithub(event.target.value)}
          placeholder="optional-github-user"
          className="mt-2 w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-base text-stone-50 outline-none ring-sky-300/40 placeholder:text-stone-500 focus:ring-2"
          autoComplete="off"
        />
      </label>
      {error ? <p className="mt-3 text-sm text-rose-300">{error}</p> : null}
      <button
        type="submit"
        className="mt-5 w-full rounded-2xl bg-amber-300 px-4 py-3 text-sm font-semibold uppercase tracking-[0.18em] text-stone-950 transition hover:bg-amber-200"
      >
        Mint card
      </button>
    </form>
  );
}
