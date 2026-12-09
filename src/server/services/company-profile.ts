import { prisma } from "@/server/db/prisma";

export type CompanyProfileView = {
  industry: string;
  objective: string;
  cities: string[];
  accountCount: string;
  monthlyInvestment: string;
  mainChallenge: string;
  audience: string | null;
  competitors: string | null;
  whatsappFlow: string | null;
  notes: string | null;
  completed: boolean;
};

/** Contexto de negócio usado pela IA para adaptar diagnósticos e recomendações. */
export async function getCompanyProfile(organizationId: string): Promise<CompanyProfileView | null> {
  const profile = await prisma.companyProfile.findUnique({ where: { organizationId } });
  if (!profile) return null;
  return {
    industry: profile.industry,
    objective: profile.objective,
    cities: profile.cities,
    accountCount: profile.accountCount,
    monthlyInvestment: profile.monthlyInvestment,
    mainChallenge: profile.mainChallenge,
    audience: profile.audience,
    competitors: profile.competitors,
    whatsappFlow: profile.whatsappFlow,
    notes: profile.notes,
    completed: Boolean(profile.completedAt),
  };
}
