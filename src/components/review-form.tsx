"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, Field, Input, Submit, Textarea, useForm } from "./forms";
import { IconStar } from "./icons";
import { Notice } from "./ui";

type Existing = { rating: number; topic: string; categoryId: string; itemBought: string; body: string; status: string };

export function ReviewForm({ loggedIn, categories, existing }: { loggedIn: boolean; categories: { id: string; name: string }[]; existing: Existing | null }) {
  const router = useRouter();
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [count, setCount] = useState(existing?.body.length ?? 0);
  const f = useForm({
    action: (v) => api("/api/reviews", "POST", { ...v, rating }),
    onDone: () => router.refresh(),
    success: "Thank you! Your review will appear after the shop approves it.",
  });

  if (!loggedIn) {
    return (
      <div className="card p-6 text-center">
        <h2 className="h-display text-2xl">Write a review</h2>
        <p className="my-3 text-muted">Log in to share your experience. One review per customer keeps reviews genuine.</p>
        <Link href="/login?next=/reviews" className="btn btn-primary">Log in to review</Link>
        <p className="mt-3 text-sm text-muted">New? <Link href="/register?next=/reviews" className="font-semibold text-velvet-700 underline">Create an account</Link></p>
      </div>
    );
  }
  return (
    <form onSubmit={f.submit} className="card space-y-4 p-6" noValidate>
      <h2 className="h-display text-2xl">{existing ? "Update your review" : "Write a review"}</h2>
      {existing && <Notice kind="info">Your review is currently <b>{existing.status === "APPROVED" ? "published" : existing.status === "PENDING" ? "awaiting approval" : "not published"}</b>. Saving changes sends it for approval again.</Notice>}
      <Field label="Your rating" name="rating" error={f.fields.rating}>
        <div className="flex gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className={`rounded p-1 transition hover:scale-110 ${n <= rating ? "text-gold-500" : "text-line"}`}>
              <IconStar filled width={34} height={34} />
            </button>
          ))}
        </div>
      </Field>
      <Field label="What is it about?" name="topic">
        <select id="topic" name="topic" className="field" defaultValue={existing?.topic ?? "QUALITY"}>
          <option value="QUALITY">Jewellery quality</option><option value="STORE">Store experience</option><option value="SERVICE">Customer service</option>
        </select>
      </Field>
      <Field label="Jewellery category (optional)" name="categoryId">
        <select id="categoryId" name="categoryId" className="field" defaultValue={existing?.categoryId ?? ""}>
          <option value="">— Not specific —</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <Input label="What did you buy? (optional)" name="itemBought" maxLength={60} defaultValue={existing?.itemBought} placeholder="Example: Vati mangalsutra" error={f.fields.itemBought} />
      <Textarea label="Your experience" name="body" required maxLength={600} defaultValue={existing?.body} onChange={(e) => setCount(e.target.value.length)} error={f.fields.body} help={`${count} / 600`} />
      <Submit busy={f.busy}>{existing ? "Update review" : "Post review"}</Submit>
      <p className="text-sm text-muted">One review per person. Posting again replaces your earlier one.</p>
    </form>
  );
}
