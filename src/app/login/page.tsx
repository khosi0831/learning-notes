"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { NextAuthOptions } from "next-auth";
export const authOptions: NextAuthOptions = {
  // 追加
  pages: {
    signIn: "/login",
  },

  session: { strategy: "jwt" },
  providers: [/* ... */],
  callbacks: { /* ... */ },
};

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-sm border rounded-xl p-6 space-y-3">
        <h1 className="text-xl font-bold">Sign in</h1>

        <input className="w-full border rounded-md px-3 py-2"
          value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email" />
        <input className="w-full border rounded-md px-3 py-2"
          value={password} onChange={(e) => setPassword(e.target.value)} placeholder="password" type="password" />

        <button
          className="w-full border rounded-md px-3 py-2"
          onClick={async () => {
            const res = await signIn("credentials", { email, password, redirect: false });
            if (res?.ok) router.push("/notes");
            else alert("Login failed");
          }}
        >
          Login
        </button>
      </div>
    </div>
  );
}
