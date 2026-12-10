import RequestPage from "@/components/RequestPage";
export const metadata = { title: "Request Grooming" };
export default function Page() {
  return <RequestPage kind="grooming" />;
}

export const dynamic = "force-dynamic";
