"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

type Option = { id: string; name: string };

export function OrgSwitcher({
  organizations,
  activeId,
}: {
  organizations: Option[];
  activeId: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleChange(id: string) {
    setLoading(true);
    await authClient.organization.setActive({ organizationId: id });
    router.refresh();
    setLoading(false);
  }

  return (
    <select
      aria-label="Organização ativa"
      disabled={loading}
      value={activeId}
      onChange={(event) => handleChange(event.target.value)}
      className="max-w-44 rounded-md border border-border bg-card px-2 py-1.5 text-sm"
    >
      {organizations.map((org) => (
        <option key={org.id} value={org.id}>
          {org.name}
        </option>
      ))}
    </select>
  );
}
