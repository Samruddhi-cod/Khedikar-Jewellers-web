"use client";
import { api } from "@/lib/client";
import { ConfirmButton, useAct } from "./ui";

export function CustomerActions({ id, name, isActive }: { id: string; name: string; isActive: boolean }) {
  const { run, busy } = useAct();
  return (
    <div className="flex justify-end gap-2">
      <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => run(() => api(`/api/admin/customers/${id}`, "PATCH", { isActive: !isActive }), isActive ? "Account deactivated" : "Account reactivated")}>{isActive ? "Deactivate" : "Reactivate"}</button>
      <ConfirmButton label="Delete" disabled={busy} confirm={`Delete ${name}? Their cart, wishlist and review are removed. If they have orders, the account is only deactivated.`}
        onConfirm={() => run(() => api<{ deactivatedOnly: boolean }>(`/api/admin/customers/${id}`, "DELETE"), "Done")} />
    </div>
  );
}
