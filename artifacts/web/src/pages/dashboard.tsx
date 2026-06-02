import { useQuery } from "@tanstack/react-query";
import {
  TrendingUp,
  ShoppingCart,
  Package,
  Clock,
  Plus,
  ArrowRight,
  CheckCircle2,
  Loader2,
  BarChart3,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { AdminLock } from "@/components/AdminLock";
import { useAdminKey } from "@/contexts/AdminKeyContext";
import { useBusiness } from "@/contexts/BusinessContext";

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  NEW: { label: "New", color: "text-blue-600", bg: "bg-blue-50 border-blue-200" },
  PACKED: { label: "Packed", color: "text-orange-600", bg: "bg-orange-50 border-orange-200" },
  SHIPPED: { label: "Out for Delivery", color: "text-purple-600", bg: "bg-purple-50 border-purple-200" },
  DELIVERED: { label: "Delivered", color: "text-green-600", bg: "bg-green-50 border-green-200" },
};

type Stats = {
  totalProducts: number;
  totalOrders: number;
  openOrders: number;
  deliveredRevenue: number;
  stockValue: number;
  ordersByStatus: Record<string, number>;
};

type Order = {
  id: string;
  customer: string;
  phone?: string;
  items: Array<{ name: string; quantity: number; price: number }>;
  total: number;
  status: string;
  createdAt: string;
};

type BizProfile = {
  name: string;
  emoji?: string;
  type?: string;
};

function fmt(n: number): string {
  return `R${n.toFixed(2)}`;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function DashboardContent() {
  const { adminKey } = useAdminKey();
  const { activeBusinessCode } = useBusiness();
  const bizCode = activeBusinessCode ?? "MAIN01";

  const headers: Record<string, string> = adminKey ? { "x-admin-key": adminKey } : {};

  const { data: profile } = useQuery<BizProfile>({
    queryKey: ["biz-profile", bizCode],
    queryFn: () => fetch(`/api/b/${bizCode}/profile`).then((r) => r.json()),
  });

  const { data: stats, isLoading: statsLoading } = useQuery<Stats>({
    queryKey: ["biz-stats", bizCode],
    queryFn: () => fetch(`/api/b/${bizCode}/stats`, { headers }).then((r) => r.json()),
    refetchInterval: 15000,
  });

  const { data: recentOrders = [], isLoading: ordersLoading } = useQuery<Order[]>({
    queryKey: ["biz-orders", bizCode],
    queryFn: () => fetch(`/api/b/${bizCode}/orders`, { headers }).then((r) => r.json()),
    refetchInterval: 10000,
    select: (data) => data.slice(0, 5),
  });

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            {profile?.emoji && <span className="text-2xl">{profile.emoji}</span>}
            <h1 className="text-3xl font-bold tracking-tight">
              {profile?.name ?? "Dashboard"}
            </h1>
          </div>
          <p className="text-muted-foreground">
            Business code: <span className="font-mono font-semibold">{bizCode}</span>
          </p>
        </div>
        <div className="flex gap-3 shrink-0">
          <Link href="/inventory">
            <Button variant="outline" size="sm">
              <Plus size={14} className="mr-1.5" /> Add Product
            </Button>
          </Link>
          <Link href="/orders">
            <Button size="sm">
              <ShoppingCart size={14} className="mr-1.5" /> Live Orders
            </Button>
          </Link>
        </div>
      </div>

      {statsLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader className="pb-2"><Skeleton className="h-4 w-24" /></CardHeader>
              <CardContent><Skeleton className="h-8 w-16 mb-1" /><Skeleton className="h-3 w-28" /></CardContent>
            </Card>
          ))}
        </div>
      ) : stats ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Revenue</CardTitle>
              <TrendingUp size={16} className="text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-green-600">{fmt(stats.deliveredRevenue)}</div>
              <p className="text-xs text-muted-foreground mt-1">From delivered orders</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Open Orders</CardTitle>
              <Clock size={16} className="text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono">{stats.openOrders}</div>
              <p className="text-xs text-muted-foreground mt-1">{stats.totalOrders} orders total</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Menu Items</CardTitle>
              <Package size={16} className="text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono">{stats.totalProducts}</div>
              <p className="text-xs text-muted-foreground mt-1">Active products</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Delivered</CardTitle>
              <CheckCircle2 size={16} className="text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono">{stats.ordersByStatus?.DELIVERED ?? 0}</div>
              <p className="text-xs text-muted-foreground mt-1">Completed orders</p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <ShoppingCart size={18} className="text-muted-foreground" /> Recent Orders
            </h2>
            <Link href="/orders">
              <Button variant="ghost" size="sm" className="text-xs">
                View all <ArrowRight size={12} className="ml-1" />
              </Button>
            </Link>
          </div>

          {ordersLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Card key={i}><CardContent className="p-4"><Skeleton className="h-14 w-full" /></CardContent></Card>
              ))}
            </div>
          ) : recentOrders.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                <ShoppingCart size={32} className="mx-auto mb-3 opacity-30" />
                <p className="font-medium">No orders yet</p>
                <p className="text-sm mt-1">Share your business code <span className="font-mono font-semibold">{bizCode}</span> to start receiving orders.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((order) => {
                const cfg = STATUS_CONFIG[order.status] ?? STATUS_CONFIG.NEW;
                return (
                  <Card key={order.id} className="hover:shadow-sm transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold text-sm truncate">{order.customer}</span>
                            {order.phone && <span className="text-xs text-muted-foreground">· {order.phone}</span>}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">
                            {order.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${cfg.bg} ${cfg.color}`}>
                            {cfg.label}
                          </span>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span className="font-mono font-semibold text-foreground">{fmt(order.total)}</span>
                            <span>·</span>
                            <span>{timeAgo(order.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <BarChart3 size={18} className="text-muted-foreground" /> Order Status
          </h2>
          {stats ? (
            <Card>
              <CardContent className="p-5 space-y-3">
                {Object.entries(STATUS_CONFIG).map(([status, cfg]) => {
                  const count = stats.ordersByStatus?.[status] ?? 0;
                  const total = stats.totalOrders || 1;
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div key={status}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className={`font-medium ${cfg.color}`}>{cfg.label}</span>
                        <span className="font-mono text-muted-foreground">{count}</span>
                      </div>
                      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, backgroundColor: status === "DELIVERED" ? "#22c55e" : status === "SHIPPED" ? "#a855f7" : status === "PACKED" ? "#f97316" : "#3b82f6" }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ) : (
            <Card><CardContent className="p-5"><Skeleton className="h-32 w-full" /></CardContent></Card>
          )}

          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-5 space-y-3">
              <div className="font-semibold text-sm">Share your business</div>
              <p className="text-xs text-muted-foreground">Customers can scan your QR code or enter your code to order.</p>
              <div className="bg-background rounded-lg border px-3 py-2 font-mono font-bold text-center text-lg tracking-widest">
                {bizCode}
              </div>
              <Link href="/setup-business">
                <Button variant="outline" size="sm" className="w-full text-xs">
                  Setup & QR Code <ArrowRight size={12} className="ml-1" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  return (
    <AdminLock>
      <DashboardContent />
    </AdminLock>
  );
}
