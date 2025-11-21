"use client";
import { authClient } from "@/lib/auth-client";
import { SpinnerCustom } from "./costum-spinner";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "../ui/button";
import { Smartphone } from "lucide-react";

const ApproveDeviceAuthComp = ({ userCode }: { userCode: string }) => {
  const router = useRouter();
  const { data, isPending } = authClient.useSession();
  const [processing, setProcessing] = useState({ approve: false, deny: false });
  if (isPending) {
    return (
      <div>
        <SpinnerCustom />
      </div>
    );
  }
  if (!data?.session) {
    router.push("/login");
  }
  const handleApprove = async () => {
    setProcessing({ approve: true, deny: false });
    try {
      const formatted = userCode?.replace(/-/g, "").toUpperCase();
      const res = await authClient.device.approve({ userCode: formatted } as any);
      if (res) {
        router.push("/home");
      }
    } catch (error) {
      console.error(error);
    } finally {
      setProcessing({ approve: false, deny: false });
    }
  };
  const handleDeny = async () => {};
  return (
    <div className="flex justify-center items-center h-screen bg-white text-gray-900 px-4">
      <div className="w-full max-w-md bg-white border border-gray-200 shadow-sm rounded-xl p-6">
        <div className="flex flex-col items-center gap-4 mb-8">
          <div className="p-3 bg-amber-100 rounded-full">
            <Smartphone className="h-8 w-8 text-amber-600" />
          </div>

          <div className="text-center">
            <h3 className="text-xl font-semibold">Authorize Device</h3>
            <p className="text-sm text-gray-600">
              A device is requesting access to your account.
            </p>
          </div>
        </div>

        <div className="mb-6">
          <p className="text-xs text-gray-600 mb-1">Device Code</p>
          <div className="w-full text-center h-10 border border-gray-300 rounded-lg py-3 font-mono text-lg font-semibold text-black tracking-widest bg-gray-50">
            {userCode}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <Button
            className="w-full bg-amber-500 hover:bg-amber-600 text-white py-2.5 rounded-lg text-sm"
            disabled={processing.approve || processing.deny}
            onClick={handleApprove}
          >
            {processing.approve ? "Authorizing..." : "Authorize Device"}
          </Button>

          <Button
            variant="outline"
            className="w-full border-gray-300 text-gray-800 hover:bg-gray-100 py-2.5 rounded-lg text-sm"
            disabled={processing.approve || processing.deny}
            onClick={handleDeny}
          >
            {processing.deny ? "Denying..." : "Deny Access"}
          </Button>
        </div>

        <p className="text-xs text-gray-600 text-center mt-6">
          Only approve this if you trust the device requesting access.
        </p>
      </div>
    </div>
  );
};

export default ApproveDeviceAuthComp;
