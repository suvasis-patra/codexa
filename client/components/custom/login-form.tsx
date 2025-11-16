"use client";

import Image from "next/image";

import { Button } from "../ui/button";
import { signIn } from "@/lib/auth-client";
import { Separator } from "../ui/separator";

export const LoginForm = () => {
  const handleLogin = async () => {
    await signIn();
  };
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="flex flex-col items-center text-center bg-white p-10 rounded-3xl shadow-xl max-w-lg w-full animate-fadeIn">
        <h1 className="text-3xl font-bold text-gray-800 mb-3">
          Welcome to TerminasAI
        </h1>
        <p className="text-gray-600 mb-10">
          Sign in to access your dashboard, manage your projects, and explore
          tools.
        </p>

        <div className="mb-10">
          <Image
            src="/terminasai-auth-image.svg"
            alt="auth-image"
            height={500}
            width={500}
            className="drop-shadow-md"
          />
        </div>

        <Separator orientation="horizontal" className="my-6 w-full" />

        <Button
          className="
            py-6 px-10 text-white font-medium text-lg
            bg-linear-to-r from-amber-500 to-amber-600
            hover:from-amber-600 hover:to-amber-700
            shadow-lg hover:shadow-xl
            transition-all rounded-xl
            flex items-center gap-3 cursor-pointer w-full justify-center
          "
          onClick={handleLogin}
        >
          <Image src="/github.svg" alt="github" height={28} width={28} />
          Login with GitHub
        </Button>

        <p className="text-sm text-gray-500 mt-6">
          By logging in, you agree to our{" "}
          <span className="underline cursor-pointer">Terms</span> and{" "}
          <span className="underline cursor-pointer">Privacy Policy</span>.
        </p>
      </div>
    </div>
  );
};
