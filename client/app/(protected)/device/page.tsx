import DeviceAuthComp from "@/components/custom/device-auth";

const DeviceAuthPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ user_code?: string }>;
}) => {
  const { user_code } = await searchParams;

  return <DeviceAuthComp userCode={user_code ?? ""} />;
};

export default DeviceAuthPage;
