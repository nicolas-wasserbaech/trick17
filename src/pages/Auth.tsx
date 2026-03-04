import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { BookOpen } from "lucide-react";
import { motion } from "framer-motion";

const DEV_EMAIL = "developer@local.dev";
const DEV_PASSWORD = "DevLogin123456!";

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [devLoading, setDevLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        toast({
          title: "Registrierung erfolgreich",
          description: "Bitte bestätige deine E-Mail-Adresse über den Link in deiner Inbox.",
        });
      }
    } catch (e: any) {
      toast({
        title: "Fehler",
        description: e.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeveloperLogin = async () => {
    setDevLoading(true);

    try {
      const signInResult = await supabase.auth.signInWithPassword({
        email: DEV_EMAIL,
        password: DEV_PASSWORD,
      });

      if (!signInResult.error) {
        toast({
          title: "Entwickler-Login aktiv",
          description: "Du bist jetzt mit dem Entwicklerkonto angemeldet.",
        });
        return;
      }

      const signUpResult = await supabase.auth.signUp({
        email: DEV_EMAIL,
        password: DEV_PASSWORD,
        options: { emailRedirectTo: window.location.origin },
      });

      if (signUpResult.error) throw signUpResult.error;

      if (!signUpResult.data.session) {
        toast({
          title: "Entwicklerkonto erstellt",
          description: "Bitte bestätige einmalig die E-Mail, danach funktioniert der 1-Klick-Login.",
        });
        return;
      }

      toast({
        title: "Entwickler-Login aktiv",
        description: "Entwicklerkonto wurde erstellt und angemeldet.",
      });
    } catch (e: any) {
      toast({
        title: "Fehler beim Entwickler-Login",
        description: e.message,
        variant: "destructive",
      });
    } finally {
      setDevLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-background">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm space-y-8"
      >
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-primary/10 mb-4">
            <BookOpen className="w-7 h-7 text-primary" />
          </div>
          <h1 className="text-2xl font-display font-bold text-foreground">
            {isLogin ? "Anmelden" : "Registrieren"}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {isLogin ? "Melde dich an, um deine Foliensätze zu verwalten." : "Erstelle ein Konto, um loszulegen."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">E-Mail</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="name@beispiel.de"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Passwort</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="••••••••"
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading || devLoading}>
            {loading ? "Laden…" : isLogin ? "Anmelden" : "Registrieren"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={handleDeveloperLogin}
            disabled={loading || devLoading}
          >
            {devLoading ? "Entwickler-Login läuft…" : "Mit Entwicklerkonto anmelden"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          {isLogin ? "Noch kein Konto?" : "Bereits registriert?"}{" "}
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="text-primary hover:underline font-medium"
          >
            {isLogin ? "Registrieren" : "Anmelden"}
          </button>
        </p>
      </motion.div>
    </div>
  );
}

