import { trpc } from "@/lib/trpc";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, Trash2, DollarSign, TrendingUp, AlertCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

const CATEGORY_COLORS = [
  "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#3b82f6", "#ef4444", "#06b6d4", "#84cc16"
];

const DEFAULT_CATEGORIES = [
  { name: "Venue", color: "#8b5cf6" },
  { name: "Food & Catering", color: "#ec4899" },
  { name: "Decorations", color: "#f59e0b" },
  { name: "Entertainment", color: "#10b981" },
  { name: "Cake & Desserts", color: "#3b82f6" },
  { name: "Invitations", color: "#ef4444" },
  { name: "Party Favors", color: "#06b6d4" },
  { name: "Miscellaneous", color: "#84cc16" },
];

export default function Budget() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const eventId = parseInt(params.id);

  const [catOpen, setCatOpen] = useState(false);
  const [expOpen, setExpOpen] = useState(false);
  const [catForm, setCatForm] = useState({ name: "", allocatedAmount: "", color: CATEGORY_COLORS[0] });
  const [expForm, setExpForm] = useState({ description: "", amount: "", vendor: "", categoryId: "" });

  const utils = trpc.useUtils();
  const { data: event } = trpc.events.get.useQuery({ id: eventId });
  const { data: categories, isLoading: catLoading } = trpc.budget.getCategories.useQuery({ eventId });
  const { data: expenses, isLoading: expLoading } = trpc.budget.getExpenses.useQuery({ eventId });

  const upsertCat = trpc.budget.upsertCategory.useMutation({
    onSuccess: () => { toast.success("Category saved"); setCatOpen(false); setCatForm({ name: "", allocatedAmount: "", color: CATEGORY_COLORS[0] }); utils.budget.getCategories.invalidate({ eventId }); },
    onError: e => toast.error(e.message),
  });
  const deleteCat = trpc.budget.deleteCategory.useMutation({
    onSuccess: () => { toast.success("Category deleted"); utils.budget.getCategories.invalidate({ eventId }); },
  });
  const addExp = trpc.budget.addExpense.useMutation({
    onSuccess: () => { toast.success("Expense added"); setExpOpen(false); setExpForm({ description: "", amount: "", vendor: "", categoryId: "" }); utils.budget.getExpenses.invalidate({ eventId }); utils.budget.getCategories.invalidate({ eventId }); },
    onError: e => toast.error(e.message),
  });
  const deleteExp = trpc.budget.deleteExpense.useMutation({
    onSuccess: () => { utils.budget.getExpenses.invalidate({ eventId }); utils.budget.getCategories.invalidate({ eventId }); },
  });

  const totalBudget = parseFloat(event?.totalBudget ?? "0");
  const totalAllocated = categories?.reduce((s, c) => s + parseFloat(c.allocatedAmount), 0) ?? 0;
  const totalSpent = categories?.reduce((s, c) => s + parseFloat(c.spentAmount), 0) ?? 0;
  const remaining = totalBudget - totalSpent;

  const pieData = categories?.filter(c => parseFloat(c.allocatedAmount) > 0).map(c => ({
    name: c.name,
    value: parseFloat(c.allocatedAmount),
    color: c.color ?? "#8b5cf6",
  })) ?? [];

  const initDefaultCategories = () => {
    DEFAULT_CATEGORIES.forEach(cat => {
      upsertCat.mutate({ eventId, name: cat.name, allocatedAmount: "0", color: cat.color });
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-background/95 backdrop-blur sticky top-0 z-40">
        <div className="container flex h-16 items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => setLocation(`/events/${eventId}`)} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <h1 className="font-semibold">Budget Planner</h1>
          <div className="ml-auto flex gap-2">
            {(!categories || categories.length === 0) && (
              <Button variant="outline" size="sm" onClick={initDefaultCategories}>
                Add Default Categories
              </Button>
            )}
            <Dialog open={catOpen} onOpenChange={setCatOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm"><Plus className="h-4 w-4 mr-1" /> Category</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Budget Category</DialogTitle></DialogHeader>
                <form onSubmit={e => { e.preventDefault(); upsertCat.mutate({ eventId, ...catForm }); }} className="space-y-4 mt-2">
                  <div className="space-y-1.5">
                    <Label>Category Name</Label>
                    <Input placeholder="Venue" value={catForm.name} onChange={e => setCatForm(f => ({ ...f, name: e.target.value }))} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Allocated Budget ($)</Label>
                    <Input type="number" placeholder="500" value={catForm.allocatedAmount} onChange={e => setCatForm(f => ({ ...f, allocatedAmount: e.target.value }))} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Color</Label>
                    <div className="flex gap-2 flex-wrap">
                      {CATEGORY_COLORS.map(c => (
                        <button key={c} type="button" onClick={() => setCatForm(f => ({ ...f, color: c }))}
                          className={`h-7 w-7 rounded-full border-2 transition-all ${catForm.color === c ? "border-foreground scale-110" : "border-transparent"}`}
                          style={{ backgroundColor: c }} />
                      ))}
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={upsertCat.isPending}>Save Category</Button>
                </form>
              </DialogContent>
            </Dialog>
            <Dialog open={expOpen} onOpenChange={setExpOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Expense</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Expense</DialogTitle></DialogHeader>
                <form onSubmit={e => { e.preventDefault(); addExp.mutate({ eventId, description: expForm.description, amount: expForm.amount, vendor: expForm.vendor || undefined, categoryId: expForm.categoryId ? parseInt(expForm.categoryId) : undefined }); }} className="space-y-4 mt-2">
                  <div className="space-y-1.5">
                    <Label>Description</Label>
                    <Input placeholder="Venue deposit" value={expForm.description} onChange={e => setExpForm(f => ({ ...f, description: e.target.value }))} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Amount ($)</Label>
                    <Input type="number" step="0.01" placeholder="250.00" value={expForm.amount} onChange={e => setExpForm(f => ({ ...f, amount: e.target.value }))} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Vendor (optional)</Label>
                    <Input placeholder="Happy Events Co." value={expForm.vendor} onChange={e => setExpForm(f => ({ ...f, vendor: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Category</Label>
                    <Select value={expForm.categoryId} onValueChange={v => setExpForm(f => ({ ...f, categoryId: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                      <SelectContent>
                        {categories?.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button type="submit" className="w-full" disabled={addExp.isPending}>Add Expense</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="container py-8 space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total Budget", value: totalBudget, icon: DollarSign, color: "text-primary" },
            { label: "Allocated", value: totalAllocated, icon: TrendingUp, color: "text-blue-600" },
            { label: "Spent", value: totalSpent, icon: DollarSign, color: "text-orange-600" },
            { label: "Remaining", value: remaining, icon: AlertCircle, color: remaining < 0 ? "text-red-600" : "text-green-600" },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="pt-5 pb-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-muted-foreground">{s.label}</span>
                  <s.icon className={`h-4 w-4 ${s.color}`} />
                </div>
                <div className={`text-2xl font-bold ${s.color}`}>
                  ${Math.abs(s.value).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                  {remaining < 0 && s.label === "Remaining" && <span className="text-sm font-normal ml-1">over</span>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pie Chart */}
          {pieData.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">Budget Allocation</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3} dataKey="value">
                      {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => `$${v.toLocaleString()}`} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Categories */}
          <Card>
            <CardHeader><CardTitle className="text-base">Categories</CardTitle></CardHeader>
            <CardContent>
              {catLoading ? (
                <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-14 bg-muted rounded animate-pulse" />)}</div>
              ) : categories?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  No categories yet. Add default categories to get started.
                </div>
              ) : (
                <div className="space-y-3">
                  {categories?.map(cat => {
                    const pct = parseFloat(cat.allocatedAmount) > 0 ? Math.min(100, (parseFloat(cat.spentAmount) / parseFloat(cat.allocatedAmount)) * 100) : 0;
                    return (
                      <div key={cat.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded-full" style={{ backgroundColor: cat.color ?? "#8b5cf6" }} />
                            <span className="font-medium">{cat.name}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-muted-foreground">${parseFloat(cat.spentAmount).toFixed(0)} / ${parseFloat(cat.allocatedAmount).toFixed(0)}</span>
                            <button onClick={() => deleteCat.mutate({ id: cat.id, eventId })} className="text-muted-foreground hover:text-destructive transition-colors">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: cat.color ?? "#8b5cf6" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Expenses Table */}
        <Card>
          <CardHeader><CardTitle className="text-base">Expense Log</CardTitle></CardHeader>
          <CardContent>
            {expLoading ? (
              <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-10 bg-muted rounded animate-pulse" />)}</div>
            ) : expenses?.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No expenses recorded yet</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground text-left">
                      <th className="pb-2 font-medium">Description</th>
                      <th className="pb-2 font-medium">Vendor</th>
                      <th className="pb-2 font-medium">Category</th>
                      <th className="pb-2 font-medium text-right">Amount</th>
                      <th className="pb-2 font-medium text-right">Date</th>
                      <th className="pb-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {expenses?.map(exp => (
                      <tr key={exp.id} className="hover:bg-muted/30">
                        <td className="py-2.5 font-medium">{exp.description}</td>
                        <td className="py-2.5 text-muted-foreground">{exp.vendor ?? "—"}</td>
                        <td className="py-2.5 text-muted-foreground">
                          {exp.categoryId ? categories?.find(c => c.id === exp.categoryId)?.name ?? "—" : "—"}
                        </td>
                        <td className="py-2.5 text-right font-semibold">${parseFloat(exp.amount).toFixed(2)}</td>
                        <td className="py-2.5 text-right text-muted-foreground">{new Date(exp.createdAt).toLocaleDateString()}</td>
                        <td className="py-2.5 text-right">
                          <button onClick={() => deleteExp.mutate({ id: exp.id, eventId })} className="text-muted-foreground hover:text-destructive transition-colors">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
