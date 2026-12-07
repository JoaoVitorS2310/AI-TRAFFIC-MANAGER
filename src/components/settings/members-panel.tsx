"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { hasPermission } from "@/server/auth/permissions";

type Member = {
  id: string;
  role: string;
  user: { id: string; name: string; email: string };
};

export function MembersPanel({
  organizationId,
  role,
}: {
  organizationId: string;
  role: string;
}) {
  const [members, setMembers] = useState<Member[]>([]);
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"member" | "admin" | "owner">("member");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    const result = await authClient.organization.listMembers({
      query: { organizationId },
    });
    if (result.data) setMembers(result.data as unknown as Member[]);
  }, [organizationId]);

  useEffect(() => {
    void load();
  }, [load]);

  const canInvite = hasPermission(role, "MEMBER_INVITE");

  async function handleInvite(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    setLoading(true);
    const result = await authClient.organization.inviteMember({
      email,
      role: inviteRole,
      organizationId,
    });
    setMessage(
      result.error
        ? result.error.message ?? "Não foi possível enviar o convite."
        : "Convite enviado. O convidado precisa verificar o e-mail antes de aceitar.",
    );
    setEmail("");
    setLoading(false);
  }

  return (
    <section className="rounded-xl border border-border bg-card p-6">
      <h2 className="text-lg font-semibold">Membros da organização</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {members.length} membro(s) · seu papel: <strong>{role}</strong>
      </p>
      <ul className="mt-4 divide-y divide-border rounded-lg border border-border">
        {members.map((member) => (
          <li key={member.id} className="flex items-center justify-between px-4 py-3 text-sm">
            <div>
              <p className="font-medium">{member.user.name}</p>
              <p className="text-muted-foreground">{member.user.email}</p>
            </div>
            <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-medium">
              {member.role}
            </span>
          </li>
        ))}
      </ul>

      {canInvite && (
        <form onSubmit={handleInvite} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="colega@empresa.com"
            aria-label="E-mail do convidado"
          />
          <select
            value={inviteRole}
            onChange={(event) =>
              setInviteRole(event.target.value as "member" | "admin" | "owner")
            }
            aria-label="Papel do convidado"
            className="rounded-md border border-border bg-card px-3 text-sm"
          >
            {(["member", "admin", "owner"] as const).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <Button type="submit" disabled={loading}>
            {loading ? "Enviando..." : "Convidar"}
          </Button>
        </form>
      )}
      {message && <p className="mt-3 text-sm text-muted-foreground">{message}</p>}
    </section>
  );
}
