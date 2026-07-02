// import { motion, AnimatePresence } from "motion/react";
// import { useEffect, useMemo, useState } from "react";

// type Props = {
//   /** ISO date string from server, e.g. session.expires_at */
//   expiresAt: string | Date | null | undefined;
//   /** Total session length in seconds — used for progress bar. Defaults to time-from-now on first mount. */
//   totalSeconds?: number;
//   /** Called once when countdown hits 0 */
//   onExpire?: () => void;
//   /** Optional label shown before timer (default: "หมดอายุใน") */
//   label?: string;
// };

// function pad(n: number) {
//   return n.toString().padStart(2, "0");
// }

// function getRemaining(target: number) {
//   return Math.max(0, Math.floor((target - Date.now()) / 1000));
// }

// export function CountdownBar({
//   expiresAt,
//   totalSeconds,
//   onExpire,
//   label = "หมดอายุใน",
// }: Props) {
//   const targetMs = useMemo(() => {
//     if (!expiresAt) return null;
//     const t = typeof expiresAt === "string" ? new Date(expiresAt).getTime() : expiresAt.getTime();
//     return Number.isFinite(t) ? t : null;
//   }, [expiresAt]);

//   const [remaining, setRemaining] = useState(() => (targetMs ? getRemaining(targetMs) : 0));
//   const [initialTotal] = useState(() =>
//     totalSeconds ?? (targetMs ? Math.max(1, getRemaining(targetMs)) : 1),
//   );

//   useEffect(() => {
//     if (!targetMs) return;
//     setRemaining(getRemaining(targetMs));
//     const id = window.setInterval(() => {
//       const next = getRemaining(targetMs);
//       setRemaining(next);
//       if (next <= 0) {
//         window.clearInterval(id);
//         onExpire?.();
//       }
//     }, 500);
//     return () => window.clearInterval(id);
//   }, [targetMs, onExpire]);

//   if (!targetMs) return null;

//   const total = totalSeconds ?? initialTotal;
//   const pct = Math.max(0, Math.min(100, (remaining / total) * 100));
//   const minutes = Math.floor(remaining / 60);
//   const seconds = remaining % 60;
//   const lowTime = remaining <= 30 && remaining > 0;
//   const expired = remaining === 0;

//   return (
//     <motion.div
//       initial={{ opacity: 0, y: -8 }}
//       animate={{ opacity: 1, y: 0 }}
//       className="relative overflow-hidden rounded-2xl border border-border bg-card/80 px-4 py-2.5 shadow-soft backdrop-blur"
//     >
//       <div className="flex items-center justify-between gap-3">
//         <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
//           <motion.span
//             animate={lowTime ? { rotate: [0, -10, 10, -6, 6, 0] } : { rotate: 0 }}
//             transition={{ duration: 0.6, repeat: lowTime ? Infinity : 0, repeatDelay: 0.3 }}
//             className="text-base"
//             aria-hidden
//           >
//             {expired ? "🧁" : lowTime ? "⏰" : "⏳"}
//           </motion.span>
//           <span>{expired ? "เซสชันหมดอายุแล้ว" : label}</span>
//         </div>

//         <div
//           className={`flex items-baseline gap-0.5 font-display tabular-nums ${
//             lowTime ? "text-destructive" : "text-foreground"
//           }`}
//         >
//           <AnimatePresence mode="popLayout">
//             <motion.span
//               key={`m-${minutes}`}
//               initial={{ y: -8, opacity: 0 }}
//               animate={{ y: 0, opacity: 1 }}
//               exit={{ y: 8, opacity: 0 }}
//               transition={{ duration: 0.18 }}
//               className="text-lg font-bold"
//             >
//               {pad(minutes)}
//             </motion.span>
//           </AnimatePresence>
//           <span className="text-lg font-bold opacity-60">:</span>
//           <AnimatePresence mode="popLayout">
//             <motion.span
//               key={`s-${seconds}`}
//               initial={{ y: -8, opacity: 0 }}
//               animate={{ y: 0, opacity: 1 }}
//               exit={{ y: 8, opacity: 0 }}
//               transition={{ duration: 0.18 }}
//               className="text-lg font-bold"
//             >
//               {pad(seconds)}
//             </motion.span>
//           </AnimatePresence>
//         </div>
//       </div>

//       {/* progress track */}
//       <div className="relative mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
//         <motion.div
//           className={`h-full rounded-full ${
//             lowTime
//               ? "bg-gradient-to-r from-destructive to-primary"
//               : "bg-gradient-to-r from-peach via-primary to-mint"
//           }`}
//           animate={{ width: `${pct}%` }}
//           transition={{ duration: 0.6, ease: "linear" }}
//         />
//         {/* shimmer */}
//         {!expired && (
//           <motion.div
//             className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent"
//             animate={{ x: ["-100%", "300%"] }}
//             transition={{ duration: 2.4, repeat: Infinity, ease: "linear" }}
//           />
//         )}
//       </div>
//     </motion.div>
//   );
// }
