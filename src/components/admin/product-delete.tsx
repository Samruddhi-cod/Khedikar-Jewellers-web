"use client";
import { api } from "@/lib/client";
import { ConfirmButton, useAct } from "./ui";

export function DeleteProductButton({ id, name }: { id: string; name: string }) {
  const { run, busy } = useAct();
  return <ConfirmButton label="Delete" disabled={busy} confirm={`Delete "${name}" permanently? This also removes its images. Past orders keep their own record.`} onConfirm={() => run(() => api(`/api/admin/products/${id}`, "DELETE"), "Product deleted")} />;
}
