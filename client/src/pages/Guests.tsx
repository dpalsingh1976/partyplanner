import { trpc } from "@/lib/trpc";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, Plus, Trash2, Users, CheckCircle2, XCircle, Clock, HelpCircle, Edit2, Mail, Phone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const RSVP_COLORS: Record<string, string> = {
  pending: "bg-gray-100 text-gray-600",
  attending: "bg-green-100 text-green-700",
  declined: "bg-red-100 text-red-700",
  maybe: "bg-yellow-100 text-yellow-700",
};

const RSVP_ICONS: Record<string, React.ElementType> = {
  pending: Clock,
  attending: CheckCircle2,
  declined: XCircle,
  maybe: HelpCircle,
};

type GuestForm = {
  id?: number;
  name: string;
  email: string;
  phone: string;
  rsvpStatus: "pending" | "attending" | "declined" | "maybe";
  plusOne: boolean;
  plusOneName: string;
  dietaryRestrictions: string;
  ageGroup: string;
  notes: string;
};

const emptyForm = (): GuestForm => ({
  name: "", email: "", phone: "", rsvpStatus: "pending",
  plusOne: false, plusOneName: "", dietaryRestrictions: "", ageGroup: "", notes: "",
});

export default function Guests() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const eventId = parseInt(params.id);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<GuestForm>(emptyForm());
  const [filter, setFilter] = useState<string>("all");

  const utils = trpc.useUtils();
  const { data: guests, isLoading } = trpc.guests.list.useQuery({ eventId });
  const upsert = trpc.guests.upsert.useMutation({
    onSuccess: () => { toast.success("Guest saved"); setOpen(false); setForm(emptyForm()); utils.guests.list.invalidate({ eventId }); },
    onError: e => toast.error(e.message),
  });
  const del = trpc.guests.delete.useMutation({
    onSuccess: () => utils.guests.list.invalidate({ eventId }),
  });
  const updateRsvp = trpc.guests.upsert.useMutation({
    onSuccess: () => utils.guests.list.invalidate({ eventId }),
  });

  const openEdit = (g: NonNullable<typeof guests>[number]) => {
    setForm({
      id: g.id,
      name: g.name,
      email: g.email ?? "",
      phone: g.phone ?? "",
      rsvpStatus: g.rsvpStatus as GuestForm["rsvpStatus"],
      plusOne: g.plusOne ?? false,
      plusOneName: g.plusOneName ?? "",
      dietaryRestrictions: g.dietaryRestrictions ?? "",
      ageGroup: "",
      notes: g.notes ?? "",
    });
    setOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    upsert.mutate({ eventId, ...form });
  };

  const filtered = filter === "all" ? guests : guests?.filter(g => g.rsvpStatus === filter);

  const attending = guests?.filter(g => g.rsvpStatus === "attending").length ?? 0;
  const declined = guests?.filter(g => g.rsvpStatus === "declined").length ?? 0;
  const pending = guests?.filter(g => g.rsvpStatus === "pending").length ?? 0;
  const withPlusOne = guests?.filter(g => g.plusOne && g.rsvpStatus === "attending").length ?? 0;
  const totalAttending = attending + withPlusOne;
  const dietary = guests?.filter(g => g.dietaryRestrictions && g.dietaryRestrictions.trim()).length ?? 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-background/95 backdrop-blur sticky top-0 z-40">
        <div className="container flex h-16 items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => setLocation(`/events/${eventId}`)} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <h1 className="font-semibold">Smart RSVP</h1>
          <div className="ml-auto">
            <Dialog open={open} onOpenChange={v => { setOpen(v); if (!v) setForm(emptyForm()); }}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Add Guest</Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader><DialogTitle>{form.id ? "Edit" : "Add"} Guest</DialogTitle></DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 mt-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2 space-y-1.5">
                      <Label>Full Name *</Label>
                      <Input placeholder="Sarah Johnson" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Email</Label>
                      <Input type="email" placeholder="sarah@email.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Phone</Label>
                      <Input placeholder="(555) 123-4567" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>RSVP Status</Label>
                      <Select value={form.rsvpStatus} onValueChange={v => setForm(f => ({ ...f, rsvpStatus: v as GuestForm["rsvpStatus"] }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {["pending", "attending", "declined", "maybe"].map(s => (
                            <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Age Group</Label>
                      <Input placeholder="adult, child, teen" value={form.ageGroup} onChange={e => setForm(f => ({ ...f, ageGroup: e.target.value }))} />
                    </div>
                    <div className="col-span-2 space-y-1.5">
                      <Label>Dietary Restrictions</Label>
                      <Input placeholder="vegetarian, nut allergy, gluten-free..." value={form.dietaryRestrictions} onChange={e => setForm(f => ({ ...f, dietaryRestrictions: e.target.value }))} />
                    </div>
                    <div className="flex items-center gap-3">
                      <Switch checked={form.plusOne} onCheckedChange={v => setForm(f => ({ ...f, plusOne: v }))} id="plus-one" />
                      <Label htmlFor="plus-one">Plus One</Label>
                    </div>
                    {form.plusOne && (
                      <div className="space-y-1.5">
                        <Label>Plus One Name</Label>
                        <Input placeholder="Partner's name" value={form.plusOneName} onChange={e => setForm(f => ({ ...f, plusOneName: e.target.value }))} />
                      </div>
                    )}
                    <div className="col-span-2 space-y-1.5">
                      <Label>Notes</Label>
                      <Input placeholder="Any special notes..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={upsert.isPending}>Save Guest</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="container py-8 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { label: "Total Invited", value: guests?.length ?? 0, color: "" },
            { label: "Attending", value: attending, color: "text-green-600" },
            { label: "Total w/ +1", value: totalAttending, color: "text-blue-600" },
            { label: "Declined", value: declined, color: "text-red-600" },
            { label: "Dietary Needs", value: dietary, color: "text-orange-600" },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="pt-4 pb-3">
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filter */}
        <div className="flex gap-2 flex-wrap">
          {["all", "attending", "pending", "maybe", "declined"].map(f => (
            <Button
              key={f}
              variant={filter === f ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter(f)}
              className="capitalize"
            >
              {f === "all" ? `All (${guests?.length ?? 0})` : `${f.charAt(0).toUpperCase() + f.slice(1)} (${guests?.filter(g => g.rsvpStatus === f).length ?? 0})`}
            </Button>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-muted rounded-xl animate-pulse" />)}</div>
        ) : filtered?.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed rounded-2xl">
            <Users className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No guests {filter !== "all" ? `with status "${filter}"` : "yet"}</h3>
            {filter === "all" && (
              <Button onClick={() => setOpen(true)} className="mt-4"><Plus className="h-4 w-4 mr-2" /> Add First Guest</Button>
            )}
          </div>
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {filtered?.map(guest => {
                  const RsvpIcon = RSVP_ICONS[guest.rsvpStatus] ?? Clock;
                  return (
                    <div key={guest.id} className="flex items-center gap-3 p-4 hover:bg-muted/30 transition-colors">
                      <div className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 ${RSVP_COLORS[guest.rsvpStatus]}`}>
                        <RsvpIcon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm">{guest.name}</span>
                          {guest.plusOne && guest.rsvpStatus === "attending" && (
                            <Badge variant="secondary" className="text-xs">+1{guest.plusOneName ? `: ${guest.plusOneName}` : ""}</Badge>
                          )}

                        </div>
                        <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground flex-wrap">
                          {guest.email && <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{guest.email}</span>}
                          {guest.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{guest.phone}</span>}
                          {guest.dietaryRestrictions && (
                            <Badge variant="secondary" className="text-xs bg-orange-50 text-orange-700">{guest.dietaryRestrictions}</Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Select value={guest.rsvpStatus} onValueChange={v => updateRsvp.mutate({ id: guest.id, eventId, name: guest.name, rsvpStatus: v as "pending" | "attending" | "declined" | "maybe" })}>
                          <SelectTrigger className="h-8 text-xs w-28">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {["pending", "attending", "declined", "maybe"].map(s => (
                              <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <button onClick={() => openEdit(guest)} className="text-muted-foreground hover:text-foreground p-1">
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => del.mutate({ id: guest.id, eventId })} className="text-muted-foreground hover:text-destructive p-1">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
