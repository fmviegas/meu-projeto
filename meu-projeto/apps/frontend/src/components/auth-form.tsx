"use client";

import { useState, type SubmitEvent } from "react";
import {
  toFormErrors,
  type FieldName,
  type FormErrors,
} from "@/lib/form-errors";

export interface AuthField {
  name: FieldName;
  label: string;
  type: "text" | "email" | "password";
  autoComplete: string;
  hint?: string;
}

interface AuthFormProps {
  fields: AuthField[];
  submitLabel: string;
  pendingLabel: string;
  /** Envia os dados e leva para a próxima página. Um erro da API aparece no formulário. */
  onSubmit: (values: Record<FieldName, string>) => Promise<void>;
}

const NO_ERRORS: FormErrors = { fields: {} };

/** Quem valida é a API: as regras ficam num lugar só, e aqui só aparecem as mensagens. */
export function AuthForm({
  fields,
  submitLabel,
  pendingLabel,
  onSubmit,
}: AuthFormProps) {
  const [errors, setErrors] = useState(NO_ERRORS);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (name: FieldName) => String(data.get(name) ?? "");
    setErrors(NO_ERRORS);
    setPending(true);
    try {
      await onSubmit({
        name: value("name"),
        email: value("email"),
        password: value("password"),
      });
      // Deu certo: o botão continua travado enquanto a próxima página abre.
    } catch (error) {
      const found = toFormErrors(error);
      setErrors(found);
      setPending(false);
      const first = fields.find(({ name }) => found.fields[name]);
      if (first) {
        form.querySelector<HTMLInputElement>(`[name="${first.name}"]`)?.focus();
      }
    }
  }

  return (
    // method="post": se enviarem antes de o JavaScript carregar, a senha não vai para a URL.
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit}
      className="mt-8 space-y-5"
    >
      {errors.form && (
        <p
          role="alert"
          className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
        >
          {errors.form}
        </p>
      )}
      {fields.map((field) => (
        <Field key={field.name} {...field} error={errors.fields[field.name]} />
      ))}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-foreground px-4 py-2.5 font-medium text-background hover:opacity-90 disabled:opacity-60"
      >
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}

function Field({
  name,
  label,
  type,
  autoComplete,
  hint,
  error,
}: AuthField & { error?: string }) {
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        aria-required
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${name}-note` : undefined}
        className="mt-1.5 w-full rounded-md border border-zinc-400 bg-transparent px-3 py-2 aria-invalid:border-red-600 dark:border-zinc-600 dark:aria-invalid:border-red-400"
      />
      {note && (
        <p
          id={`${name}-note`}
          className={`mt-1.5 text-sm ${
            error
              ? "text-red-700 dark:text-red-400"
              : "text-zinc-600 dark:text-zinc-400"
          }`}
        >
          {note}
        </p>
      )}
    </div>
  );
}
