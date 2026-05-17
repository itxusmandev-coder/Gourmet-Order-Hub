import { useState } from "react";
import { SuperAdminLayout } from "@/components/super-admin-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, ExternalLink, Eye, EyeOff } from "lucide-react";

interface Restaurant {
  id: number;
  name: string;
  slug: string;
  description?: string;
  phone?: string;
  address?: string;
  active: boolean;
  createdAt: string;
}

interface RestaurantForm {
  name: string;
  slug: string;
  adminPassword: string;
  description: string;
  phone: string;
  address: string;
}

const emptyForm: RestaurantForm = { name: "", slug: "", adminPassword: "", description: "", phone: "", address: "" };

function useRestaurants() {
  return useQuery<Restaurant[]>({
    queryKey: ["super-admin-restaurants"],
    queryFn: () => fetch("/api/restaurants").then((r) => r.json()),
    refetchInterval: 30000,
  });
}

function RestaurantFormDialog({
  trigger,
  initial,
  onSave,
  title,
}: {
  trigger: React.ReactNode;
  initial?: RestaurantForm;
  onSave: (data: RestaurantForm) => Promise<void>;
  title: string;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<RestaurantForm>(initial ?? emptyForm);
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const set = (key: keyof RestaurantForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSave = async () => {
    setErr("");
    setSaving(true);
    try {
      await onSave(form);
      setOpen(false);
    } catch (e: any) {
      setErr(e.message ?? "Error saving");
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setForm(initial ?? emptyForm); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Restaurant Name *</Label>
              <Input value={form.name} onChange={set("name")} placeholder="Terra Lahore" />
            </div>
            <div className="space-y-1">
              <Label>URL Slug * <span className="text-xs text-muted-foreground">(unique)</span></Label>
              <Input value={form.slug} onChange={set("slug")} placeholder="terra-lahore" />
            </div>
          </div>
          <div className="space-y-1">
            <Label>Admin Password *</Label>
            <div className="relative">
              <Input
                type={showPass ? "text" : "password"}
                value={form.adminPassword}
                onChange={set("adminPassword")}
                placeholder="Strong password"
                className="pr-10"
              />
              <button type="button" onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-1">
            <Label>Description</Label>
            <Input value={form.description} onChange={set("description")} placeholder="About this restaurant" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Phone</Label>
              <Input value={form.phone} onChange={set("phone")} placeholder="+92-300-..." />
            </div>
            <div className="space-y-1">
              <Label>Address</Label>
              <Input value={form.address} onChange={set("address")} placeholder="City, Pakistan" />
            </div>
          </div>
          {err && <p className="text-sm text-destructive">{err}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !form.name || !form.slug || !form.adminPassword}>
              {saving ? "Saving..." : "Save Restaurant"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function SuperAdminDashboard() {
  const { data: restaurants = [], isLoading } = useRestaurants();
  const queryClient = useQueryClient();

  const create = useMutation({
    mutationFn: (data: RestaurantForm) =>
      fetch("/api/restaurants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then(async (r) => {
        if (!r.ok) throw new Error((await r.json()).error ?? "Error");
        return r.json();
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["super-admin-restaurants"] }),
  });

  const update = useMutation({
    mutationFn: ({ slug, data }: { slug: string; data: Partial<RestaurantForm> }) =>
      fetch(`/api/restaurants/${slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then(async (r) => {
        if (!r.ok) throw new Error((await r.json()).error ?? "Error");
        return r.json();
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["super-admin-restaurants"] }),
  });

  const remove = useMutation({
    mutationFn: (slug: string) =>
      fetch(`/api/restaurants/${slug}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["super-admin-restaurants"] }),
  });

  return (
    <SuperAdminLayout>
      <div className="p-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-serif font-bold">Restaurant Management</h1>
            <p className="text-muted-foreground mt-1">{restaurants.length} restaurant{restaurants.length !== 1 ? "s" : ""} registered</p>
          </div>
          <RestaurantFormDialog
            title="Create New Restaurant"
            trigger={<Button className="gap-2"><Plus className="w-4 h-4" /> Add Restaurant</Button>}
            onSave={(data) => create.mutateAsync(data)}
          />
        </div>

        <div className="bg-card rounded-xl border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Slug / URL</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell>
                </TableRow>
              ) : restaurants.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">No restaurants yet. Create the first one above.</TableCell>
                </TableRow>
              ) : (
                restaurants.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="font-semibold">{r.name}</div>
                      {r.description && <div className="text-xs text-muted-foreground">{r.description}</div>}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{r.slug}</code>
                        <a href={`/r/${r.slug}`} target="_blank" rel="noopener noreferrer"
                          className="text-muted-foreground hover:text-primary transition-colors">
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">{r.phone ?? "—"}</div>
                      <div className="text-xs text-muted-foreground">{r.address ?? "—"}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={r.active ? "bg-green-100 text-green-800 border-green-200" : "bg-red-100 text-red-800 border-red-200"}>
                        {r.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(r.createdAt).toLocaleDateString("en-PK", { day: "2-digit", month: "short", year: "numeric" })}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                          <a href={`/r/${r.slug}/admin`}><ExternalLink className="w-4 h-4" /></a>
                        </Button>
                        <RestaurantFormDialog
                          title={`Edit ${r.name}`}
                          trigger={<Button variant="ghost" size="icon" className="h-8 w-8"><Pencil className="w-4 h-4" /></Button>}
                          initial={{ name: r.name, slug: r.slug, adminPassword: "", description: r.description ?? "", phone: r.phone ?? "", address: r.address ?? "" }}
                          onSave={(data) => update.mutateAsync({ slug: r.slug, data })}
                        />
                        <Button
                          variant="ghost" size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => { if (confirm(`Delete "${r.name}"?`)) remove.mutate(r.slug); }}
                          disabled={r.slug === "terra"}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </SuperAdminLayout>
  );
}
