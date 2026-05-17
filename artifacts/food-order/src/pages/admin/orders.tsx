import { AdminLayout } from "@/components/admin-layout";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useListOrders, useUpdateOrderStatus, getListOrdersQueryKey, getGetDashboardStatsQueryKey } from "@workspace/api-client-react";
import { formatCurrency } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";
import { OrderStatusUpdateStatus } from "@workspace/api-client-react";
import { RefreshCw, Banknote, Smartphone, Eye, MapPin, Phone, Clock, StickyNote, CreditCard } from "lucide-react";

const PAYMENT_LABELS: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  cash_on_delivery: { label: "Cash",      icon: <Banknote className="w-3 h-3" />,    color: "bg-green-100 text-green-800 border-green-200" },
  jazz_cash:        { label: "JazzCash",  icon: <Smartphone className="w-3 h-3" />,  color: "bg-red-100 text-red-800 border-red-200" },
  easy_paisa:       { label: "EasyPaisa", icon: <Smartphone className="w-3 h-3" />,  color: "bg-emerald-100 text-emerald-800 border-emerald-200" },
};

const STATUS_COLORS: Record<string, string> = {
  pending:   "bg-yellow-100 text-yellow-800 border-yellow-200",
  confirmed: "bg-blue-100 text-blue-800 border-blue-200",
  preparing: "bg-purple-100 text-purple-800 border-purple-200",
  ready:     "bg-green-100 text-green-800 border-green-200",
  delivered: "bg-gray-100 text-gray-800 border-gray-200",
  cancelled: "bg-red-100 text-red-800 border-red-200",
};

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return {
    date: d.toLocaleDateString("en-PK", { day: "2-digit", month: "short", year: "numeric" }),
    time: d.toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit", hour12: true }),
  };
}

type Order = NonNullable<ReturnType<typeof useListOrders>["data"]>[number];

