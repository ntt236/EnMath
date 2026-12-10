"use client";

import * as React from "react";
import { CoursesStudyBackground } from "@/components/courses/CoursesStudyBackground";

/**
 * Landing page (`/`) ambient peripheral math & study doodles:
 * Margin Framing / Peripheral Scatter + Asymmetric Floating Doodles + Ambient Confetti
 * matching the studio die-cut aesthetic of `/courses`.
 */
export function MathDoodleBackground() {
  return (
    <CoursesStudyBackground
      seedKey="landing-home"
      frameClassName="max-w-[1440px]"
      visibilityClassName="hidden lg:block"
    />
  );
}
