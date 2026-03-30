import { trpc } from "@/lib/trpc";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, MessageSquare, Users, Building2, Megaphone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";

const MSG_TYPE_COLORS: Record<string, string> = {
  announcement: "bg-blue-100 text-blue-700",
  reminder: "bg-yellow-100 text-yellow-700",
  invitation: "bg-purple-100 text-purple-700",
  update: "bg-green-100 text-green-700",
  direct: "bg-gray-100 text-gray-700",
};

const RECIPIENT_ICONS: Record<string, React.ElementType> = {
  all_guests: Users,
  specific_guest: MessageSquare,
  vendor: Building2,
  team: Megaphone,
};

export default function Communication() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const eventId = parseInt(params.id);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    subject: "",
    content: "",
    recipientType: "all_guests" as "all_guests" | "specific_guest" | "vendor" | "team",
    messageType: "announcement" as "announcement" | "reminder" | "invitation" | "update" | "direct",
  });

  const utils = trpc.useUtils();
  const { data: messages, isLoading } = trpc.communication.list.useQuery({ eventId });
  const send = trpc.communication.send.useMutation({
    onSuccess: () => {
      toast.success("Message sent");
      setOpen(false);
      setForm({ subject: "", content: "", recipientType: "all_guests", messageType: "announcement" });
      utils.communication.list.invalidate({ eventId });
    },
    onError: e => toast.error(e.message),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    send.mutate({ eventId, ...form });
  };

  const grouped = messages?.reduce((acc, msg) => {
    const type = msg.messageType;
    if (!acc[type]) acc[type] = [];
    acc[type].push(msg);
    return acc;
  }, {} as Record<string, typeof messages>) ?? {};

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-background/95 backdrop-blur sticky top-0 z-40">
        <div className="container flex h-16 items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => setLocation(`/events/${eventId}`)} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <h1 className="font-semibold">Communication Hub</h1>
          <div className="ml-auto">
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="h-4 w-4 mr-1" /> New Message</Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader><DialogTitle>Send Message</DialogTitle></DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 mt-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Send To</Label>
                      <Select value={form.recipientType} onValueChange={v => setForm(f => ({ ...f, recipientType: v as typeof form.recipientType }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all_guests">All Guests</SelectItem>
                          <SelectItem value="vendor">Vendors</SelectItem>
                          <SelectItem value="team">Team</SelectItem>
                          <SelectItem value="specific_guest">Specific Guest</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Message Type</Label>
                      <Select value={form.messageType} onValueChange={v => setForm(f => ({ ...f, messageType: v as typeof form.messageType }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {["announcement", "reminder", "invitation", "update", "direct"].map(t => (
                            <SelectItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Subject</Label>
                    <Input placeholder="Party update for everyone!" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Message *</Label>
                    <Textarea placeholder="Write your message here..." value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} rows={5} required />
                  </div>
                  <Button type="submit" className="w-full" disabled={send.isPending}>
                    {send.isPending ? "Sending..." : "Send Message"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="container py-8 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: "Total Messages", value: messages?.length ?? 0 },
            { label: "Announcements", value: messages?.filter(m => m.messageType === "announcement").length ?? 0 },
            { label: "Reminders", value: messages?.filter(m => m.messageType === "reminder").length ?? 0 },
            { label: "Invitations", value: messages?.filter(m => m.messageType === "invitation").length ?? 0 },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="pt-4 pb-3">
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="text-2xl font-bold mt-1">{s.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-24 bg-muted rounded-xl animate-pulse" />)}</div>
        ) : messages?.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed rounded-2xl">
            <MessageSquare className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No messages yet</h3>
            <p className="text-muted-foreground mb-6">Send your first message to guests or vendors</p>
            <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-2" /> Send First Message</Button>
          </div>
        ) : (
          <div className="space-y-3">
            {messages?.map(msg => {
              const RecipientIcon = RECIPIENT_ICONS[msg.recipientType] ?? MessageSquare;
              return (
                <Card key={msg.id} className="hover:shadow-sm transition-shadow">
                  <CardContent className="pt-4 pb-4">
                    <div className="flex items-start gap-3">
                      <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <RecipientIcon className="h-4 w-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div>
                            {msg.subject && <p className="font-medium text-sm">{msg.subject}</p>}
                            <div className="flex items-center gap-2 mt-0.5">
                              <Badge className={`text-xs ${MSG_TYPE_COLORS[msg.messageType]}`} variant="secondary">
                                {msg.messageType}
                              </Badge>
                              <span className="text-xs text-muted-foreground">→ {msg.recipientType.replace("_", " ")}</span>
                              <span className="text-xs text-muted-foreground">from {msg.senderName ?? "Host"}</span>
                            </div>
                          </div>
                          <span className="text-xs text-muted-foreground shrink-0">
                            {new Date(msg.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{msg.content}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
