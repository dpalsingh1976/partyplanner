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
import { ArrowLeft, Plus, Trash2, Gift, Sparkles, Loader2, ExternalLink, Star, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const STATUS_COLORS: Record<string, string> = {
  available: "bg-green-100 text-green-700",
  reserved: "bg-yellow-100 text-yellow-700",
  purchased: "bg-blue-100 text-blue-700",
};

const PRIORITY_COLORS: Record<string, string> = {
  low: "bg-gray-100 text-gray-600",
  medium: "bg-blue-100 text-blue-700",
  high: "bg-orange-100 text-orange-700",
};

type GiftForm = {
  id?: number;
  itemName: string;
  description: string;
  category: string;
  estimatedPrice: string;
  productUrl: string;
  priority: "low" | "medium" | "high";
  notes: string;
};

const emptyForm = (): GiftForm => ({
  itemName: "", description: "", category: "", estimatedPrice: "", productUrl: "", priority: "medium", notes: "",
});

export default function Gifts() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const eventId = parseInt(params.id);
  const [open, setOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [form, setForm] = useState<GiftForm>(emptyForm());
  const [aiForm, setAiForm] = useState({ recipientAge: "", recipientInterests: "", budget: "", giftCount: "8" });
  const [generating, setGenerating] = useState(false);

  const utils = trpc.useUtils();
  const { data: event } = trpc.events.get.useQuery({ id: eventId });
  const { data: gifts, isLoading } = trpc.gifts.list.useQuery({ eventId });

  const upsert = trpc.gifts.upsert.useMutation({
    onSuccess: () => { toast.success("Gift saved"); setOpen(false); setForm(emptyForm()); utils.gifts.list.invalidate({ eventId }); },
    onError: e => toast.error(e.message),
  });
  const del = trpc.gifts.delete.useMutation({
    onSuccess: () => utils.gifts.list.invalidate({ eventId }),
  });
  const updateStatus = trpc.gifts.upsert.useMutation({
    onSuccess: () => utils.gifts.list.invalidate({ eventId }),
  });
  const generateAI = trpc.gifts.generateSuggestions.useMutation({
    onSuccess: (data) => {
      toast.success(`Generated ${data.count} gift suggestions!`);
      setAiOpen(false);
      setGenerating(false);
      utils.gifts.list.invalidate({ eventId });
    },
    onError: (e) => { toast.error(e.message); setGenerating(false); },
  });

  const handleAiGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    generateAI.mutate({
      eventId,
      recipientName: event?.birthdayPersonName ?? "Birthday Person",
      age: aiForm.recipientAge ? parseInt(aiForm.recipientAge) : (event?.birthdayPersonAge ?? undefined),
      interests: aiForm.recipientInterests || "general interests",
      budgetRange: aiForm.budget || undefined,
    });
  };

  const available = gifts?.filter(g => g.status === "available").length ?? 0;
  const reserved = gifts?.filter(g => g.status === "reserved").length ?? 0;
  const purchased = gifts?.filter(g => g.status === "purchased").length ?? 0;
  const aiSuggested = gifts?.filter(g => g.isAiSuggested).length ?? 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-background/95 backdrop-blur sticky top-0 z-40">
        <div className="container flex h-16 items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => setLocation(`/events/${eventId}`)} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <h1 className="font-semibold">Gift Registry</h1>
          <div className="ml-auto flex gap-2">
            <Dialog open={aiOpen} onOpenChange={setAiOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Sparkles className="h-4 w-4 mr-1" /> AI Suggestions
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" /> AI Gift Suggestions
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAiGenerate} className="space-y-4 mt-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Recipient Age</Label>
                      <Input type="number" placeholder={event?.birthdayPersonAge?.toString() ?? "7"} value={aiForm.recipientAge} onChange={e => setAiForm(f => ({ ...f, recipientAge: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Number of Gifts</Label>
                      <Input type="number" min="3" max="20" value={aiForm.giftCount} onChange={e => setAiForm(f => ({ ...f, giftCount: e.target.value }))} />
                    </div>
                    <div className="col-span-2 space-y-1.5">
                      <Label>Interests & Hobbies</Label>
                      <Textarea
                        placeholder="Loves dinosaurs, art, outdoor activities, LEGO, reading..."
                        value={aiForm.recipientInterests}
                        onChange={e => setAiForm(f => ({ ...f, recipientInterests: e.target.value }))}
                        rows={3}
                      />
                    </div>
                    <div className="col-span-2 space-y-1.5">
                      <Label>Budget Range</Label>
                      <Input placeholder="$20-$50 per gift" value={aiForm.budget} onChange={e => setAiForm(f => ({ ...f, budget: e.target.value }))} />
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={generating}>
                    {generating ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Generating suggestions...</> : <><Sparkles className="h-4 w-4 mr-2" /> Generate Suggestions</>}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
            <Dialog open={open} onOpenChange={v => { setOpen(v); if (!v) setForm(emptyForm()); }}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Add Gift</Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader><DialogTitle>Add Gift Item</DialogTitle></DialogHeader>
                <form onSubmit={e => { e.preventDefault(); upsert.mutate({ eventId, ...form }); }} className="space-y-4 mt-2">
                  <div className="space-y-1.5">
                    <Label>Gift Name *</Label>
                    <Input placeholder="LEGO Star Wars Set" value={form.itemName} onChange={e => setForm(f => ({ ...f, itemName: e.target.value }))} required />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Category</Label>
                      <Input placeholder="Toys, Books, Games..." value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Estimated Price ($)</Label>
                      <Input type="number" placeholder="45" value={form.estimatedPrice} onChange={e => setForm(f => ({ ...f, estimatedPrice: e.target.value }))} />
                    </div>
                    <div className="col-span-2 space-y-1.5">
                      <Label>Priority</Label>
                      <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v as GiftForm["priority"] }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {["low", "medium", "high"].map(p => <SelectItem key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Description</Label>
                    <Textarea placeholder="Brief description..." value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Product URL</Label>
                    <Input placeholder="https://amazon.com/..." value={form.productUrl} onChange={e => setForm(f => ({ ...f, productUrl: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Notes</Label>
                    <Input placeholder="Size, color preference..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                  </div>
                  <Button type="submit" className="w-full" disabled={upsert.isPending}>Save Gift</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="container py-8 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total Items", value: gifts?.length ?? 0, color: "" },
            { label: "Available", value: available, color: "text-green-600" },
            { label: "Reserved", value: reserved, color: "text-yellow-600" },
            { label: "Purchased", value: purchased, color: "text-blue-600" },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="pt-4 pb-3">
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1,2,3,4].map(i => <div key={i} className="h-40 bg-muted rounded-xl animate-pulse" />)}
          </div>
        ) : gifts?.length === 0 ? (
          <div className="text-center py-24 border-2 border-dashed rounded-2xl">
            <Gift className="h-16 w-16 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No gifts yet</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Let AI suggest personalized gifts based on the birthday person's interests, or add items manually.
            </p>
            <div className="flex gap-3 justify-center">
              <Button onClick={() => setAiOpen(true)}>
                <Sparkles className="h-4 w-4 mr-2" /> Get AI Suggestions
              </Button>
              <Button variant="outline" onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-2" /> Add Manually</Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {gifts?.map(gift => (
              <Card key={gift.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {gift.isAiSuggested && (
                          <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />
                        )}
                        <CardTitle className="text-sm leading-tight">{gift.itemName}</CardTitle>
                      </div>
                      {gift.category && <p className="text-xs text-muted-foreground mt-0.5">{gift.category}</p>}
                    </div>
                    <button onClick={() => del.mutate({ id: gift.id, eventId })} className="text-muted-foreground hover:text-destructive shrink-0">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {gift.description && (
                    <p className="text-xs text-muted-foreground leading-relaxed">{gift.description}</p>
                  )}
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className={`text-xs ${STATUS_COLORS[gift.status]}`} variant="secondary">{gift.status}</Badge>
                    <Badge className={`text-xs ${PRIORITY_COLORS[gift.priority]}`} variant="secondary">{gift.priority} priority</Badge>
                    {gift.estimatedPrice && (
                      <span className="text-sm font-semibold">${parseFloat(gift.estimatedPrice).toFixed(0)}</span>
                    )}
                  </div>
                  {gift.notes && <p className="text-xs text-muted-foreground italic">{gift.notes}</p>}
                  {gift.reservedBy && (
                    <p className="text-xs text-muted-foreground">Reserved by: <span className="font-medium">{gift.reservedBy}</span></p>
                  )}
                  <div className="flex items-center gap-2 pt-1">
                    <Select value={gift.status} onValueChange={v => updateStatus.mutate({ id: gift.id, eventId, itemName: gift.itemName, status: v as "available" | "reserved" | "purchased" })}>
                      <SelectTrigger className="h-7 text-xs flex-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {["available", "reserved", "purchased"].map(s => (
                          <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {gift.productUrl && (
                      <a href={gift.productUrl} target="_blank" rel="noreferrer">
                        <Button variant="ghost" size="icon" className="h-7 w-7">
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
