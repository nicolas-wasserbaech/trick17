import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { FileText, Brain, MessageCircle, Layers, Zap, Shield, Eye, SlidersHorizontal, Sparkles, ArrowRight, Upload, BookOpen } from "lucide-react";
import trick17Logo from "@/assets/trick17-logo.png";

const features = [
  {
    icon: FileText,
    title: "PDF hochladen",
    description: "Lade deine Vorlesungsfolien als PDF hoch – der Text wird automatisch extrahiert.",
  },
  {
    icon: Eye,
    title: "Folien-Übersicht",
    description: "Blättere durch deine Original-Folien direkt in der App – mit integriertem KI-Chat für Fragen zum aktuellen Folieninhalt.",
    highlight: true,
  },
  {
    icon: Brain,
    title: "Karteikarten generieren",
    description: "KI erstellt aus deinen Folien präzise Lernkarten mit Frage und Antwort.",
  },
  {
    icon: Layers,
    title: "MC-Fragen erstellen",
    description: "Teste dein Wissen mit automatisch generierten Multiple-Choice-Fragen.",
  },
  {
    icon: SlidersHorizontal,
    title: "Volle Kontrolle",
    description: "Wähle einzelne Folien ab und gib der KI eigene Anweisungen – für maßgeschneiderte Lernkarten und Quizfragen.",
    highlight: true,
  },
  {
    icon: MessageCircle,
    title: "KI-Chat zum Lernen",
    description: "Stelle Fragen zur aktuellen Karte, MC-Frage oder Folie – der KI-Assistent kennt den Kontext und hilft dir gezielt weiter.",
  },
  {
    icon: Zap,
    title: "Mehrere Sets verwalten",
    description: "Erstelle beliebig viele Karteikarten- und Fragensätze pro Foliensatz.",
  },
  {
    icon: Shield,
    title: "Sicher & privat",
    description: "Deine Daten gehören dir – alles ist an dein persönliches Konto gebunden.",
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: "easeOut" as const },
  }),
};

export default function Landing() {
  return (
    <div className="min-h-screen bg-background font-body">
      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-6 h-14">
          <Link to="/" className="flex items-center gap-2">
            <img src={trick17Logo} alt="Trick17 Logo" className="w-7 h-7" />
            <span className="font-display font-bold text-foreground text-lg">Trick17</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/auth">
              <Button variant="ghost" size="sm">Anmelden</Button>
            </Link>
            <Link to="/app">
              <Button size="sm">Kostenlos starten</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
        <div className="max-w-4xl mx-auto px-6 pt-24 pb-20 text-center relative">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="mb-6"
          >
            <img src={trick17Logo} alt="Trick17" className="w-28 h-28 mx-auto" />
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.5 }}
            className="text-4xl sm:text-5xl md:text-6xl font-display font-bold text-foreground leading-tight"
          >
            Deine Vorlesungsfolien.
            <br />
            <span className="text-primary mt-1 inline-block">Dein Lernassistent.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto"
          >
            Trick17 verwandelt PDFs in Karteikarten und MC-Fragen, zeigt dir deine Folien mit KI-Chat und gibt dir volle Kontrolle über die Generierung.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.5 }}
            className="mt-10 flex flex-col sm:flex-row gap-4 justify-center"
          >
            <Link to="/app">
              <Button size="lg" className="text-base px-8 gap-2">
                <Upload className="w-5 h-5" />
                Jetzt PDF hochladen
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <a href="#features">
              <Button size="lg" variant="outline" className="text-base px-8">
                Features entdecken
              </Button>
            </a>
          </motion.div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6, duration: 0.5 }}
            className="mt-4 text-sm text-muted-foreground"
          >
            Kein Konto nötig – starte sofort und erstelle deine ersten Lernkarten.
          </motion.p>
        </div>
      </section>

      {/* How it works – simplified */}
      <section className="bg-card border-y border-border">
        <div className="max-w-4xl mx-auto px-6 py-20">
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-foreground text-center mb-16">
            In 3 Schritten zum Lernerfolg
          </h2>
          <div className="grid sm:grid-cols-3 gap-10">
            {[
              { step: "1", icon: Upload, title: "PDF hochladen", desc: "Lade deine Vorlesungsfolien hoch – ganz ohne Anmeldung. Wähle Folien ab und gib der KI eigene Anweisungen." },
              { step: "2", icon: Sparkles, title: "KI generiert", desc: "Die KI erstellt Karteikarten und MC-Fragen. In der Folien-Übersicht kannst du jede Folie mit KI-Chat durchgehen." },
              { step: "3", icon: BookOpen, title: "Lernen & Testen", desc: "Lerne mit Karten, löse Quizfragen und stelle dem KI-Chat jederzeit Fragen zum aktuellen Inhalt." },
            ].map((item, i) => (
              <motion.div
                key={item.step}
                custom={i}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                className="text-center"
              >
                <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4 relative">
                  <item.icon className="w-7 h-7" />
                  <span className="absolute -top-2 -left-2 w-7 h-7 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center shadow-sm">
                    {item.step}
                  </span>
                </div>
                <h3 className="font-display font-semibold text-foreground text-lg">{item.title}</h3>
                <p className="mt-2 text-muted-foreground text-sm">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-foreground">
            Alles, was du zum Lernen brauchst
          </h2>
          <p className="mt-4 text-muted-foreground text-lg max-w-xl mx-auto">
            Von der PDF bis zur Prüfungsvorbereitung – in wenigen Klicks.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              custom={i}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-40px" }}
              variants={fadeUp}
              className={`group rounded-xl border p-6 hover:shadow-lg transition-all duration-300 ${
                (f as any).highlight
                  ? "border-primary/40 bg-primary/5 hover:border-primary/60 lg:col-span-2"
                  : "border-border bg-card hover:border-primary/30"
              }`}
            >
              <div className="flex items-start gap-4">
                <div className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                  (f as any).highlight ? "bg-primary/20 group-hover:bg-primary/30" : "bg-primary/10 group-hover:bg-primary/20"
                }`}>
                  <f.icon className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-semibold text-foreground text-lg">{f.title}</h3>
                    {(f as any).highlight && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider bg-primary/15 text-primary px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> Neu
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-muted-foreground text-sm leading-relaxed">{f.description}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-4xl mx-auto px-6 py-24 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-foreground">
            Bereit, smarter zu lernen?
          </h2>
          <p className="mt-4 text-muted-foreground text-lg max-w-md mx-auto">
            Lade jetzt dein erstes PDF hoch – kostenlos und ohne Registrierung.
          </p>
          <Link to="/app">
            <Button size="lg" className="mt-8 text-base px-10 gap-2">
              <Upload className="w-5 h-5" />
              Jetzt starten
            </Button>
          </Link>
          <p className="mt-3 text-sm text-muted-foreground">
            Oder{" "}
            <Link to="/auth?signup=true" className="text-primary hover:underline font-medium">
              erstelle ein Konto
            </Link>
            {" "}um deine Lernkarten dauerhaft zu speichern.
          </p>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <img src={trick17Logo} alt="Trick17" className="w-5 h-5" />
            <span className="font-display font-semibold text-foreground text-sm">Trick17 – Study Card Creator</span>
          </div>
          <p className="text-muted-foreground text-xs">© {new Date().getFullYear()} Trick17. Alle Rechte vorbehalten.</p>
        </div>
      </footer>
    </div>
  );
}
