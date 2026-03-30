import { trpc } from "@/lib/trpc";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Calendar,
  DollarSign,
  Gift,
  MapPin,
  MessageSquare,
  Music,
  Palette,
  Star,
  Users,
  CheckCircle,
  Clock,
  PartyPopper,
  Cake,
  MoreHorizontal,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

const featureCards = [
  {
    icon: DollarSign,
    title: "Budget Planner",
    description: "Track spending across categories",
    path: "budget",
    color: "bg-emerald-100 text-emerald-700",
    badge: null,
  },
  {
    icon: Users,
    title: "Vendor Management",
    description: "Quotes, bookings & payments",
    path: "vendors",
    color: "bg-blue-100 text-blue-700",
    badge: null,
  },
  {
    icon: CheckCircle,
    title: "Logistics Timeline",
    description: "Tasks & AI-generated checklist",
    path: "logistics",
    color: "bg-orange-100 text-orange-700",
    badge: "AI",
  },
  {
    icon: MessageSquare,
    title: "Communication Hub",
    description: "Messages to guests & vendors",
    path: "communication",
    color: "bg-cyan-100 text-cyan-700",
    badge: null,
  },
  {
    icon: Palette,
    title: "AI Theme Designer",
    description: "Generate visual themes & palettes",
    path: "themes",
    color: "bg-purple-100 text-purple-700",
    badge: "AI",
  },
  {
    icon: Star,
    title: "Smart RSVP",
    description: "Guest list & dietary tracking",
    path: "guests",
    color: "bg-pink-100 text-pink-700",
    badge: null,
  },
  {
    icon: Clock,
    title: "Party Flow",
    description: "Minute-by-minute schedule",
    path: "flow",
    color: "bg-indigo-100 text-indigo-700",
    badge: "AI",
  },
  {
    icon: Gift,
    title: "Gift Registry",
    description: "AI gift suggestions & tracking",
    path: "gifts",
    color: "bg-rose-100 text-rose-700",
    badge: "AI",
  },
];

const statusColors: Record<string, string> = {
  planning: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-green-100 text-green-800",
  completed: "bg-blue-100 text-blue-800",
  cancelled: "bg-red-100 text-red-800",
};

export default function EventDetail() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const eventId = parseInt(params.id);

  const { data: event, isLoading } = trpc.events.get.useQuery({ id: eventId });
  const deleteEvent = trpc.events.delete.useMutation({
    onSuccess: () => {
      toast.success("Event deleted");
      setLocation("/events");
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container py-8 space-y-6">
          <div className="h-8 bg-muted rounded w-48 animate-pulse" />
          <div className="h-32 bg-muted rounded-xl animate-pulse" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1,2,3,4,5,6,7,8].map(i => <div key={i} className="h-28 bg-muted rounded-xl animate-pulse" />)}
          </div>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center space-y-4">
          <h2 className="text-xl font-semibold">Event not found</h2>
          <Button variant="outline" onClick={() => setLocation("/events")}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Events
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-background/95 backdrop-blur sticky top-0 z-40">
        <div className="container flex h-16 items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => setLocation("/events")} className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Events</span>
          </Button>
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setLocation("/")}>
            <PartyPopper className="h-4 w-4 text-primary" />
            <span className="font-bold text-sm tracking-tight hidden sm:block">PartyPilot</span>
          </div>
        </div>
      </div>

      <div className="container py-8">
        {/* Event Header Card */}
        <div className="rounded-2xl border bg-card p-6 mb-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-start gap-4">
              <div className="h-14 w-14 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Cake className="h-7 w-7 text-primary" />
              </div>
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-2xl font-bold tracking-tight">{event.title}</h1>
                  <Badge className={statusColors[event.status]} variant="secondary">
                    {event.status}
                  </Badge>
                </div>
                {event.birthdayPersonName && (
                  <p className="text-muted-foreground mt-1">
                    Celebrating {event.birthdayPersonName}
                    {event.birthdayPersonAge ? `, turning ${event.birthdayPersonAge}` : ""}
                  </p>
                )}
                {event.description && (
                  <p className="text-sm text-muted-foreground mt-1">{event.description}</p>
                )}
              </div>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={() => {
                    if (confirm("Delete this event and all its data?")) {
                      deleteEvent.mutate({ id: eventId });
                    }
                  }}
                >
                  Delete Event
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Event Meta */}
          <div className="flex flex-wrap gap-4 mt-5 pt-5 border-t">
            {event.eventDate && (
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">
                  {new Date(event.eventDate).toLocaleDateString("en-US", {
                    weekday: "long", month: "long", day: "numeric", year: "numeric",
                  })}
                </span>
              </div>
            )}
            {event.location && (
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span>{event.location}</span>
              </div>
            )}
            {event.guestCount ? (
              <div className="flex items-center gap-2 text-sm">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span>{event.guestCount} guests</span>
              </div>
            ) : null}
            {event.totalBudget && parseFloat(event.totalBudget) > 0 ? (
              <div className="flex items-center gap-2 text-sm">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                <span>${parseFloat(event.totalBudget).toLocaleString()} budget</span>
              </div>
            ) : null}
            {event.theme && (
              <div className="flex items-center gap-2 text-sm">
                <Music className="h-4 w-4 text-muted-foreground" />
                <span>{event.theme}</span>
              </div>
            )}
          </div>
        </div>

        {/* Feature Grid */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Planning Tools</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {featureCards.map((feature) => (
              <Card
                key={feature.path}
                className="cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group"
                onClick={() => setLocation(`/events/${eventId}/${feature.path}`)}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${feature.color}`}>
                      <feature.icon className="h-4.5 w-4.5" />
                    </div>
                    {feature.badge && (
                      <Badge variant="secondary" className="text-xs bg-primary/10 text-primary">
                        {feature.badge}
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="text-sm font-semibold mt-2">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <CardDescription className="text-xs leading-relaxed">{feature.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
