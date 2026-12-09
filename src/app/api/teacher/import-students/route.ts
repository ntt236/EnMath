import { NextResponse } from "next/server";
import { z } from "zod";
import { getTeacherSession } from "@/lib/auth/teacher-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const ImportSchema = z.object({
  fallbackClassId: z.string().uuid().optional().or(z.literal("")),
  rows: z
    .array(
      z.object({
        fullName: z.string().trim().min(2).max(100),
        className: z.string().trim().max(40).optional(),
        studentCode: z.string().trim().max(30).optional(),
        pin: z.string().trim().optional(),
      })
    )
    .min(1)
    .max(500),
});

function cleanClassName(raw: string): string {
  return raw
    .trim()
    .replace(/^lớp\s+/i, "")
    .replace(/^lop\s+/i, "")
    .trim()
    .toUpperCase();
}

export async function POST(request: Request) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    return NextResponse.json({ error: "Chưa đăng nhập Giáo viên." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = ImportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Danh sách nhập không hợp lệ." },
        { status: 400 }
      );
    }

    const { fallbackClassId, rows } = parsed.data;
    const supabase = createSupabaseAdminClient();

    // Load all existing classes owned by this teacher
    const { data: existingClasses } = await supabase
      .from("classes")
      .select("id, name, academic_year")
      .eq("teacher_id", teacher.id)
      .eq("is_active", true);

    const classByUpperName = new Map<string, { id: string; name: string }>();
    const classById = new Map<string, { id: string; name: string }>();

    for (const c of existingClasses ?? []) {
      classByUpperName.set(cleanClassName(c.name), { id: c.id, name: c.name });
      classById.set(c.id, { id: c.id, name: c.name });
    }

    const fallbackClass =
      fallbackClassId && classById.has(fallbackClassId)
        ? classById.get(fallbackClassId)!
        : null;

    const createdClasses: string[] = [];
    const touchedClasses = new Set<string>();
    let importedCount = 0;

    for (const row of rows) {
      let targetClass = fallbackClass;

      if (row.className && row.className.trim().length > 0) {
        const normalized = cleanClassName(row.className);
        if (normalized) {
          const found = classByUpperName.get(normalized);
          if (found) {
            targetClass = found;
          } else {
            // Auto-create missing class for this teacher
            const { data: newCls, error: createErr } = await supabase
              .from("classes")
              .insert({
                teacher_id: teacher.id,
                name: normalized,
                academic_year: "2026-2027",
                is_active: true,
              })
              .select("id, name")
              .single();

            if (!createErr && newCls) {
              classByUpperName.set(normalized, newCls);
              classById.set(newCls.id, newCls);
              createdClasses.push(newCls.name);
              targetClass = newCls;
            }
          }
        }
      }

      if (!targetClass) continue;

      const pin =
        row.pin && /^[0-9]{4}$/.test(row.pin) ? row.pin : "0000";

      const { error } = await supabase.rpc("upsert_student_with_pin", {
        p_class_id: targetClass.id,
        p_full_name: row.fullName,
        p_pin: pin,
        p_student_code: row.studentCode || null,
        p_pin_hint: null,
      });

      if (!error) {
        importedCount++;
        touchedClasses.add(targetClass.name);
      }
    }

    if (importedCount === 0) {
      return NextResponse.json(
        {
          error:
            "Không nhập được học sinh nào. Hãy kiểm tra file có cột Lớp hoặc chọn sẵn 1 lớp trước khi nhập.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      importedCount,
      classesTouched: Array.from(touchedClasses),
      createdClasses,
    });
  } catch (err) {
    console.error("[POST /api/teacher/import-students]", err);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi nhập danh sách." },
      { status: 500 }
    );
  }
}
