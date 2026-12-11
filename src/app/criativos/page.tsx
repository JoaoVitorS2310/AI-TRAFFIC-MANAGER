import { permanentRedirect } from "next/navigation";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Alias canônico: /criativos → /campanha/criativo (preserva query string). */
export default async function CriativosAliasPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (Array.isArray(value)) value.forEach((item) => params.append(key, item));
    else if (value !== undefined) params.set(key, value);
  }
  const query = params.toString();
  permanentRedirect(query ? `/campanha/criativo?${query}` : "/campanha/criativo");
}
