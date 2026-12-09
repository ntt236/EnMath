import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export interface TeacherProfile {
  id: string;
  full_name: string;
  email: string;
  school_name: string;
  role: "teacher" | "admin";
}

/**
 * Verifies the logged-in Supabase Auth user is a registered teacher in `public.teachers`.
 * Returns null if not authenticated or not a teacher.
 */
export const getTeacherSession = cache(
  async (): Promise<TeacherProfile | null> => {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return null;

      const admin = createSupabaseAdminClient();
      const { data: teacher } = await admin
        .from("teachers")
        .select("id, full_name, email, school_name, role")
        .eq("id", user.id)
        .maybeSingle();

      if (!teacher) return null;

      return {
        id: teacher.id,
        full_name: teacher.full_name,
        email: teacher.email,
        school_name: teacher.school_name,
        role: teacher.role as "teacher" | "admin",
      };
    } catch {
      return null;
    }
  }
);
