import { describe, expect, it } from "vitest";
import { RegisterUser } from "@meu-projeto/auth";
import { ValidationException } from "@meu-projeto/shared";
import { ApiError } from "./auth-api";
import { toFormErrors } from "./form-errors";

describe("toFormErrors", () => {
  /** As falhas que o domínio acusa de verdade num cadastro: se um código mudar, o teste avisa. */
  async function codesOf(input: object): Promise<string[]> {
    const unused = {} as never;
    const valid = {
      name: "Ana",
      email: "ana@exemplo.com",
      password: "Senha#123",
    };
    try {
      await new RegisterUser(unused, unused).execute({ ...valid, ...input });
    } catch (error) {
      if (error instanceof ValidationException) {
        return error.errors.map((e) => e.fullCode);
      }
    }
    throw new Error("o cadastro deveria ter sido recusado");
  }

  it.each([
    ["name", ""],
    ["name", "A"],
    ["name", "a".repeat(101)],
    ["name", "Ana 2"],
    ["email", ""],
    ["email", "ana"],
    ["password", ""],
    ["password", "Aa1#"],
    ["password", `Aa1#${"x".repeat(125)}`],
    ["password", "senha#123"],
    ["password", "SENHA#123"],
    ["password", "Senha####"],
    ["password", "Senha1234"],
  ] as const)("tem um texto próprio para %s = %j", async (field, value) => {
    const { fields, form } = toFormErrors(
      new ApiError(422, await codesOf({ [field]: value })),
    );

    expect(Object.keys(fields)).toEqual([field]);
    expect(fields[field]).not.toBe("Valor inválido.");
    expect(form).toBeUndefined();
  });

  it("põe o e-mail em uso no campo do e-mail", () => {
    const errors = toFormErrors(
      new ApiError(409, ["user.email.already.in.use"]),
    );
    expect(errors).toEqual({
      fields: { email: "Este e-mail já tem uma conta." },
    });
  });

  it("não diz se o erro do login foi no e-mail ou na senha", () => {
    const errors = toFormErrors(
      new ApiError(401, ["user.invalid.credentials"]),
    );
    expect(errors).toEqual({ fields: {}, form: "E-mail ou senha incorretos." });
  });

  it.each([
    [
      "limite de tentativas",
      new ApiError(429, ["too.many.requests"]),
      /Muitas tentativas/,
    ],
    ["sem resposta", new ApiError(0), /falar com o servidor/],
    [
      "erro interno",
      new ApiError(500, ["Internal server error"]),
      /Algo deu errado/,
    ],
    ["resposta sem código", new ApiError(502), /Algo deu errado/],
    ["erro do próprio frontend", new TypeError("x"), /Algo deu errado/],
  ])("sempre mostra algo: %s", (_, error, text) => {
    expect(toFormErrors(error).form).toMatch(text);
  });

  it("não quebra com um código desconhecido num campo", () => {
    const errors = toFormErrors(new ApiError(422, ["user.name.new.rule"]));
    expect(errors.fields.name).toBe("Valor inválido.");
  });
});
