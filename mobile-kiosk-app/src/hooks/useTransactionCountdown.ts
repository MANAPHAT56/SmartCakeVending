import { useEffect, useState } from "react";

export function useTransactionCountdown(expiresAt: string | null | undefined) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!expiresAt) return;

    const calc = () => {
      const diff = Math.floor(
        (new Date(expiresAt).getTime() - Date.now()) / 1000,
      );
      setSecondsLeft(Math.max(0, diff));
    };

    calc();
    const interval = window.setInterval(calc, 1000);
    return () => window.clearInterval(interval);
  }, [expiresAt]);

  if (secondsLeft === null) return null;

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const label = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  const isWarning = secondsLeft <= 120; // เหลือน้อยกว่า 2 นาที
  const isCritical = secondsLeft <= 60;
  const isExpired = secondsLeft === 0;

  return { secondsLeft, label, isWarning, isCritical, isExpired };
}