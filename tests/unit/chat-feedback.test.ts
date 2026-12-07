import { describe, expect, it } from "vitest";
import { isClientFeedback } from "@/server/services/chat";

describe("detecção de feedback do cliente", () => {
  it("reconhece relatos sobre qualidade dos leads", () => {
    expect(
      isClientFeedback("Estou recebendo muitos leads, mas poucas pessoas respondem no WhatsApp."),
    ).toBe(true);
  });

  it("não classifica perguntas neutras como feedback", () => {
    expect(isClientFeedback("Qual foi o investimento deste mês?")).toBe(false);
  });
});