function OrderDetailDialog({ order, open, onClose }: { order: Order | null; open: boolean; onClose: () => void }) {
  const updateStatus = useUpdateOrderStatus();
  const queryClient = useQueryClient();

  if (!order) return null;

  const { date, time } = formatDateTime(order.createdAt);
  const pm = PAYMENT_LABELS[order.paymentMethod] ?? { label: order.paymentMethod, icon: null, color: "bg-gray-100 text-gray-800" };

  const handleStatusChange = (newStatus: OrderStatusUpdateStatus) => {
    updateStatus.mutate(
      { id: order.id, data: { status: newStatus } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 font-serif text-xl">
            Order #{order.id}
            <Badge className={STATUS_COLORS[order.status] ?? "bg-gray-100"} variant="outline">
              {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {/* Customer info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-muted/50 rounded-lg p-3 space-y-1">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Customer</p>
              <p className="font-semibold">{order.customerName}</p>
            </div>
            <div className="bg-muted/50 rounded-lg p-3 space-y-1">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide flex items-center gap-1"><Clock className="w-3 h-3" /> Time</p>
              <p className="font-semibold text-sm">{date}</p>
              <p className="text-xs text-muted-foreground">{time}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-muted/50 rounded-lg p-3 space-y-1">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide flex items-center gap-1"><Phone className="w-3 h-3" /> Phone</p>
              <p className="font-semibold text-sm">{order.customerPhone}</p>
            </div>
            <div className="bg-muted/50 rounded-lg p-3 space-y-1">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide flex items-center gap-1"><CreditCard className="w-3 h-3" /> Payment</p>
              <Badge className={`${pm.color} gap-1 mt-1 w-fit`} variant="outline">
                {pm.icon}
                {pm.label}
              </Badge>
            </div>
          </div>

          {order.customerAddress && (
            <div className="bg-muted/50 rounded-lg p-3 space-y-1">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide flex items-center gap-1"><MapPin className="w-3 h-3" /> Delivery Address</p>
              <p className="text-sm font-medium">{order.customerAddress}</p>
            </div>
          )}

          {order.notes && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1">
              <p className="text-xs text-amber-700 font-medium uppercase tracking-wide flex items-center gap-1"><StickyNote className="w-3 h-3" /> Special Notes</p>
              <p className="text-sm">{order.notes}</p>
            </div>
          )}

          {/* Order items */}
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-2">Items Ordered</p>
            <div className="border rounded-lg overflow-hidden">
              {order.items.map((item, i) => (
                <div key={i} className="flex items-center justify-between px-4 py-2.5 border-b last:border-0 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 bg-primary/10 text-primary text-xs font-bold rounded flex items-center justify-center">
                      {item.quantity}x
                    </span>
                    <span className="font-medium">{item.name}</span>
                  </div>
                  <span className="font-semibold">{formatCurrency(item.unitPrice * item.quantity)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between px-4 py-3 bg-muted/50 font-bold text-base">
                <span>Total</span>
                <span className="text-primary">{formatCurrency(order.total)}</span>
              </div>
            </div>
          </div>

          {/* Update status */}
          <div className="pt-1">
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-2">Update Status</p>
            <Select
              value={order.status}
              onValueChange={(val: OrderStatusUpdateStatus) => handleStatusChange(val)}
              disabled={updateStatus.isPending}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="preparing">Preparing</SelectItem>
                <SelectItem value="ready">Ready</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminOrders() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const { data: orders, isLoading, refetch, isFetching } = useListOrders(
    statusFilter !== "all" ? { status: statusFilter as any } : undefined,
    { query: { refetchInterval: 15000 } }
  );

  const updateStatus = useUpdateOrderStatus();
  const queryClient = useQueryClient();

  const handleStatusChange = (orderId: number, newStatus: OrderStatusUpdateStatus) => {
    updateStatus.mutate(
      { id: orderId, data: { status: newStatus } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        },
      }
    );
  };

  return (
    <AdminLayout>
      <div className="p-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-serif font-bold">Orders Management</h1>
            <p className="text-sm text-muted-foreground mt-1">Auto-refreshes every 15 seconds · click any row to view details</p>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching} className="gap-2">
              <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <div className="w-48">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Orders</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="preparing">Preparing</SelectItem>
                  <SelectItem value="ready">Ready</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-xl border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Date & Time</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Update Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array(5).fill(0).map((_, i) => (
                  <TableRow key={i}>
                    {Array(8).fill(0).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : orders?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">No orders found.</TableCell>
                </TableRow>
              ) : (
                orders?.map((order) => {
                  const { date, time } = formatDateTime(order.createdAt);
                  const pm = PAYMENT_LABELS[order.paymentMethod] ?? { label: order.paymentMethod, icon: null, color: "bg-gray-100 text-gray-800 border-gray-200" };
                  return (
                    <TableRow
                      key={order.id}
                      className="cursor-pointer hover:bg-muted/40 transition-colors"
                      onClick={() => setSelectedOrder(order)}
                    >
                      <TableCell className="font-bold text-primary">#{order.id}</TableCell>
                      <TableCell>
                        <div className="font-medium text-sm">{date}</div>
                        <div className="text-xs text-muted-foreground">{time}</div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{order.customerName}</div>
                        <div className="text-xs text-muted-foreground">{order.customerPhone}</div>
                        {order.customerAddress && (
                          <div className="text-xs text-muted-foreground truncate max-w-[160px]">{order.customerAddress}</div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div>{order.items.reduce((acc, item) => acc + item.quantity, 0)} items</div>
                        <div className="text-xs text-muted-foreground truncate max-w-[120px]">
                          {order.items.map(i => i.name).join(", ")}
                        </div>
                      </TableCell>
                      <TableCell className="font-semibold">{formatCurrency(order.total)}</TableCell>
                      <TableCell>
                        <Badge className={`${pm.color} gap-1 flex items-center w-fit`} variant="outline">
                          {pm.icon}
                          {pm.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={STATUS_COLORS[order.status] ?? "bg-gray-100"} variant="outline">
                          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <Select
                          value={order.status}
                          onValueChange={(val: OrderStatusUpdateStatus) => handleStatusChange(order.id, val)}
                          disabled={updateStatus.isPending}
                        >
                          <SelectTrigger className="w-[140px] ml-auto h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="confirmed">Confirmed</SelectItem>
                            <SelectItem value="preparing">Preparing</SelectItem>
                            <SelectItem value="ready">Ready</SelectItem>
                            <SelectItem value="delivered">Delivered</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <OrderDetailDialog
        order={selectedOrder}
        open={selectedOrder !== null}
        onClose={() => setSelectedOrder(null)}
      />
    </AdminLayout>
  );
}
