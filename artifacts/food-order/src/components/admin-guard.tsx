import { useAdminAuth } from "@/lib/admin-auth";
import { Redirect } from "wouter";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAdminAuth();
  if (!isAuthenticated) {
    return <Redirect to="/admin/login" />;
  }
  return <>{children}</>;
}
