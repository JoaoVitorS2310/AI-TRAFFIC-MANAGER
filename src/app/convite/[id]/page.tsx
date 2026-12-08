import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { MailCheck } from "lucide-react";
import { auth } from "@/server/auth/auth";
import { AcceptInvitationButton } from "@/components/auth/accept-invitation-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { PageTransition } from "@/components/ui/page-transition";

export const metadata = { title: "Aceitar convite" };

export default async function InvitationPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const { id } = await params;

  return (
    <PageTransition>
      <main className="atm-fade-in flex min-h-screen items-center justify-center bg-background px-4 py-12">
        <Card className="w-full max-w-lg shadow-md">
          <CardHeader className="items-center text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
              <MailCheck aria-hidden className="size-6" />
            </span>
            <CardTitle className="mt-3">Convite para uma organização</CardTitle>
            <CardDescription>
              Você está autenticado como <strong>{session.user.email}</strong>. Aceitar o convite o
              adicionará à equipe com o papel definido pelo administrador.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AcceptInvitationButton invitationId={id} />
            <Alert variant="info" className="mt-5">
              O aceite exige e-mail verificado. Se o convite não aparecer no painel, verifique sua caixa
              de entrada.
            </Alert>
          </CardContent>
        </Card>
      </main>
    </PageTransition>
  );
}
