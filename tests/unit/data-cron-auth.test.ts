import { describe, expect, it } from "vitest";

process.env.CRON_SECRET = "cron-secret-apenas-para-testes";
const { authorizedCronRequest } = await import("@/server/reports/service");

describe("autenticação dos crons", () => {
  const request = (auth: string | null, url = "http://localhost/api/cron/reports") =>
    new Request(url, { headers: auth ? { authorization: auth } : {} });

  it("aceita somente Bearer com o CRON_SECRET", () => {
    expect(authorizedCronRequest(request("Bearer cron-secret-apenas-para-testes"))).toBe(true);
  });

  it("rejeita secret na query string", () => {
    expect(
      authorizedCronRequest(request(null, "http://localhost/api/cron/reports?secret=cron-secret-apenas-para-testes")),
    ).toBe(false);
  });

  it("rejeita secret errado e outros esquemas", () => {
    expect(authorizedCronRequest(request("Bearer errado"))).toBe(false);
    expect(authorizedCronRequest(request("Basic cron-secret-apenas-para-testes"))).toBe(false);
    expect(authorizedCronRequest(request(null))).toBe(false);
  });
});
