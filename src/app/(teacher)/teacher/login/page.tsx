"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  Lock,
  Mail,
  Shield,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function TeacherLoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;

    setLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg("Email hoặc mật khẩu chưa chính xác.");
        setLoading(false);
        return;
      }

      router.push("/teacher");
      router.refresh();
    } catch {
      setErrorMsg("Không thể kết nối máy chủ đăng nhập.");
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-md space-y-5">
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-3 h-28 w-28 rounded-full border-2 border-primary/30 bg-surface p-1.5 ring-4 ring-primary-soft shadow-card">
            <Image
              src="/assets/logos/school-logo.jpg"
              alt="Logo Trường THCS Nguyễn Phú Hường"
              fill
              sizes="112px"
              className="rounded-full object-contain p-1"
              priority
            />
          </div>
          <h1 className="text-base font-bold tracking-tight text-ink-primary">
            TRƯỜNG THCS NGUYỄN PHÚ HƯỜNG
          </h1>
          <p className="mt-0.5 text-xs font-medium text-primary">
            Math9 English · Cổng Quản Lý Giáo Viên
          </p>
        </div>

        <Card className="rounded-2xl">
          <CardHeader>
            <Badge variant="primary" className="mb-2 w-fit">
              Khu vực Giáo viên
            </Badge>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Shield className="h-5 w-5 text-primary" />
              Đăng nhập Giáo viên
            </CardTitle>
            <CardDescription>
              Quản lý danh sách lớp, mã PIN 4 số, thống kê chi tiết bài làm và đánh giá học sinh bằng AI.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="teacher-email"
                  className="text-xs font-medium text-ink-secondary"
                >
                  Email Giáo viên
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="teacher-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="giaovien.toan9@thcsnguyenphuhuong.edu.vn"
                    className="h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 text-base text-ink-primary placeholder:text-ink-disabled focus:border-line-active focus:outline-none focus:ring-2 focus:ring-primary/25 sm:text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="teacher-password"
                  className="text-xs font-medium text-ink-secondary"
                >
                  Mật khẩu
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="teacher-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 text-base text-ink-primary placeholder:text-ink-disabled focus:border-line-active focus:outline-none focus:ring-2 focus:ring-primary/25 sm:text-sm"
                  />
                </div>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-status-error-border bg-status-error-bg px-3.5 py-2.5 text-xs text-status-error-text"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                disabled={loading}
                className="w-full"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang đăng nhập...
                  </>
                ) : (
                  "Đăng nhập vào Dashboard"
                )}
              </Button>
            </form>

            <div className="border-t border-line pt-4">
              <Link href="/" className="block">
                <Button variant="secondary" className="w-full">
                  <ArrowLeft className="h-4 w-4" />
                  Quay lại Cổng Học Sinh
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
