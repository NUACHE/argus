"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { PasswordInput } from "@/components/auth/password-input";
import { SocialButton } from "@/components/auth/social-button";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { createClient } from "@/lib/supabase/client";
import { describeUnexpectedError } from "@/lib/supabase/is-configured";

export default function SignUpPage() {
  const router = useRouter();
  const [error, setError] = React.useState<string | null>(null);
  const [checkEmail, setCheckEmail] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const fullName = String(formData.get("username"));
    const email = String(formData.get("email"));
    const password = String(formData.get("password"));
    const confirmPassword = String(formData.get("confirm-password"));

    if (password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        router.push("/");
        router.refresh();
      } else {
        setCheckEmail(true);
      }
    } catch (err) {
      console.error("Sign-up failed:", err);
      setError(describeUnexpectedError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <div className="flex flex-col justify-center">
        <div className="mb-10 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-primary">
            <span className="text-lg font-bold">A</span>
          </div>
          <span className="text-lg font-bold tracking-tight">ARGUS</span>
        </div>

        <h1 className="text-3xl font-bold tracking-tight">Welcome to ARGUS!</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Sign up and start managing your finances now
        </p>

        {checkEmail ? (
          <p className="mt-8 rounded-2xl bg-success-foreground px-4 py-3 text-sm text-success">
            Check your email to confirm your account, then sign in.
          </p>
        ) : (
          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                name="username"
                placeholder="Enter your full name"
                className="h-12 rounded-full px-5"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="Enter your email address"
                className="h-12 rounded-full px-5"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Create password</Label>
              <PasswordInput
                id="password"
                name="password"
                placeholder="Must be 8 characters"
                minLength={8}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm password</Label>
              <PasswordInput
                id="confirm-password"
                name="confirm-password"
                placeholder="Repeat password"
                required
              />
            </div>

            <div className="flex items-center gap-2.5">
              <Checkbox id="terms" defaultChecked required />
              <Label htmlFor="terms" className="text-sm font-normal text-foreground/80">
                I agree to the{" "}
                <Link href="#" className="font-medium text-primary hover:underline">
                  Terms &amp; Privacy
                </Link>
              </Label>
            </div>

            {error && (
              <p className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {error}
              </p>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-full text-sm font-semibold"
            >
              {loading ? "Creating account..." : "Sign up"}
            </Button>
          </form>
        )}

        <div className="my-6 flex items-center gap-3">
          <Separator className="flex-1" />
          <span className="text-xs text-muted-foreground">or continue with</span>
          <Separator className="flex-1" />
        </div>

        <div className="flex justify-center gap-4">
          <SocialButton provider="google" />
          <SocialButton provider="apple" />
        </div>

        <p className="mt-8 text-center text-sm text-muted-foreground">
          Have an account?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
