// Always evaluate authentication at request time, even when a build has no credentials.
export const dynamic = "force-dynamic";
export default function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
