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
    <form onSubmit={onSubmit} className="grid gap-4 font-bold">
      <label>
        X handle
        <input
          value={handle}
          onChange={(event) => setHandle(event.target.value)}
          placeholder="@pixel_builder"
          className="mt-2 block w-full rounded-xl bg-[#12102d] px-4 py-3 font-normal"
          autoComplete="off"
          required
        />
      </label>
      <label>
        GitHub username <span className="font-normal text-indigo-200">(optional)</span>
        <input
          value={github}
          onChange={(event) => setGithub(event.target.value)}
          placeholder="pixel_builder"
          className="mt-2 block w-full rounded-xl bg-[#12102d] px-4 py-3 font-normal"
          autoComplete="off"
        />
      </label>
      {error && <p role="alert" className="text-rose-300">{error}</p>}
      <button className="primary rounded-xl py-3">Mint card</button>
    </form>
  );
}
