import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import {
  Calendar,
  DollarSign,
  MapPin,
  PartyPopper,
  Plus,
  Users,
  ArrowRight,
  Cake,
  Clock,
} from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

const statusColors: Record<string, string> = {
  planning: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-green-100 text-green-800",
  completed: "bg-blue-100 text-blue-800",
  cancelled: "bg-red-100 text-red-800",
};

export default function Events() {
  const { user, loading } = useAuth();
  const [, setLocation] = useLocation();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    eventDate: "",
    location: "",
    guestCount: "",
    totalBudget: "",
    birthdayPersonName: "",
    birthdayPersonAge: "",
  });

  const { data: events, isLoading, refetch } = trpc.events.list.useQuery();
  const createEvent = trpc.events.create.useMutation({
    onSuccess: () => {
      toast.success("Event created!");
      setOpen(false);
      setForm({ title: "", description: "", eventDate: "", location: "", guestCount: "", totalBudget: "", birthdayPersonName: "", birthdayPersonAge: "" });
      refetch();
    },
    onError: (e) => toast.error(e.message),
  });

  if (loading) return <div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>;

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center space-y-4">
          <PartyPopper className="h-12 w-12 text-primary mx-auto" />
          <h2 className="text-xl font-semibold">Sign in to manage your events</h2>
          <Button onClick={() => window.location.href = getLoginUrl()}>Sign In</Button>
        </div>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createEvent.mutate({
      title: form.title,
      description: form.description || undefined,
      eventDate: form.eventDate ? new Date(form.eventDate) : undefined,
      location: form.location || undefined,
      guestCount: form.guestCount ? parseInt(form.guestCount) : undefined,
      totalBudget: form.totalBudget || undefined,
      birthdayPersonName: form.birthdayPersonName || undefined,
      birthdayPersonAge: form.birthdayPersonAge ? parseInt(form.birthdayPersonAge) : undefined,
    });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-background/95 backdrop-blur sticky top-0 z-40">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setLocation("/")}>
            <PartyPopper className="h-5 w-5 text-primary" />
            <span className="font-bold text-base tracking-tight">PartyPilot</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:block">
              Welcome, {user.name?.split(" ")[0]}
            </span>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-1" /> New Event
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>Create New Event</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 mt-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2 space-y-1.5">
                      <Label>Event Title *</Label>
                      <Input placeholder="Emma's 7th Birthday Party" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Birthday Person</Label>
                      <Input placeholder="Emma" value={form.birthdayPersonName} onChange={e => setForm(f => ({ ...f, birthdayPersonName: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Their Age</Label>
                      <Input type="number" placeholder="7" value={form.birthdayPersonAge} onChange={e => setForm(f => ({ ...f, birthdayPersonAge: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Event Date</Label>
                      <Input type="datetime-local" value={form.eventDate} onChange={e => setForm(f => ({ ...f, eventDate: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Guest Count</Label>
                      <Input type="number" placeholder="25" value={form.guestCount} onChange={e => setForm(f => ({ ...f, guestCount: e.target.value }))} />
                    </div>
                    <div className="col-span-2 space-y-1.5">
                      <Label>Location</Label>
                      <Input placeholder="123 Party Lane, Springfield" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
                    </div>
                    <div className="col-span-2 space-y-1.5">
                      <Label>Total Budget ($)</Label>
                      <Input type="number" placeholder="1500" value={form.totalBudget} onChange={e => setForm(f => ({ ...f, totalBudget: e.target.value }))} />
                    </div>
                    <div className="col-span-2 space-y-1.5">
                      <Label>Description</Label>
                      <Textarea placeholder="A magical unicorn party..." value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} />
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={createEvent.isPending}>
                    {createEvent.isPending ? "Creating..." : "Create Event"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="container py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight">My Events</h1>
          <p className="text-muted-foreground mt-1">Manage all your birthday party plans</p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="rounded-xl border bg-card p-6 animate-pulse">
                <div className="h-5 bg-muted rounded w-3/4 mb-3" />
                <div className="h-4 bg-muted rounded w-1/2 mb-6" />
                <div className="h-4 bg-muted rounded w-full mb-2" />
                <div className="h-4 bg-muted rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : events?.length === 0 ? (
          <div className="text-center py-24 border-2 border-dashed rounded-2xl">
            <Cake className="h-16 w-16 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No events yet</h3>
            <p className="text-muted-foreground mb-6">Create your first birthday party event to get started</p>
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4 mr-2" /> Create Your First Event
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events?.map(event => (
              <Card
                key={event.id}
                className="cursor-pointer hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 group"
                onClick={() => setLocation(`/events/${event.id}`)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base leading-tight">{event.title}</CardTitle>
                    <Badge className={`text-xs shrink-0 ${statusColors[event.status]}`} variant="secondary">
                      {event.status}
                    </Badge>
                  </div>
                  {event.birthdayPersonName && (
                    <CardDescription className="flex items-center gap-1.5">
                      <Cake className="h-3.5 w-3.5" />
                      {event.birthdayPersonName}{event.birthdayPersonAge ? `, turning ${event.birthdayPersonAge}` : ""}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent className="space-y-2">
                  {event.eventDate && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      {new Date(event.eventDate).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
                    </div>
                  )}
                  {event.location && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{event.location}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    {event.guestCount ? (
                      <div className="flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5" />
                        {event.guestCount} guests
                      </div>
                    ) : null}
                    {event.totalBudget && parseFloat(event.totalBudget) > 0 ? (
                      <div className="flex items-center gap-1.5">
                        <DollarSign className="h-3.5 w-3.5" />
                        ${parseFloat(event.totalBudget).toLocaleString()}
                      </div>
                    ) : null}
                  </div>
                  <div className="pt-2 flex items-center justify-between">
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {new Date(event.createdAt).toLocaleDateString()}
                    </div>
                    <ArrowRight className="h-4 w-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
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
