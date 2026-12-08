import { describe, expect, it } from "vitest";
import { parseMembersResponse } from "@/lib/organization-members";

const member = {
  id: "m1",
  role: "owner",
  user: { id: "u1", name: "Dono", email: "dono@example.com" },
};

describe("normalização da resposta de membros", () => {
  it("aceita { members, total } do better-auth", () => {
    expect(parseMembersResponse({ members: [member], total: 1 })).toEqual([member]);
  });

  it("aceita array direto", () => {
    expect(parseMembersResponse([member])).toEqual([member]);
  });

  it("não quebra com resposta inesperada", () => {
    expect(parseMembersResponse(null)).toEqual([]);
    expect(parseMembersResponse({})).toEqual([]);
  });
});
