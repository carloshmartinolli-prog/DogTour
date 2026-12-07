import Link from "next/link";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-brand px-4 py-8 sm:py-14">
      <div className="mx-auto w-full max-w-md">
        <Link href="/" className="mb-6 inline-block rounded-full bg-white px-4 py-2 shadow-sm">
          <Logo className="text-xl" />
        </Link>
        <div className="rounded-3xl bg-white p-6 shadow-xl sm:p-8">{children}</div>
      </div>
    </div>
  );
}
