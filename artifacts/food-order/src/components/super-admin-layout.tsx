import { Link, useLocation } from "wouter";
import { LayoutDashboard, Store, LogOut, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSuperAdmin } from "@/lib/admin-auth";

const navItems = [
  { href: "/super-admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/super-admin/restaurants", label: "Restaurants", icon: Store },
];

export function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { logout } = useSuperAdmin();

  const handleLogout = () => {
    logout();
    setLocation("/super-admin/login");
  };

  return (
    <div className="min-h-[100dvh] flex bg-muted/40">
      <aside className="w-64 border-r bg-card flex flex-col">
        <div className="h-16 flex items-center px-6 border-b gap-2">
          <span className="font-serif text-xl font-bold text-primary">Terra</span>
          <span className="text-xs bg-primary text-primary-foreground px-1.5 py-0.5 rounded font-medium">SUPER</span>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href || (item.href !== "/super-admin" && location.startsWith(item.href));
            return (
              <Link key={item.href} href={item.href}>
                <span className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer",
                  isActive ? "bg-primary text-primary-foreground" : "hover:bg-muted text-muted-foreground hover:text-foreground"
                )}>
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t space-y-1">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-[100dvh] overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
