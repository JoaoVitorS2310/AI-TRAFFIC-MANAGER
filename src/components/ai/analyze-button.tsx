"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AnalyzeButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function analyze() {
    setLoading(true);
    try {
      await fetch("/api/ai/analyze", { method: "POST" });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button onClick={analyze} loading={loading}>
      {!loading && <Sparkles aria-hidden />}
      {loading ? "Analisando..." : "Analisar campanhas"}
    </Button>
  );
}
