"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Lock, Eye, EyeOff, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { adminLogin, verifyAdminAccess } from "@/services/adminService";
import { getStoredAdminToken, useAdminAuthStore } from "@/stores/adminAuthStore";

export default function AdminLoginPage() {
  const router = useRouter();
  const setAdminAuth = useAdminAuthStore((state) => state.setAdminAuth);
  const logout = useAdminAuthStore((state) => state.logout);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [status, setStatus] = useState<"idle" | "loading" | "ok">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function checkExistingSession() {
      const existingToken = getStoredAdminToken();
      if (!existingToken) {
        if (active) setCheckingSession(false);
        return;
      }

      try {
        const result = await verifyAdminAccess(existingToken);
        if (active && result.authorized && result.can_enter) {
          router.replace("/admin");
          return;
        }
      } catch {
        logout();
      }

      if (active) {
        setCheckingSession(false);
      }
    }

    checkExistingSession();

    return () => {
      active = false;
    };
  }, [logout, router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim() || !password || status === "loading" || status === "ok") {
      return;
    }

    setStatus("loading");
    setErrorMessage("");

    try {
      const data = await adminLogin(email.trim(), password);

      if (!data?.authorized || !data?.can_enter || !data?.access_token) {
        throw new Error(
          data?.message || "Administrador não está apto a entrar no sistema."
        );
      }

      setAdminAuth(data.access_token, data.email || email.trim());
      setStatus("ok");

      setTimeout(() => {
        router.replace("/admin");
      }, 600);
    } catch (error) {
      setStatus("idle");
      if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Não foi possível validar suas credenciais.");
      }
    }
  }

  if (checkingSession) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-12 text-center">
        <Loader2 className="mb-3 h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-gray-600">Verificando acesso do administrador...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-10rem)] w-full items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border-4 border-primary bg-white p-6 shadow-[7px_7px_0px_#0E2357] sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-xl border-2 border-primary bg-secondary text-primary shadow-[3px_3px_0px_#0E2357]">
            <ShieldCheck className="h-7 w-7" />
          </div>

          <h1 className="text-2xl font-bold text-primary">
            Login do Administrador
          </h1>

          <p className="mt-2 text-sm text-gray-600">
            Área exclusiva para gerenciamento de pedidos e produtos.
          </p>
        </div>

        <div className="mb-6 flex items-start gap-3 rounded-xl border border-blue-200 bg-[#CDEBFD]/50 p-4">
          <div className="mt-0.5 rounded-full bg-white p-2 border border-primary/20">
            <Lock className="h-4 w-4 text-primary" />
          </div>

          <div>
            <p className="font-semibold text-primary text-sm">
              Acesso restrito
            </p>
            <p className="mt-0.5 text-xs text-gray-700">
              Entre com o e-mail e a senha do administrador cadastrados no sistema.
            </p>
          </div>
        </div>

        <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
          <Field>
            <FieldLabel htmlFor="admin-email" className="text-primary font-semibold">
              E-mail
            </FieldLabel>
            <Input
              id="admin-email"
              type="email"
              autoComplete="email"
              placeholder="admin@mantosurpresa.com.br"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              disabled={status === "loading" || status === "ok"}
              className="border-primary/40 focus-visible:border-primary"
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="admin-password" className="text-primary font-semibold">
              Senha
            </FieldLabel>
            <div className="relative">
              <Input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Digite sua senha"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                disabled={status === "loading" || status === "ok"}
                className="border-primary/40 pr-11 focus-visible:border-primary"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-primary cursor-pointer"
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
          </Field>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {status === "ok" && (
            <div className="rounded-xl bg-primary px-4 py-3 text-center text-sm font-medium text-white">
              Acesso autorizado! Redirecionando para o painel...
            </div>
          )}

          <Button
            type="submit"
            disabled={!email.trim() || !password || status === "loading" || status === "ok"}
            className="w-full bg-[#5CFF5C] py-5 text-base font-bold text-primary"
          >
            {status === "loading" ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Validando acesso...
              </span>
            ) : (
              "Entrar no Painel"
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
