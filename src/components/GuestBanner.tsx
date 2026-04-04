import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { useState } from "react";

export function GuestBanner() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="bg-primary/10 border-b border-primary/20 px-4 py-2.5 flex items-center justify-center gap-3 text-sm shrink-0">
      <span className="text-foreground">
        Du nutzt Trick17 ohne Konto.{" "}
        <Link to="/auth?signup=true" className="text-primary font-semibold hover:underline">
          Erstelle ein Konto
        </Link>
        , um deine Karteikarten dauerhaft zu speichern.
      </span>
      <button
        onClick={() => setDismissed(true)}
        className="text-muted-foreground hover:text-foreground transition-colors ml-2 shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
