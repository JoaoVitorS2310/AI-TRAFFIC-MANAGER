import { describe, expect, it } from "vitest";
import {
  MIN_PASSWORD_LENGTH,
  PASSWORD_POLICY_MESSAGE,
  passwordPolicyError,
} from "@/server/auth/auth";

describe("política de senha", () => {
  it("exige no mínimo 8 caracteres e recomenda 12", () => {
    expect(MIN_PASSWORD_LENGTH).toBe(8);
    expect(PASSWORD_POLICY_MESSAGE).toContain("12");
    expect(passwordPolicyError("abc")).toBe(PASSWORD_POLICY_MESSAGE);
    expect(passwordPolicyError("12345678")).toBeNull();
    expect(passwordPolicyError("senha-longa-e-segura")).toBeNull();
    expect(passwordPolicyError(123)).toBe(PASSWORD_POLICY_MESSAGE);
  });
});
