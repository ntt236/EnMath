import { NextResponse, type NextRequest } from "next/server";
import {
  STUDENT_COOKIE_NAME,
  verifyStudentSessionToken,
} from "@/lib/auth/student-session";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isStudentProtected =
    pathname.startsWith("/courses") || pathname.startsWith("/lessons");

  if (isStudentProtected) {
    const token = request.cookies.get(STUDENT_COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    const payload = await verifyStudentSessionToken(token);
    if (!payload) {
      const res = NextResponse.redirect(new URL("/", request.url));
      res.cookies.delete(STUDENT_COOKIE_NAME);
      return res;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/courses/:path*", "/lessons/:path*"],
};
