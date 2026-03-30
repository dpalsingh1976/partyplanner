import { trpc } from "@/lib/trpc";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ArrowLeft, Sparkles, Loader2, Check, Trash2, Palette, UtensilsCrossed, Gamepad2, Wand2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function Themes() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const eventId = parseInt(params.id);
  const [open, setOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [form, setForm] = useState({ preferences: "", ageGroup: "", guestCount: "", budget: "" });

  const utils = trpc.useUtils();
  const { data: event } = trpc.events.get.useQuery({ id: eventId });
  const { data: themes, isLoading } = trpc.themes.list.useQuery({ eventId });

  const generate = trpc.themes.generate.useMutation({
    onSuccess: () => {
      toast.success("Theme generated!");
      setOpen(false);
      setForm({ preferences: "", ageGroup: "", guestCount: "", budget: "" });
      setGenerating(false);
      utils.themes.list.invalidate({ eventId });
    },
    onError: (e) => { toast.error(e.message); setGenerating(false); },
  });

  const selectTheme = trpc.themes.select.useMutation({
    onSuccess: () => { toast.success("Theme selected!"); utils.themes.list.invalidate({ eventId }); },
  });

  const deleteTheme = trpc.themes.delete.useMutation({
    onSuccess: () => { utils.themes.list.invalidate({ eventId }); },
  });

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    generate.mutate({
      eventId,
      preferences: form.preferences,
      ageGroup: form.ageGroup || undefined,
      guestCount: form.guestCount ? parseInt(form.guestCount) : undefined,
      budget: form.budget || undefined,
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-background/95 backdrop-blur sticky top-0 z-40">
        <div className="container flex h-16 items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => setLocation(`/events/${eventId}`)} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <h1 className="font-semibold">AI Theme Designer</h1>
          <div className="ml-auto">
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Sparkles className="h-4 w-4 mr-1" /> Generate Theme
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Wand2 className="h-5 w-5 text-primary" /> AI Theme Designer
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleGenerate} className="space-y-4 mt-2">
                  <div className="space-y-1.5">
                    <Label>Describe Your Dream Theme *</Label>
                    <Textarea
                      placeholder="e.g. Magical underwater adventure with mermaids and sea creatures, pastel colors, whimsical and dreamy atmosphere..."
                      value={form.preferences}
                      onChange={e => setForm(f => ({ ...f, preferences: e.target.value }))}
                      rows={4}
                      required
                    />
                    <p className="text-xs text-muted-foreground">Be as descriptive as possible for best results</p>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <Label>Age Group</Label>
                      <Input placeholder="5-7 years" value={form.ageGroup} onChange={e => setForm(f => ({ ...f, ageGroup: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Guest Count</Label>
                      <Input type="number" placeholder="20" value={form.guestCount} onChange={e => setForm(f => ({ ...f, guestCount: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Budget Level</Label>
                      <Input placeholder="moderate" value={form.budget} onChange={e => setForm(f => ({ ...f, budget: e.target.value }))} />
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={generating}>
                    {generating ? (
                      <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Designing your theme...</>
                    ) : (
                      <><Sparkles className="h-4 w-4 mr-2" /> Generate Theme</>
                    )}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="container py-8 space-y-6">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1,2].map(i => <div key={i} className="h-64 bg-muted rounded-xl animate-pulse" />)}
          </div>
        ) : themes?.length === 0 ? (
          <div className="text-center py-24 border-2 border-dashed rounded-2xl">
            <Palette className="h-16 w-16 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No themes generated yet</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Describe your vision and let AI create a complete party theme with color palettes, decoration ideas, and more.
            </p>
            <Button onClick={() => setOpen(true)}>
              <Sparkles className="h-4 w-4 mr-2" /> Generate Your First Theme
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {themes?.map(theme => {
              const colors = theme.colorPalette as Array<{ name: string; hex: string; usage: string }> | null;
              const decorations = theme.decorationSuggestions as string[] | null;
              const activities = theme.activitySuggestions as string[] | null;
              const foods = theme.foodSuggestions as string[] | null;

              return (
                <Card key={theme.id} className={`overflow-hidden transition-all ${theme.isSelected ? "ring-2 ring-primary shadow-lg" : "hover:shadow-md"}`}>
                  {theme.imageUrl && (
                    <div className="h-48 overflow-hidden relative">
                      <img src={theme.imageUrl} alt={theme.themeName} className="w-full h-full object-cover" />
                      {theme.isSelected && (
                        <div className="absolute top-3 right-3 bg-primary text-primary-foreground rounded-full p-1.5">
                          <Check className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                  )}
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-lg">{theme.themeName}</CardTitle>
                        {theme.isSelected && (
                          <Badge className="mt-1 bg-primary/10 text-primary text-xs">Selected Theme</Badge>
                        )}
                      </div>
                      <div className="flex gap-1">
                        {!theme.isSelected && (
                          <Button size="sm" variant="outline" onClick={() => selectTheme.mutate({ id: theme.id, eventId })}>
                            <Check className="h-3.5 w-3.5 mr-1" /> Select
                          </Button>
                        )}
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => deleteTheme.mutate({ id: theme.id, eventId })}>
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                      </div>
                    </div>
                    {theme.description && <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{theme.description}</p>}
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Color Palette */}
                    {colors && colors.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Color Palette</p>
                        <div className="flex gap-2 flex-wrap">
                          {colors.map((c, i) => (
                            <div key={i} className="flex items-center gap-1.5">
                              <div className="h-6 w-6 rounded-full border shadow-sm" style={{ backgroundColor: c.hex }} title={c.usage} />
                              <span className="text-xs text-muted-foreground">{c.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Decorations */}
                    {decorations && decorations.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
                          <Palette className="h-3 w-3" /> Decorations
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {decorations.slice(0, 6).map((d, i) => (
                            <Badge key={i} variant="secondary" className="text-xs">{d}</Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Activities */}
                    {activities && activities.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
                          <Gamepad2 className="h-3 w-3" /> Activities
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {activities.slice(0, 5).map((a, i) => (
                            <Badge key={i} variant="secondary" className="text-xs bg-purple-50 text-purple-700">{a}</Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Food */}
                    {foods && foods.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
                          <UtensilsCrossed className="h-3 w-3" /> Food Ideas
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {foods.slice(0, 5).map((f, i) => (
                            <Badge key={i} variant="secondary" className="text-xs bg-orange-50 text-orange-700">{f}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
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
