import { FeaturePills } from "@/components/auth/feature-pills";
import { GrowthIllustration } from "@/components/auth/growth-illustration";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4 sm:p-8">
      <div data-slot="shell" className="grid w-full max-w-[1400px] gap-12 rounded-[2rem] bg-card p-8 shadow-2xl sm:p-12 lg:grid-cols-2">
        {children}

        <div className="hidden flex-col justify-center gap-10 lg:flex">
          <FeaturePills />
          <GrowthIllustration />
        </div>
      </div>
    </main>
  );
}
