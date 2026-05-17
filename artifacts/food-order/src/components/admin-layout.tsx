import { Link, useLocation } from "wouter";
import { LayoutDashboard, UtensilsCrossed, Tags, ShoppingCart, ArrowLeft, LogOut, Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAdminAuth } from "@/lib/admin-auth";
import { useListOrders, getListOrdersQueryKey } from "@workspace/api-client-react";
import { useEffect, useRef, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/menu", label: "Menu Items", icon: UtensilsCrossed },
  { href: "/admin/categories", label: "Categories", icon: Tags },
];

function NewOrderWatcher() {
  const { data: orders } = useListOrders(
    { status: "pending" },
    { query: { queryKey: getListOrdersQueryKey({ status: "pending" }), refetchInterval: 10000 } }
  );
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const prevCountRef = useRef<number | null>(null);
  const prevIdsRef = useRef<Set<number>>(new Set());
  const [newOrderCount, setNewOrderCount] = useState(0);

  useEffect(() => {
    if (!orders) return;

    const currentIds = new Set(orders.map((o) => o.id));
    const currentCount = orders.length;

    if (prevCountRef.current === null) {
      prevCountRef.current = currentCount;
      prevIdsRef.current = currentIds;
      return;
    }

    const incoming = orders.filter((o) => !prevIdsRef.current.has(o.id));

    if (incoming.length > 0) {
      setNewOrderCount((n) => n + incoming.length);

      incoming.forEach((order) => {
        toast({
          title: `New Order #${order.id}`,
          description: `${order.customerName} — ${order.items.length} item${order.items.length > 1 ? "s" : ""} — $${Number(order.total).toFixed(2)}`,
          duration: 8000,
        });

        if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
          new Notification(`New Order #${order.id}`, {
            body: `${order.customerName} placed an order`,
            icon: "/favicon.ico",
          });
        }
      });

      queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
    }

    prevCountRef.current = currentCount;
    prevIdsRef.current = currentIds;
  }, [orders, toast, queryClient]);

  return newOrderCount > 0 ? (
    <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center">
      {newOrderCount > 9 ? "9+" : newOrderCount}
    </span>
  ) : null;
}

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { logout } = useAdminAuth();

  const handleLogout = () => {
    logout();
    setLocation("/admin/login");
  };

  return (
    <div className="min-h-[100dvh] flex bg-muted/40">
      <aside className="w-64 border-r bg-card flex flex-col">
        <div className="h-16 flex items-center px-6 border-b">
          <span className="font-serif text-xl font-bold text-primary">Terra Admin</span>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href || (item.href !== "/admin" && location.startsWith(item.href));
            const isOrders = item.href === "/admin/orders";
            return (
              <Link key={item.href} href={item.href}>
                <span
                  className={cn(
                    "relative flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span className="relative">
                    <Icon className="h-4 w-4" />
                    {isOrders && <NewOrderWatcher />}
                  </span>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t space-y-1">
          <Link href="/">
            <span className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer">
              <ArrowLeft className="h-4 w-4" />
              Back to Site
            </span>
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
            data-testid="button-admin-logout"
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
