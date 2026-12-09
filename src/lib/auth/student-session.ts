import { cache } from "react";
import { SignJWT } from "jose/jwt/sign";
import { jwtVerify } from "jose/jwt/verify";
import { cookies } from "next/headers";

export const STUDENT_COOKIE_NAME = "math9_student_session";

export interface StudentSessionPayload {
  role: "student";
  studentId: string;
  classId: string;
  fullName: string;
  className: string;
  sessionVersion: number;
}

function getSecretKey(): Uint8Array {
  const secret = process.env.STUDENT_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("STUDENT_SESSION_SECRET must be set and >= 32 characters.");
  }
  return new TextEncoder().encode(secret);
}

export async function createStudentSessionToken(
  payload: StudentSessionPayload
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifyStudentSessionToken(
  token: string
): Promise<StudentSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (payload.role !== "student" || typeof payload.studentId !== "string") {
      return null;
    }
    return {
      role: "student",
      studentId: payload.studentId,
      classId: String(payload.classId),
      fullName: String(payload.fullName),
      className: String(payload.className),
      sessionVersion: Number(payload.sessionVersion ?? 1),
    };
  } catch {
    return null;
  }
}

export const getStudentSession = cache(
  async (): Promise<StudentSessionPayload | null> => {
    const cookieStore = await cookies();
    const token = cookieStore.get(STUDENT_COOKIE_NAME)?.value;
    if (!token) return null;
    return verifyStudentSessionToken(token);
  }
);
