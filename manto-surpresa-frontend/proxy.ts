import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Rotas protegidas de cliente que exigem usuário autenticado via OTP
const protectedClientRoutes = ["/tracking"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtectedClientRoute = protectedClientRoutes.some((route) =>
    pathname === route || pathname.startsWith(`${route}/`)
  );

  if (isProtectedClientRoute) {
    const token = request.cookies.get("auth_token")?.value;

    // Se não houver token no cookie, redireciona para a página de verificação de código
    if (!token) {
      const loginUrl = new URL("/code_verification", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  const isAdminRoute =
    (pathname === "/admin" || pathname.startsWith("/admin/")) &&
    pathname !== "/admin/login";

  if (isAdminRoute) {
    const adminToken = request.cookies.get("admin_auth_token")?.value;

    if (!adminToken) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }

  return NextResponse.next();
}

export default proxy;

export const config = {
  matcher: ["/tracking", "/tracking/:path*", "/admin", "/admin/:path*"],
};
