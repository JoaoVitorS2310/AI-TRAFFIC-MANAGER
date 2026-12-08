export type MemberView = {
  id: string;
  role: string;
  user: { id: string; name: string; email: string };
};

/**
 * O cliente better-auth pode devolver a lista diretamente ou dentro de
 * { members, total } dependendo da versão/plugin. Normaliza as duas formas.
 */
export function parseMembersResponse(payload: unknown): MemberView[] {
  if (Array.isArray(payload)) return payload as MemberView[];
  if (payload && typeof payload === "object") {
    const members = (payload as { members?: unknown }).members;
    if (Array.isArray(members)) return members as MemberView[];
  }
  return [];
}
