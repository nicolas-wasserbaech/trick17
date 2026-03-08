import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import trick17Logo from "@/assets/trick17-logo.png";
import { motion } from "framer-motion";

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isForgotPassword) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        toast({
          title: "E-Mail gesendet",
          description: "Falls ein Konto mit dieser E-Mail existiert, erhältst du einen Link zum Zurücksetzen.",
        });
        setIsForgotPassword(false);
      } else if (isLogin) {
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


  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-background">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm space-y-8"
      >
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 mb-4">
            <img src={trick17Logo} alt="Trick17 Logo" className="w-16 h-16" />
          </div>
          <h1 className="text-2xl font-display font-bold text-foreground">
            {isForgotPassword ? "Passwort vergessen" : isLogin ? "Anmelden" : "Registrieren"}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {isForgotPassword
              ? "Gib deine E-Mail ein, um einen Reset-Link zu erhalten."
              : isLogin
                ? "Melde dich an, um deine Foliensätze zu verwalten."
                : "Erstelle ein Konto, um loszulegen."}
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
          {!isForgotPassword && (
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
          )}
          {isLogin && !isForgotPassword && (
            <div className="text-right">
              <button
                type="button"
                onClick={() => setIsForgotPassword(true)}
                className="text-sm text-primary hover:underline"
              >
                Passwort vergessen?
              </button>
            </div>
          )}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading
              ? "Laden…"
              : isForgotPassword
                ? "Reset-Link senden"
                : isLogin
                  ? "Anmelden"
                  : "Registrieren"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          {isForgotPassword ? (
            <button
              onClick={() => setIsForgotPassword(false)}
              className="text-primary hover:underline font-medium"
            >
              Zurück zur Anmeldung
            </button>
          ) : (
            <>
              {isLogin ? "Noch kein Konto?" : "Bereits registriert?"}{" "}
              <button
                onClick={() => setIsLogin(!isLogin)}
                className="text-primary hover:underline font-medium"
              >
                {isLogin ? "Registrieren" : "Anmelden"}
              </button>
            </>
          )}
        </p>
      </motion.div>
    </div>
  );
}

