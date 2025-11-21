import ApproveDeviceAuthComp from "@/components/custom/approve-device-auth";

const ApprovePage = async ({
  searchParams,
}: {
  searchParams: Promise<{ user_code?: string }>;
}) => {
  const { user_code } = await searchParams;
  return <ApproveDeviceAuthComp userCode={user_code ?? ""} />;
};

export default ApprovePage;
