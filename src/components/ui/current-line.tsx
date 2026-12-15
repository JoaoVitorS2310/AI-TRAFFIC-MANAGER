"use client";

import { motion, useReducedMotion } from "framer-motion";

/**
 * Único gesto de marca do painel: um fio de cobre que percorre a largura
 * uma vez, como correnteza. Decorativo, então fica fora da árvore de leitura.
 */
export function CurrentLine() {
  const reduced = useReducedMotion();

  return (
    <motion.div
      aria-hidden
      className="mt-6 h-px origin-left bg-gradient-to-r from-primary via-primary/40 to-transparent"
      initial={reduced ? { opacity: 0 } : { scaleX: 0, opacity: 0 }}
      animate={reduced ? { opacity: 1 } : { scaleX: 1, opacity: 1 }}
      transition={{ duration: reduced ? 0.01 : 0.9, ease: [0.22, 1, 0.36, 1] }}
    />
  );
}
