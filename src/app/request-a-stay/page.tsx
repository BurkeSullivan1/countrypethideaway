import RequestPage from "@/components/RequestPage";
export const metadata = { title: "Request a Stay" };
export default function Page() {
  return <RequestPage kind="stay" />;
}

export const dynamic = "force-dynamic";
