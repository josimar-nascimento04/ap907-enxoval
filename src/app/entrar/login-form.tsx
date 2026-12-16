"use client";

import { useActionState, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { signInWithPin, type PinState } from "./actions";

const LENGTH = 4;

export function LoginForm() {
  const [pin, setPin] = useState("");
  const [state, action, pending] = useActionState<PinState, FormData>(async (prev, formData) => {
    const result = await signInWithPin(prev, formData);
    if (result.error) setPin("");
    return result;
  }, { error: null });
  const formRef = useRef<HTMLFormElement>(null);

  function change(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, LENGTH);
    setPin(digits);
    if (digits.length === LENGTH) requestAnimationFrame(() => formRef.current?.requestSubmit());
  }

  return (
    <form ref={formRef} action={action} className="space-y-5">
      <div>
        <label htmlFor="pin" className="mb-2 block text-[13px] font-medium text-warm-600">
          Senha de acesso
        </label>
        <div className="relative">
          <input
            id="pin"
            name="pin"
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            pattern="[0-9]*"
            maxLength={LENGTH}
            autoFocus
            required
            value={pin}
            onChange={(e) => change(e.target.value)}
            aria-describedby={state.error ? "pin-erro" : undefined}
            className="absolute inset-0 h-full w-full cursor-text opacity-0"
          />
          <div className="grid grid-cols-4 gap-3" aria-hidden>
            {Array.from({ length: LENGTH }, (_, i) => (
              <div
                key={i}
                className={`flex h-14 items-center justify-center rounded-2xl bg-white ring-1 transition-shadow ${
                  i === pin.length ? "ring-2 ring-rose-400" : "ring-sand-200"
                }`}
              >
                {i < pin.length ? <span className="h-3 w-3 rounded-full bg-romance" /> : null}
              </div>
            ))}
          </div>
        </div>
      </div>
      {state.error ? (
        <p id="pin-erro" role="alert" className="text-[13px] text-[#a0483c]">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" size="lg" className="w-full" loading={pending} disabled={pin.length < LENGTH}>
        Entrar
      </Button>
    </form>
  );
}
