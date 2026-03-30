import { trpc } from "@/lib/trpc";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, Plus, Trash2, Phone, Mail, Globe, Edit2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const BOOKING_STATUS_COLORS: Record<string, string> = {
  researching: "bg-gray-100 text-gray-700",
  contacted: "bg-blue-100 text-blue-700",
  quoted: "bg-yellow-100 text-yellow-700",
  booked: "bg-purple-100 text-purple-700",
  confirmed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

const VENDOR_CATEGORIES = ["Venue", "Catering", "Photography", "Entertainment", "Decorations", "Cake", "DJ/Music", "Transportation", "Florist", "Other"];

type VendorForm = {
  id?: number;
  name: string;
  category: string;
  contactName: string;
  email: string;
  phone: string;
  website: string;
  quoteAmount: string;
  finalAmount: string;
  depositAmount: string;
  depositPaid: boolean;
  bookingStatus: string;
  notes: string;
};

const emptyForm = (): VendorForm => ({
  name: "", category: "", contactName: "", email: "", phone: "", website: "",
  quoteAmount: "", finalAmount: "", depositAmount: "", depositPaid: false,
  bookingStatus: "researching", notes: "",
});

export default function Vendors() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const eventId = parseInt(params.id);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<VendorForm>(emptyForm());

  const utils = trpc.useUtils();
  const { data: vendors, isLoading } = trpc.vendors.list.useQuery({ eventId });
  const upsert = trpc.vendors.upsert.useMutation({
    onSuccess: () => { toast.success("Vendor saved"); setOpen(false); setForm(emptyForm()); utils.vendors.list.invalidate({ eventId }); },
    onError: e => toast.error(e.message),
  });
  const del = trpc.vendors.delete.useMutation({
    onSuccess: () => { toast.success("Vendor removed"); utils.vendors.list.invalidate({ eventId }); },
  });

  const openEdit = (v: typeof vendors extends (infer T)[] | undefined ? T : never) => {
    if (!v) return;
    setForm({
      id: v.id,
      name: v.name,
      category: v.category ?? "",
      contactName: v.contactName ?? "",
      email: v.email ?? "",
      phone: v.phone ?? "",
      website: v.website ?? "",
      quoteAmount: v.quoteAmount ?? "",
      finalAmount: v.finalAmount ?? "",
      depositAmount: v.depositAmount ?? "",
      depositPaid: v.depositPaid ?? false,
      bookingStatus: v.bookingStatus,
      notes: v.notes ?? "",
    });
    setOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    upsert.mutate({
      ...form,
      eventId,
      email: form.email || undefined,
      bookingStatus: form.bookingStatus as "researching" | "contacted" | "quoted" | "booked" | "confirmed" | "cancelled",
    });
  };

  const totalQuoted = vendors?.reduce((s, v) => s + (v.quoteAmount ? parseFloat(v.quoteAmount) : 0), 0) ?? 0;
  const totalBooked = vendors?.filter(v => ["booked", "confirmed"].includes(v.bookingStatus)).length ?? 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-background/95 backdrop-blur sticky top-0 z-40">
        <div className="container flex h-16 items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => setLocation(`/events/${eventId}`)} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <h1 className="font-semibold">Vendor Management</h1>
          <div className="ml-auto">
            <Dialog open={open} onOpenChange={v => { setOpen(v); if (!v) setForm(emptyForm()); }}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Add Vendor</Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader><DialogTitle>{form.id ? "Edit" : "Add"} Vendor</DialogTitle></DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 mt-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2 space-y-1.5">
                      <Label>Vendor Name *</Label>
                      <Input placeholder="Happy Events Co." value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Category</Label>
                      <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                        <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                        <SelectContent>{VENDOR_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Booking Status</Label>
                      <Select value={form.bookingStatus} onValueChange={v => setForm(f => ({ ...f, bookingStatus: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {["researching", "contacted", "quoted", "booked", "confirmed", "cancelled"].map(s => (
                            <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Contact Name</Label>
                      <Input placeholder="Jane Smith" value={form.contactName} onChange={e => setForm(f => ({ ...f, contactName: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Email</Label>
                      <Input type="email" placeholder="vendor@email.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Phone</Label>
                      <Input placeholder="(555) 123-4567" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Website</Label>
                      <Input placeholder="https://..." value={form.website} onChange={e => setForm(f => ({ ...f, website: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Quote Amount ($)</Label>
                      <Input type="number" placeholder="800" value={form.quoteAmount} onChange={e => setForm(f => ({ ...f, quoteAmount: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Final Amount ($)</Label>
                      <Input type="number" placeholder="750" value={form.finalAmount} onChange={e => setForm(f => ({ ...f, finalAmount: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Deposit Amount ($)</Label>
                      <Input type="number" placeholder="200" value={form.depositAmount} onChange={e => setForm(f => ({ ...f, depositAmount: e.target.value }))} />
                    </div>
                    <div className="flex items-center gap-3 pt-6">
                      <Switch checked={form.depositPaid} onCheckedChange={v => setForm(f => ({ ...f, depositPaid: v }))} id="deposit-paid" />
                      <Label htmlFor="deposit-paid">Deposit Paid</Label>
                    </div>
                    <div className="col-span-2 space-y-1.5">
                      <Label>Notes</Label>
                      <Textarea placeholder="Additional notes..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={upsert.isPending}>Save Vendor</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="container py-8 space-y-6">
        {/* Summary */}
        <div className="grid grid-cols-3 gap-4">
          <Card><CardContent className="pt-5 pb-4"><p className="text-xs text-muted-foreground mb-1">Total Vendors</p><p className="text-2xl font-bold">{vendors?.length ?? 0}</p></CardContent></Card>
          <Card><CardContent className="pt-5 pb-4"><p className="text-xs text-muted-foreground mb-1">Booked/Confirmed</p><p className="text-2xl font-bold text-green-600">{totalBooked}</p></CardContent></Card>
          <Card><CardContent className="pt-5 pb-4"><p className="text-xs text-muted-foreground mb-1">Total Quoted</p><p className="text-2xl font-bold">${totalQuoted.toLocaleString()}</p></CardContent></Card>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1,2,3].map(i => <div key={i} className="h-40 bg-muted rounded-xl animate-pulse" />)}
          </div>
        ) : vendors?.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed rounded-2xl">
            <p className="text-muted-foreground mb-4">No vendors added yet</p>
            <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-2" /> Add First Vendor</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {vendors?.map(v => (
              <Card key={v.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{v.name}</CardTitle>
                      {v.category && <p className="text-xs text-muted-foreground mt-0.5">{v.category}</p>}
                    </div>
                    <div className="flex items-center gap-1">
                      <Badge className={`text-xs ${BOOKING_STATUS_COLORS[v.bookingStatus]}`} variant="secondary">
                        {v.bookingStatus}
                      </Badge>
                      <button onClick={() => openEdit(v)} className="text-muted-foreground hover:text-foreground p-1">
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => del.mutate({ id: v.id, eventId })} className="text-muted-foreground hover:text-destructive p-1">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {v.contactName && <p className="font-medium">{v.contactName}</p>}
                  <div className="flex flex-wrap gap-3 text-muted-foreground">
                    {v.email && <a href={`mailto:${v.email}`} className="flex items-center gap-1 hover:text-foreground"><Mail className="h-3.5 w-3.5" />{v.email}</a>}
                    {v.phone && <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{v.phone}</span>}
                    {v.website && <a href={v.website} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-foreground"><Globe className="h-3.5 w-3.5" />Website</a>}
                  </div>
                  <div className="flex flex-wrap gap-4 pt-1 border-t">
                    {v.quoteAmount && <div><span className="text-muted-foreground">Quote: </span><span className="font-medium">${parseFloat(v.quoteAmount).toLocaleString()}</span></div>}
                    {v.finalAmount && <div><span className="text-muted-foreground">Final: </span><span className="font-medium">${parseFloat(v.finalAmount).toLocaleString()}</span></div>}
                    {v.depositAmount && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-muted-foreground">Deposit: </span>
                        <span className="font-medium">${parseFloat(v.depositAmount).toLocaleString()}</span>
                        <Badge variant="secondary" className={v.depositPaid ? "bg-green-100 text-green-700 text-xs" : "bg-red-100 text-red-700 text-xs"}>
                          {v.depositPaid ? "Paid" : "Unpaid"}
                        </Badge>
                      </div>
                    )}
                  </div>
                  {v.notes && <p className="text-xs text-muted-foreground italic">{v.notes}</p>}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
