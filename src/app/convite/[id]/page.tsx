import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/server/auth/auth";
import { AcceptInvitationButton } from "@/components/auth/accept-invitation-button";

export const metadata = { title: "Aceitar convite" };

export default async function InvitationPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const { id } = await params;

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-6 px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Convite para uma organização</h1>
      <p className="text-sm text-muted-foreground">
        Você está autenticado como <strong>{session.user.email}</strong>. Aceitar o convite o
        adicionará à equipe com o papel definido pelo administrador.
      </p>
      <AcceptInvitationButton invitationId={id} />
    </main>
  );
}
