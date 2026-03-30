import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";
import {
  Calendar,
  DollarSign,
  Gift,
  MessageSquare,
  Music,
  Palette,
  Star,
  Users,
  Zap,
  Clock,
  CheckCircle,
  ArrowRight,
  PartyPopper,
} from "lucide-react";
import { useLocation } from "wouter";

const features = [
  {
    icon: DollarSign,
    title: "Budget Planning",
    description: "Intelligent budget allocation across venue, food, decorations, and entertainment with real-time tracking.",
    color: "bg-emerald-100 text-emerald-700",
  },
  {
    icon: Users,
    title: "Vendor Management",
    description: "Track vendors, quotes, booking status, deposits, and all communications in one place.",
    color: "bg-blue-100 text-blue-700",
  },
  {
    icon: CheckCircle,
    title: "Logistics Timeline",
    description: "AI-generated task timelines from 8 weeks out to day-of, with priority tracking and assignments.",
    color: "bg-orange-100 text-orange-700",
  },
  {
    icon: MessageSquare,
    title: "Communication Hub",
    description: "Centralized messaging for guests, vendors, and your team — all event communications in one place.",
    color: "bg-cyan-100 text-cyan-700",
  },
  {
    icon: Palette,
    title: "AI Theme Designer",
    description: "Describe your dream party and AI generates color palettes, decoration ideas, and visual concepts.",
    color: "bg-purple-100 text-purple-700",
  },
  {
    icon: Star,
    title: "Smart RSVP Bot",
    description: "Track attendance, dietary restrictions, plus-ones, and send automated invitation reminders.",
    color: "bg-pink-100 text-pink-700",
  },
  {
    icon: Clock,
    title: "Party Flow Predictor",
    description: "AI creates minute-by-minute party schedules optimized for your guest age group and energy levels.",
    color: "bg-indigo-100 text-indigo-700",
  },
  {
    icon: Gift,
    title: "Gift Registry AI",
    description: "Personalized gift suggestions based on recipient interests, with status tracking for each item.",
    color: "bg-rose-100 text-rose-700",
  },
];

export default function Home() {
  const { user, loading } = useAuth();
  const [, setLocation] = useLocation();

  const handleGetStarted = () => {
    if (user) {
      setLocation("/events");
    } else {
      window.location.href = getLoginUrl();
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <PartyPopper className="h-6 w-6 text-primary" />
            <span className="font-bold text-lg tracking-tight">PartyPilot</span>
          </div>
          <div className="flex items-center gap-3">
            {!loading && (
              user ? (
                <Button onClick={() => setLocation("/events")} size="sm">
                  My Events <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              ) : (
                <Button onClick={() => window.location.href = getLoginUrl()} size="sm">
                  Sign In
                </Button>
              )
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background: "linear-gradient(135deg, oklch(0.16 0.04 280) 0%, oklch(0.22 0.08 300) 50%, oklch(0.18 0.06 320) 100%)",
          }}
        />
        <div className="relative container py-24 md:py-36 text-center">
          <div className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium mb-6 border"
            style={{ borderColor: "oklch(0.68 0.18 290 / 0.4)", background: "oklch(0.68 0.18 290 / 0.15)", color: "oklch(0.85 0.12 290)" }}>
            <Zap className="h-3.5 w-3.5" />
            AI-Powered Party Planning
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6 text-white leading-tight">
            Plan the Perfect Party,<br />
            <span style={{ color: "oklch(0.78 0.18 290)" }}>Effortlessly</span>
          </h1>
          <p className="text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed"
            style={{ color: "oklch(0.78 0.04 280)" }}>
            PartyPilot is your AI co-pilot for birthday party planning. From budget to vendor management,
            RSVP tracking to theme design — everything in one intelligent platform.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              onClick={handleGetStarted}
              className="text-base px-8 shadow-lg"
              style={{ background: "linear-gradient(135deg, oklch(0.52 0.22 290), oklch(0.62 0.20 340))" }}
            >
              Start Planning Free
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </div>

          {/* Stats */}
          <div className="mt-16 grid grid-cols-3 gap-8 max-w-lg mx-auto">
            {[
              { value: "10+", label: "AI Features" },
              { value: "100%", label: "Free to Use" },
              { value: "∞", label: "Events" },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl font-bold text-white">{stat.value}</div>
                <div className="text-sm mt-1" style={{ color: "oklch(0.65 0.04 280)" }}>{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24 bg-background">
        <div className="container">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
              Everything You Need to Plan a Perfect Party
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Eight intelligent tools that work together to take the stress out of party planning.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-xl border bg-card p-6 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${feature.color} mb-4`}>
                  <feature.icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-card-foreground mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="py-24 bg-muted/30">
        <div className="container">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight mb-4">How It Works</h2>
            <p className="text-muted-foreground text-lg">Three simple steps to your perfect party</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {[
              { step: "1", icon: Calendar, title: "Create Your Event", desc: "Set your date, budget, and party details. Add the birthday person's info for personalized AI suggestions." },
              { step: "2", icon: Zap, title: "Let AI Do the Work", desc: "Generate themes, timelines, schedules, and gift ideas with one click. AI handles the creative heavy lifting." },
              { step: "3", icon: PartyPopper, title: "Execute Flawlessly", desc: "Track vendors, manage RSVPs, coordinate logistics, and communicate with everyone from one dashboard." },
            ].map((step) => (
              <div key={step.step} className="text-center">
                <div className="relative inline-flex mb-6">
                  <div className="h-16 w-16 rounded-2xl bg-primary flex items-center justify-center shadow-lg">
                    <step.icon className="h-7 w-7 text-primary-foreground" />
                  </div>
                  <div className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-background border-2 border-primary flex items-center justify-center text-xs font-bold text-primary">
                    {step.step}
                  </div>
                </div>
                <h3 className="font-semibold text-lg mb-2">{step.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24">
        <div className="container">
          <div className="rounded-2xl p-12 text-center text-white"
            style={{ background: "linear-gradient(135deg, oklch(0.52 0.22 290), oklch(0.62 0.20 340))" }}>
            <Music className="h-12 w-12 mx-auto mb-6 opacity-80" />
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to Plan Your Perfect Party?</h2>
            <p className="text-lg opacity-90 mb-8 max-w-xl mx-auto">
              Join thousands of parents and event organizers who use PartyPilot to create unforgettable celebrations.
            </p>
            <Button
              size="lg"
              variant="secondary"
              onClick={handleGetStarted}
              className="text-base px-8 font-semibold"
            >
              Get Started for Free
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="container flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <PartyPopper className="h-4 w-4" />
            <span>PartyPilot — AI Birthday Planner</span>
          </div>
          <span>© 2026 PartyPilot</span>
        </div>
      </footer>
    </div>
  );
}
