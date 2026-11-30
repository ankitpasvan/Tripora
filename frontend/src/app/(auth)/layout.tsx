export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <div className="container py-10 sm:py-14">{children}</div>;
}
