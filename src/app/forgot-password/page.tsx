"use client";

import React, { Suspense } from "react";
import AuthLayout from "@/components/auth/AuthLayout";
import AuthForm from "@/components/auth/AuthForm";
import { Loader2 } from "lucide-react";

export default function ForgotPasswordPage() {
  return (
    <AuthLayout>
      <Suspense
        fallback={
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
          </div>
        }
      >
        <AuthForm initialMode="forgot-password" />
      </Suspense>
    </AuthLayout>
  );
}

