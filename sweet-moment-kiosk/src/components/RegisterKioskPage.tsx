import { useCallback, useEffect, useState } from "react";
import { Delete, KeySquare, Loader2, MonitorSmartphone, Search, X } from "lucide-react";
import { useDeviceRegistration } from "../hooks/useDeviceRegistration";
import { FloatingDecorations } from "./FloatingDecorations";
import { searchUnregisteredMachines } from "@/lib/api/client";
import type { MachineRegistrationCandidate } from "@/types/kiosk";
import { th } from "@/i18n/th";

interface RegisterKioskPageProps {
  machineUuid: string | null;
  onSuccess: (machineId: string) => void;
}

const REGISTRATION_KEYS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".split("");
const REGISTRATION_KEY_SET = new Set(REGISTRATION_KEYS);

function normalizeRegistrationCode(value: string) {
  const raw = value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8);

  if (raw.length <= 4) return raw;
  return `${raw.slice(0, 4)}-${raw.slice(4)}`;
}

function machineUuidOf(machine: MachineRegistrationCandidate | null) {
  return machine?.machine_uuid ?? machine?.machineUuid ?? null;
}

export function RegisterKioskPage({ machineUuid, onSuccess }: RegisterKioskPageProps) {
  const [machineSearch, setMachineSearch] = useState("");
  const [machines, setMachines] = useState<MachineRegistrationCandidate[]>([]);
  const [machineLoading, setMachineLoading] = useState(false);
  const [machineError, setMachineError] = useState<string | null>(null);
  const [selectedMachine, setSelectedMachine] = useState<MachineRegistrationCandidate | null>(
    machineUuid
      ? {
          machine_uuid: machineUuid,
          name: th.thisKiosk,
          location: th.storedMachineUuid,
        }
      : null,
  );
  const [code, setCode] = useState("");

  const selectedMachineUuid = machineUuidOf(selectedMachine);
  const { state, error, requestId, register } = useDeviceRegistration(selectedMachineUuid);
  const locked = state === "verifying" || state === "pending" || state === "success";
  const rawCode = code.replace(/[^A-Z0-9]/g, "");

  const appendKey = useCallback((key: string) => {
    if (locked) return;
    setCode((current) => normalizeRegistrationCode(`${current}${key}`));
  }, [locked]);

  const removeKey = useCallback(() => {
    if (locked) return;
    setCode((current) => normalizeRegistrationCode(current.replace(/[^A-Z0-9]/g, "").slice(0, -1)));
  }, [locked]);

  const clearCode = useCallback(() => {
    if (locked) return;
    setCode("");
  }, [locked]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedMachineUuid || rawCode.length !== 8 || locked) return;
    void register(code, onSuccess);
  };

  useEffect(() => {
    if (selectedMachine) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setMachineLoading(true);
      setMachineError(null);

      try {
        const result = await searchUnregisteredMachines(machineSearch);
        if (!cancelled) {
          setMachines(result);
        }
      } catch (err) {
        if (!cancelled) {
          setMachineError(err instanceof Error ? err.message : th.searchMachinesFailed);
        }
      } finally {
        if (!cancelled) {
          setMachineLoading(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [machineSearch, selectedMachine]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toUpperCase();

      if (!selectedMachine) {
        if (REGISTRATION_KEY_SET.has(key)) {
          event.preventDefault();
          setMachineSearch((current) => `${current}${key}`);
          return;
        }

        if (event.key === "Backspace" || event.key === "Delete") {
          event.preventDefault();
          setMachineSearch((current) => current.slice(0, -1));
          return;
        }

        if (event.key === "Escape") {
          event.preventDefault();
          setMachineSearch("");
        }
        return;
      }

      if (locked) return;

      if (REGISTRATION_KEY_SET.has(key)) {
        event.preventDefault();
        appendKey(key);
        return;
      }

      if (event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        removeKey();
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        clearCode();
        return;
      }

      if (event.key === "Enter" && rawCode.length === 8) {
        event.preventDefault();
        void register(code, onSuccess);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [appendKey, clearCode, code, locked, onSuccess, rawCode.length, register, removeKey, selectedMachine]);

  return (
    <main className="kiosk-safe-bottom relative flex h-screen w-screen flex-col items-center justify-center overflow-hidden bg-background">
      <FloatingDecorations />

      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center gap-6 rounded-3xl bg-card/95 p-10 shadow-2xl backdrop-blur-xl">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="mb-2 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary">
            <MonitorSmartphone className="h-10 w-10" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {th.registerTitle}
          </h1>
          <p className="text-sm text-muted-foreground">{th.registerDesc}</p>
          {selectedMachineUuid && (
            <p className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-muted-foreground">
              {th.machineUuid(selectedMachineUuid)}
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-2 flex w-full flex-col gap-5">
          {!selectedMachine ? (
            <MachinePicker
              search={machineSearch}
              onAppendSearchKey={(key) => setMachineSearch((current) => `${current}${key}`)}
              onDeleteSearchKey={() => setMachineSearch((current) => current.slice(0, -1))}
              onClearSearch={() => setMachineSearch("")}
              loading={machineLoading}
              error={machineError}
              machines={machines}
              onSelect={(machine) => {
                setSelectedMachine(machine);
                setCode("");
              }}
            />
          ) : (
            <>
              <div className="rounded-2xl bg-primary/10 p-4 text-sm font-semibold text-primary">
                {th.selectedMachine(selectedMachine.name)}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMachine(null);
                    setCode("");
                  }}
                  disabled={locked || Boolean(machineUuid)}
                  className="ml-3 font-bold underline disabled:opacity-50"
                >
                  {th.changeMachine}
                </button>
              </div>

              {error && (
                <div className="rounded-xl bg-destructive/10 p-4 text-center text-sm font-semibold text-destructive">
                  {error}
                </div>
              )}

              {state === "pending" && (
                <div className="rounded-xl bg-primary/10 p-4 text-center text-sm font-semibold text-primary">
                  {th.registrationPending(requestId ? String(requestId) : null)}
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground">
                  {th.registrationCode}
                </label>
                <div className="relative">
                  <KeySquare className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                  <div
                    aria-label={th.registrationCode}
                    className="min-h-[60px] w-full rounded-xl border border-input bg-background py-3 pl-10 pr-4 text-center text-2xl font-bold tracking-widest text-foreground"
                  >
                    {code || (
                      <span className="text-muted-foreground/50">
                        {th.registrationCodePlaceholder}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-6 gap-2 rounded-2xl bg-secondary/50 p-3">
                {REGISTRATION_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    disabled={locked || rawCode.length >= 8}
                    onClick={() => appendKey(key)}
                    className="flex h-12 items-center justify-center rounded-xl bg-card text-lg font-black text-foreground shadow-sm transition active:scale-95 disabled:opacity-40"
                  >
                    {key}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={locked || !code}
                  onClick={removeKey}
                  className="col-span-3 flex h-12 items-center justify-center gap-2 rounded-xl bg-card text-sm font-bold text-foreground shadow-sm transition active:scale-95 disabled:opacity-40"
                >
                  <Delete className="h-4 w-4" />
                  {th.delete}
                </button>
                <button
                  type="button"
                  disabled={locked || !code}
                  onClick={clearCode}
                  className="col-span-3 flex h-12 items-center justify-center gap-2 rounded-xl bg-card text-sm font-bold text-destructive shadow-sm transition active:scale-95 disabled:opacity-40"
                >
                  <X className="h-4 w-4" />
                  {th.clear}
                </button>
              </div>

              <button
                type="submit"
                disabled={rawCode.length !== 8 || locked}
                className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-primary py-3.5 text-sm font-bold text-primary-foreground shadow-md transition-all hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
              >
                {state === "verifying" ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    {th.sendingRequest}
                  </>
                ) : state === "success" ? (
                  th.registered
                ) : state === "pending" ? (
                  th.waitingApproval
                ) : (
                  th.submitRegistration
                )}
              </button>
            </>
          )}
        </form>
      </div>
    </main>
  );
}

function MachinePicker({
  search,
  onAppendSearchKey,
  onDeleteSearchKey,
  onClearSearch,
  loading,
  error,
  machines,
  onSelect,
}: {
  search: string;
  onAppendSearchKey: (key: string) => void;
  onDeleteSearchKey: () => void;
  onClearSearch: () => void;
  loading: boolean;
  error: string | null;
  machines: MachineRegistrationCandidate[];
  onSelect: (machine: MachineRegistrationCandidate) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <label className="text-sm font-semibold text-foreground">{th.machineSearchLabel}</label>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <div className="min-h-[52px] w-full rounded-xl border border-input bg-background py-3 pl-10 pr-4 text-lg font-bold text-foreground">
          {search || (
            <span className="text-muted-foreground/50">{th.machineSearchPlaceholder}</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-6 gap-2 rounded-2xl bg-secondary/50 p-3">
        {REGISTRATION_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => onAppendSearchKey(key)}
            className="flex h-11 items-center justify-center rounded-xl bg-card text-base font-black text-foreground shadow-sm transition active:scale-95"
          >
            {key}
          </button>
        ))}
        <button
          type="button"
          disabled={!search}
          onClick={onDeleteSearchKey}
          className="col-span-3 flex h-11 items-center justify-center gap-2 rounded-xl bg-card text-sm font-bold text-foreground shadow-sm transition active:scale-95 disabled:opacity-40"
        >
          <Delete className="h-4 w-4" />
          {th.delete}
        </button>
        <button
          type="button"
          disabled={!search}
          onClick={onClearSearch}
          className="col-span-3 flex h-11 items-center justify-center gap-2 rounded-xl bg-card text-sm font-bold text-destructive shadow-sm transition active:scale-95 disabled:opacity-40"
        >
          <X className="h-4 w-4" />
          {th.clear}
        </button>
      </div>

      <div className="max-h-72 space-y-2 overflow-y-auto rounded-2xl bg-secondary/40 p-3">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm font-bold text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            {th.searchingMachines}
          </div>
        ) : error ? (
          <p className="py-4 text-center text-sm font-bold text-destructive">{error}</p>
        ) : machines.length === 0 ? (
          <p className="py-4 text-center text-sm font-bold text-muted-foreground">
            {th.noMachinesFound}
          </p>
        ) : (
          machines.map((machine) => {
            const uuid = machineUuidOf(machine);
            return (
              <button
                key={uuid}
                type="button"
                onClick={() => onSelect(machine)}
                className="w-full rounded-xl bg-card p-3 text-left shadow-sm transition active:scale-[0.99]"
              >
                <p className="font-bold text-foreground">{machine.name}</p>
                <p className="mt-1 text-xs font-semibold text-muted-foreground">
                  {machine.location}
                </p>
                <p className="mt-1 truncate text-[11px] font-semibold text-muted-foreground/70">
                  {uuid}
                </p>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
