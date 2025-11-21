"use client";
import { ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { Button } from "../ui/button";
import { authClient } from "@/lib/auth-client";

const DeviceAuthComp = ({ userCode }: { userCode: string }) => {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [code, setCode] = useState(userCode);
  const router = useRouter();

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (value.length > 4) {
      value = value.slice(0, 4) + "-" + value.slice(4, 8);
    }
    setCode(value);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const formattedCode = code.replace(/-/g, "").toUpperCase();
      const response = await authClient.device({
        query: { user_code: formattedCode },
      });
      if (response.data) {
        router.push(`/approve?user_code=${formattedCode}`);
      }
    } catch (error) {
      setError("Invalid or expired token");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-white text-gray-900 items-center justify-center px-4">
      <div className="w-full max-w-md bg-white border border-gray-200 shadow-sm rounded-xl p-6">
        {/* Header */}
        <div className="flex flex-col items-center gap-4 mb-6">
          <div className="p-3 bg-amber-100 rounded-full">
            <ShieldAlert className="h-8 w-8 text-amber-600" />
          </div>

          <div className="text-center">
            <h3 className="text-xl font-semibold">Device Code Authorization</h3>
            <p className="text-sm text-gray-600">
              Enter your device code to continue.
            </p>
          </div>
        </div>

        {/* Form */}
        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-2">
            <label
              htmlFor="deviceCode"
              className="text-sm font-medium text-gray-700"
            >
              Device Code
            </label>

            <input
              type="text"
              id="deviceCode"
              value={code}
              placeholder="XXXX-XXXX"
              maxLength={9}
              onChange={handleCodeChange}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 
              focus:border-amber-500 focus:ring-2 focus:ring-amber-300 
              outline-none transition text-gray-900 placeholder-gray-400"
            />
          </div>

          <Button
            className="w-full bg-amber-500 hover:bg-amber-600 text-white cursor-pointer"
            disabled={isLoading}
            type="submit"
          >
            {isLoading ? "Verifying..." : "Continue"}
          </Button>

          <p className="text-xs text-gray-600 mt-2 leading-relaxed text-center">
            This code is unique to your device and will expire shortly. Keep it
            confidential and never share it with anyone.
          </p>

          {error && (
            <div className="text-sm text-red-600 font-medium mt-2">{error}</div>
          )}
        </form>
      </div>
    </div>
  );
};

export default DeviceAuthComp;
