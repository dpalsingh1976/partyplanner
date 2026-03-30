import { trpc } from "@/lib/trpc";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ArrowLeft, Trash2, Clock, Zap, Loader2, ChevronDown, ChevronUp, Calendar } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const ACTIVITY_TYPE_COLORS: Record<string, string> = {
  arrival: "bg-blue-100 text-blue-700",
  activity: "bg-purple-100 text-purple-700",
  food: "bg-orange-100 text-orange-700",
  cake: "bg-pink-100 text-pink-700",
  games: "bg-green-100 text-green-700",
  opening_gifts: "bg-yellow-100 text-yellow-700",
  wind_down: "bg-slate-100 text-slate-700",
  departure: "bg-gray-100 text-gray-700",
};

const ENERGY_COLORS: Record<string, string> = {
  low: "bg-green-50 text-green-600",
  medium: "bg-yellow-50 text-yellow-600",
  high: "bg-red-50 text-red-600",
};

type ScheduleItem = {
  time: string;
  duration: number;
  activity: string;
  description: string;
  type: string;
  energyLevel: string;
  notes: string;
};

export default function PartyFlow() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const eventId = parseInt(params.id);
  const [genOpen, setGenOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [genForm, setGenForm] = useState({
    startTime: "14:00",
    durationHours: "3",
    ageGroup: "",
    guestCount: "",
    theme: "",
  });

  const utils = trpc.useUtils();
  const { data: event } = trpc.events.get.useQuery({ id: eventId });
  const { data: schedules, isLoading } = trpc.partyFlow.list.useQuery({ eventId });

  const generate = trpc.partyFlow.generate.useMutation({
    onSuccess: (data) => {
      toast.success("Schedule generated!");
      setGenOpen(false);
      setGenerating(false);
      utils.partyFlow.list.invalidate({ eventId });
      setExpandedId(data.id);
    },
    onError: (e) => { toast.error(e.message); setGenerating(false); },
  });
  const del = trpc.partyFlow.delete.useMutation({
    onSuccess: () => { toast.success("Schedule deleted"); utils.partyFlow.list.invalidate({ eventId }); },
  });

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!genForm.ageGroup || !genForm.guestCount) {
      toast.error("Please fill in age group and guest count");
      return;
    }
    setGenerating(true);
    generate.mutate({
      eventId,
      startTime: genForm.startTime,
      durationHours: parseInt(genForm.durationHours) || 3,
      ageGroup: genForm.ageGroup,
      guestCount: parseInt(genForm.guestCount),
      theme: genForm.theme || undefined,
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-background/95 backdrop-blur sticky top-0 z-40">
        <div className="container flex h-16 items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => setLocation(`/events/${eventId}`)} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <h1 className="font-semibold">Party Flow Predictor</h1>
          <div className="ml-auto">
            <Dialog open={genOpen} onOpenChange={setGenOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Zap className="h-4 w-4 mr-1" /> Generate Schedule
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Generate Party Schedule with AI</DialogTitle></DialogHeader>
                <form onSubmit={handleGenerate} className="space-y-4 mt-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Party Start Time *</Label>
                      <Input type="time" value={genForm.startTime} onChange={e => setGenForm(f => ({ ...f, startTime: e.target.value }))} required />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Duration (hours) *</Label>
                      <Input type="number" min="1" max="12" placeholder="3" value={genForm.durationHours} onChange={e => setGenForm(f => ({ ...f, durationHours: e.target.value }))} required />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Age Group *</Label>
                      <Input placeholder="5-7 year olds" value={genForm.ageGroup} onChange={e => setGenForm(f => ({ ...f, ageGroup: e.target.value }))} required />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Guest Count *</Label>
                      <Input type="number" placeholder="20" value={genForm.guestCount} onChange={e => setGenForm(f => ({ ...f, guestCount: e.target.value }))} required />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Theme / Preferences</Label>
                    <Textarea placeholder="Unicorn theme, outdoor party, include face painting..." value={genForm.theme} onChange={e => setGenForm(f => ({ ...f, theme: e.target.value }))} rows={3} />
                  </div>
                  <Button type="submit" className="w-full" disabled={generating}>
                    {generating ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Generating your schedule...</> : <><Zap className="h-4 w-4 mr-2" /> Generate Schedule</>}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="container py-8 space-y-6">
        {isLoading ? (
          <div className="space-y-4">{[1,2].map(i => <div key={i} className="h-32 bg-muted rounded-xl animate-pulse" />)}</div>
        ) : !schedules || schedules.length === 0 ? (
          <div className="text-center py-24 border-2 border-dashed rounded-2xl">
            <Clock className="h-16 w-16 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No schedules yet</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Let AI create a minute-by-minute party schedule optimized for your guests' age group and energy levels.
            </p>
            <Button onClick={() => setGenOpen(true)}>
              <Zap className="h-4 w-4 mr-2" /> Generate with AI
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {schedules.map(schedule => {
              const items = (schedule.scheduleItems as ScheduleItem[]) ?? [];
              const isExpanded = expandedId === schedule.id;

              return (
                <Card key={schedule.id} className="overflow-hidden">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-base">{schedule.title}</CardTitle>
                        <p className="text-xs text-muted-foreground mt-1">
                          {items.length} activities · Created {new Date(schedule.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setExpandedId(isExpanded ? null : schedule.id)}
                        >
                          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          {isExpanded ? "Collapse" : "View Schedule"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => del.mutate({ id: schedule.id, eventId })}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                      </div>
                    </div>
                    {schedule.notes && (
                      <p className="text-sm text-muted-foreground mt-2 leading-relaxed border-l-2 border-primary/30 pl-3">{schedule.notes}</p>
                    )}
                  </CardHeader>

                  {isExpanded && (
                    <CardContent className="pt-0">
                      <div className="relative">
                        {/* Timeline */}
                        <div className="absolute left-[72px] top-0 bottom-0 w-0.5 bg-border" />
                        <div className="space-y-3">
                          {items.map((item, idx) => {
                            const typeColor = ACTIVITY_TYPE_COLORS[item.type] ?? "bg-gray-100 text-gray-700";
                            const energyColor = ENERGY_COLORS[item.energyLevel] ?? "bg-gray-50 text-gray-600";
                            return (
                              <div key={idx} className="flex gap-4 items-start">
                                <div className="w-16 text-right shrink-0 pt-3">
                                  <span className="text-xs font-semibold text-muted-foreground">{item.time}</span>
                                </div>
                                <div className="relative z-10 mt-3.5 shrink-0">
                                  <div className="h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-background ring-offset-1" />
                                </div>
                                <div className="flex-1 min-w-0 pb-1">
                                  <div className="rounded-lg border bg-card p-3 hover:shadow-sm transition-shadow">
                                    <div className="flex items-start justify-between gap-2 flex-wrap">
                                      <div>
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span className="font-medium text-sm">{item.activity}</span>
                                          <Badge variant="secondary" className={`text-xs ${typeColor}`}>{item.type.replace("_", " ")}</Badge>
                                          <Badge variant="secondary" className={`text-xs ${energyColor}`}>⚡ {item.energyLevel}</Badge>
                                        </div>
                                        <p className="text-xs text-muted-foreground mt-1">{item.description}</p>
                                      </div>
                                      <span className="text-xs text-muted-foreground shrink-0 flex items-center gap-1">
                                        <Clock className="h-3 w-3" />{item.duration}m
                                      </span>
                                    </div>
                                    {item.notes && (
                                      <p className="text-xs text-muted-foreground mt-2 italic border-t pt-2">💡 {item.notes}</p>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </CardContent>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
