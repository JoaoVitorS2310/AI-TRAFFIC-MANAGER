"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { hasPermission } from "@/server/auth/permissions";
import { parseMembersResponse, type MemberView } from "@/lib/organization-members";

const roleLabels: Record<string, string> = {
  member: "Membro",
  admin: "Administrador",
  owner: "Proprietário",
};

export function MembersPanel({
  organizationId,
  role,
}: {
  organizationId: string;
  role: string;
}) {
  const [members, setMembers] = useState<MemberView[]>([]);
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"member" | "admin" | "owner">("member");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(async () => {
    try {
      const result = await authClient.organization.listMembers({
        query: { organizationId },
      });
      setMembers(parseMembersResponse(result.data));
      setLoadError(false);
    } catch {
      // Rede indisponível: mostra o aviso em vez de uma lista vazia sem explicação.
      setMembers([]);
      setLoadError(true);
    }
  }, [organizationId]);

  useEffect(() => {
    void load();
  }, [load]);

  const canInvite = hasPermission(role, "MEMBER_INVITE");

  async function handleInvite(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    setLoading(true);
    try {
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
    } catch {
      setMessage("Sem conexão com o servidor. Tente de novo em instantes.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="flex flex-col gap-5">
      <p className="text-sm text-muted-foreground">
        {members.length === 1 ? "1 membro" : `${members.length} membros`} · seu papel:{" "}
        <strong>{roleLabels[role] ?? role}</strong>
      </p>
      <ul className="mt-4 divide-y divide-border rounded-lg border border-border">
        {members.map((member) => (
          <li key={member.id} className="flex items-center justify-between px-4 py-3 text-sm">
            <div>
              <p className="font-medium">{member.user.name}</p>
              <p className="text-muted-foreground">{member.user.email}</p>
            </div>
            <span className="rounded-full border border-border bg-surface-2 px-2.5 py-1 text-xs font-medium text-foreground">
              {roleLabels[member.role] ?? member.role}
            </span>
          </li>
        ))}
        {members.length === 0 && !loadError && (
          <li className="px-4 py-3 text-sm text-muted-foreground">Nenhuma pessoa nesta conta ainda.</li>
        )}
      </ul>
      {loadError && (
        <p role="status" className="text-sm text-muted-foreground">
          Não foi possível carregar a lista agora. Recarregue a página em instantes.
        </p>
      )}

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
            className="min-h-11 rounded-md border border-border bg-card px-3 text-sm"
          >
            {(["member", "admin", "owner"] as const).map((item) => (
              <option key={item} value={item}>
                {roleLabels[item] ?? item}
              </option>
            ))}
          </select>
          <Button type="submit" disabled={loading}>
            {loading ? "Enviando..." : "Convidar"}
          </Button>
        </form>
      )}
      {message && <p role="status" className="mt-3 text-sm text-muted-foreground">{message}</p>}
    </section>
  );
}
