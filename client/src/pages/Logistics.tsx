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
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, Plus, Trash2, Zap, Loader2, Calendar } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const PRIORITY_COLORS: Record<string, string> = {
  low: "bg-gray-100 text-gray-600",
  medium: "bg-blue-100 text-blue-700",
  high: "bg-orange-100 text-orange-700",
  urgent: "bg-red-100 text-red-700",
};

const CATEGORY_COLORS: Record<string, string> = {
  venue: "bg-purple-100 text-purple-700",
  catering: "bg-pink-100 text-pink-700",
  decorations: "bg-yellow-100 text-yellow-700",
  entertainment: "bg-green-100 text-green-700",
  invitations: "bg-blue-100 text-blue-700",
  logistics: "bg-orange-100 text-orange-700",
  "day-of": "bg-red-100 text-red-700",
};

export default function Logistics() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const eventId = parseInt(params.id);
  const [open, setOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [form, setForm] = useState<{ title: string; description: string; dueDate: string; assignedTo: string; category: string; priority: "low" | "medium" | "high" | "urgent" }>({ title: "", description: "", dueDate: "", assignedTo: "", category: "", priority: "medium" });

  const utils = trpc.useUtils();
  const { data: event } = trpc.events.get.useQuery({ id: eventId });
  const { data: tasks, isLoading } = trpc.logistics.list.useQuery({ eventId });

  const upsert = trpc.logistics.upsert.useMutation({
    onSuccess: () => { toast.success("Task saved"); setOpen(false); setForm({ title: "", description: "", dueDate: "", assignedTo: "", category: "", priority: "medium" }); utils.logistics.list.invalidate({ eventId }); },
    onError: e => toast.error(e.message),
  });
  const del = trpc.logistics.delete.useMutation({
    onSuccess: () => utils.logistics.list.invalidate({ eventId }),
  });
  const toggle = trpc.logistics.upsert.useMutation({
    onSuccess: () => utils.logistics.list.invalidate({ eventId }),
  });
  const generate = trpc.logistics.generateTimeline.useMutation({
    onSuccess: (data) => { toast.success(`Generated ${data.count} tasks!`); utils.logistics.list.invalidate({ eventId }); setGenerating(false); },
    onError: (e) => { toast.error(e.message); setGenerating(false); },
  });

  const handleGenerate = () => {
    if (!event?.eventDate) { toast.error("Please set an event date first"); return; }
    setGenerating(true);
    generate.mutate({
      eventId,
      eventDate: new Date(event.eventDate).toISOString(),
      guestCount: event.guestCount ?? undefined,
      theme: event.theme ?? undefined,
      location: event.location ?? undefined,
    });
  };

  const completed = tasks?.filter(t => t.completed).length ?? 0;
  const total = tasks?.length ?? 0;

  // Group by category
  const grouped = tasks?.reduce((acc, task) => {
    const cat = task.category ?? "other";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(task);
    return acc;
  }, {} as Record<string, typeof tasks>) ?? {};

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-background/95 backdrop-blur sticky top-0 z-40">
        <div className="container flex h-16 items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => setLocation(`/events/${eventId}`)} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <h1 className="font-semibold">Logistics Timeline</h1>
          <div className="ml-auto flex gap-2">
            <Button variant="outline" size="sm" onClick={handleGenerate} disabled={generating}>
              {generating ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Zap className="h-4 w-4 mr-1" />}
              AI Generate
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Add Task</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Task</DialogTitle></DialogHeader>
                <form onSubmit={e => { e.preventDefault(); upsert.mutate({ eventId, ...form, dueDate: form.dueDate ? new Date(form.dueDate) : undefined, priority: form.priority as "low" | "medium" | "high" | "urgent" }); }} className="space-y-4 mt-2">
                  <div className="space-y-1.5">
                    <Label>Task Title *</Label>
                    <Input placeholder="Book the venue" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Description</Label>
                    <Textarea placeholder="Details..." value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Due Date</Label>
                      <Input type="date" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Priority</Label>
                      <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v as "low" | "medium" | "high" | "urgent" }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {["low", "medium", "high", "urgent"].map(p => <SelectItem key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Category</Label>
                      <Input placeholder="venue, catering..." value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Assigned To</Label>
                      <Input placeholder="Host, Caterer..." value={form.assignedTo} onChange={e => setForm(f => ({ ...f, assignedTo: e.target.value }))} />
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={upsert.isPending}>Add Task</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="container py-8 space-y-6">
        {/* Progress */}
        {total > 0 && (
          <Card>
            <CardContent className="pt-5 pb-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium">Overall Progress</span>
                <span className="text-sm text-muted-foreground">{completed} / {total} tasks</span>
              </div>
              <div className="h-3 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${total > 0 ? (completed / total) * 100 : 0}%` }} />
              </div>
              <p className="text-xs text-muted-foreground mt-2">{Math.round(total > 0 ? (completed / total) * 100 : 0)}% complete</p>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <div className="space-y-3">{[1,2,3,4].map(i => <div key={i} className="h-16 bg-muted rounded-xl animate-pulse" />)}</div>
        ) : tasks?.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed rounded-2xl">
            <Calendar className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No tasks yet</h3>
            <p className="text-muted-foreground mb-6">Use AI to generate a full timeline or add tasks manually</p>
            <div className="flex gap-3 justify-center">
              <Button onClick={handleGenerate} disabled={generating}>
                <Zap className="h-4 w-4 mr-2" /> Generate Timeline with AI
              </Button>
              <Button variant="outline" onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-2" /> Add Manually</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(grouped).map(([category, catTasks]) => (
              <Card key={category}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Badge className={`text-xs ${CATEGORY_COLORS[category] ?? "bg-gray-100 text-gray-700"}`} variant="secondary">
                      {category}
                    </Badge>
                    <span className="text-muted-foreground font-normal">
                      {catTasks?.filter(t => t.completed).length}/{catTasks?.length} done
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {catTasks?.map(task => (
                    <div key={task.id} className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${task.completed ? "bg-muted/50 opacity-60" : "bg-background hover:bg-muted/30"}`}>
                      <Checkbox
                        checked={task.completed}
                        onCheckedChange={checked => toggle.mutate({ id: task.id, eventId, title: task.title, completed: !!checked })}
                        className="mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className={`text-sm font-medium ${task.completed ? "line-through" : ""}`}>{task.title}</p>
                          <div className="flex items-center gap-1 shrink-0">
                            <Badge className={`text-xs ${PRIORITY_COLORS[task.priority]}`} variant="secondary">{task.priority}</Badge>
                            <button onClick={() => del.mutate({ id: task.id, eventId })} className="text-muted-foreground hover:text-destructive p-0.5">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        {task.description && <p className="text-xs text-muted-foreground mt-0.5">{task.description}</p>}
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                          {task.dueDate && <span>Due: {new Date(task.dueDate).toLocaleDateString()}</span>}
                          {task.assignedTo && <span>→ {task.assignedTo}</span>}
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
