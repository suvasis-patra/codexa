"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";
import { SpinnerCustom } from "./costum-spinner";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  CardDescription,
} from "../ui/card";
import { Button } from "../ui/button";
import { LogOut } from "lucide-react";
import Image from "next/image";

const HomeComp = () => {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();
  const [isLogginout, setIsLogginout] = useState(false);

  useEffect(() => {
    if (!isPending && !session?.session) {
      router.push("/login");
    }
  }, [isPending, session, router]);

  if (isPending || isLogginout) {
    return (
      <div className="w-full h-screen flex flex-col items-center justify-center gap-4 text-gray-700">
        <SpinnerCustom />
        <p className="text-lg font-medium animate-pulse">Loading...</p>
      </div>
    );
  }

  if (!session?.session || !session.user) {
    return null;
  }

  const user = session.user;

  const handleLogout = async () => {
    setIsLogginout(true);
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          setIsLogginout(false);
          router.push("/login");
        },
      },
    });
  };

  return (
    <div className="w-full h-screen flex justify-center items-center bg-gray-50 px-4">
      <Card className="min-w-xl p-6 shadow-2xl border border-gray-200 rounded-2xl">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-semibold">
            Welcome, {user.name || "User"} 👋
          </CardTitle>
          <CardDescription className="text-gray-600">
            Manage your profile and account information
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-6 items-center">
          {/* Profile Image */}
          <div className="flex flex-col items-center gap-3">
            <Image
              src={user.image ?? "/user-icon.svg"}
              alt="user-profile-image"
              height={140}
              width={140}
              className="rounded-full shadow-md"
            />
            <p className="text-lg font-medium text-gray-800">{user.name}</p>

            {/* Styled Email */}
            <p className="text-sm font-medium text-amber-600 bg-amber-100 px-3 py-1 rounded-full shadow-sm">
              {user.email}
            </p>
          </div>

          {/* Logout Button */}
          <div className="w-full flex gap-4 mt-2">
            <Button
              className="
            py-6 px-10 text-white font-medium text-lg
            bg-linear-to-r from-amber-500 to-amber-600
            hover:from-amber-600 hover:to-amber-700
            shadow-lg hover:shadow-xl
            transition-all rounded-xl
            flex items-center gap-3 cursor-pointer w-full justify-center
          "
              onClick={handleLogout}
              disabled={isLogginout}
            >
              Click to logout
              <LogOut size={20} />
            </Button>
          </div>
        </CardContent>

        <CardFooter className="flex justify-center text-sm text-gray-500 mt-4">
          Need help?{" "}
          <span className="ml-1 underline cursor-pointer">Contact support</span>
        </CardFooter>
      </Card>
    </div>
  );
};

export default HomeComp;
