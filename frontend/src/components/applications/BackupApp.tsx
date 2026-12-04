import { CheckCircle2, HardDrive, PlayCircle } from "lucide-react";
import { useState } from "react";
import { fetchBackup, LIMITS } from "../../lib/applications";
import { cn } from "../../lib/format";
import { useHanoi } from "../../store/hanoi";
import { Button } from "../ui/Button";
import { Chip, SectionLabel } from "../ui/Card";
import { Slider } from "../ui/Slider";
import { Field, PALETTE, ProofRow, SourceTag, useAsync } from "./shared";

export function BackupApp() {
  const [drives, setDrives] = useState(4);
  const [days, setDays] = useState(16);
  const [selected, setSelected] = useState<number | null>(null);
  const { data } = useAsync(() => fetchBackup(drives, days), [drives, days]);
  const loadHanoi = useHanoi((s) => s.load);

  const day = data && selected !== null ? data.schedule[selected - 1] : (data?.schedule.at(-1) ?? null);
  const compared = data ? data.schedule.filter((s) => s.hanoi_disc !== null) : [];
  const matched = compared.filter((s) => s.hanoi_disc === s.drive).length;

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 @xl:grid-cols-[220px_1fr]">
        <div className="grid content-start gap-3">
          <Field label="Backup drives" value={drives}>
            <Slider
              ariaLabel="Number of backup drives"
              value={drives}
              min={LIMITS.backup.minDrives}
              max={LIMITS.backup.maxDrives}
              onChange={(v) => {
                setDrives(v);
                setSelected(null);
              }}
            />
          </Field>
          <Field label="Days" value={days}>
            <Slider
              ariaLabel="Number of days"
              value={days}
              min={4}
              max={64}
              onChange={(v) => {
                setDays(v);
                setSelected(null);
              }}
            />
          </Field>
          <p className="text-xs leading-relaxed text-muted">
            Each night one drive is overwritten. On day <i>d</i> use the drive whose letter matches the disc Hanoi moves on move <i>d</i>.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                void loadHanoi({ n: Math.min(drives, 10), mode: "classic", pegs: 3 });
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              title="Load the simulation above with one disc per drive"
            >
              <PlayCircle size={13} /> Show {drives} discs in the simulation
            </Button>
            <SourceTag source={data?.source} />
          </div>
        </div>

        {data && (
          <div className="grid content-start gap-3">
            <div className="flex flex-wrap gap-2">
              {data.names.map((name, k) => (
                <div key={name} className="flex items-center gap-1.5 rounded-lg border border-line bg-sunken px-2 py-1 text-xs">
                  <HardDrive size={13} style={{ color: PALETTE[k] }} />
                  <b style={{ color: PALETTE[k] }}>{name}</b>
                  <span className="text-muted">every {data.period[k]} days</span>
                  <span className="text-faint">· {data.uses[k]}×</span>
                </div>
              ))}
            </div>

            <div>
              <SectionLabel className="mb-1.5">Schedule — click a day</SectionLabel>
              <div className="grid grid-cols-8 gap-1 @xl:grid-cols-[repeat(16,minmax(0,1fr))]">
                {data.schedule.map((s) => (
                  <button
                    key={s.day}
                    type="button"
                    onClick={() => setSelected(s.day)}
                    title={`Day ${s.day}: drive ${s.name}`}
                    className={cn(
                      "flex aspect-square flex-col items-center justify-center rounded-md text-[10px] leading-none text-white transition-transform hover:scale-110",
                      day?.day === s.day && "ring-2 ring-fg ring-offset-1 ring-offset-[var(--bg)]",
                    )}
                    style={{ background: PALETTE[s.drive] }}
                  >
                    <b className="text-xs">{s.name}</b>
                    <span className="opacity-80">{s.day}</span>
                  </button>
                ))}
              </div>
            </div>

            {day && (
              <div className="rounded-xl border border-line bg-sunken px-3 py-2 text-sm">
                <span className="text-muted">Day {day.day} — drive </span>
                <b style={{ color: PALETTE[day.drive] }}>{day.name}</b>
                <span className="text-muted"> is overwritten. You can restore data from </span>
                <b>{day.restore_points.map((a) => (a === 0 ? "today" : `${a} day${a > 1 ? "s" : ""} ago`)).join(", ")}</b>.
              </div>
            )}
          </div>
        )}
      </div>

      {data && (
        <>
          <div className="grid gap-1.5 overflow-x-auto rounded-xl border border-line bg-sunken p-3">
            <SectionLabel>Hanoi with {data.drives} discs vs. the backup schedule</SectionLabel>
            <table className="font-mono text-xs">
              <tbody>
                <tr className="text-faint">
                  <th className="pr-3 text-left font-sans font-medium">move / day</th>
                  {compared.map((s) => (
                    <td key={s.day} className="px-1 text-center">{s.day}</td>
                  ))}
                </tr>
                <tr>
                  <th className="pr-3 text-left font-sans font-medium text-muted">disc moved</th>
                  {compared.map((s) => (
                    <td key={s.day} className="px-1 text-center">{(s.hanoi_disc ?? 0) + 1}</td>
                  ))}
                </tr>
                <tr>
                  <th className="pr-3 text-left font-sans font-medium text-muted">drive used</th>
                  {compared.map((s) => (
                    <td key={s.day} className="px-1 text-center font-bold" style={{ color: PALETTE[s.drive] }}>
                      {s.name}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
            {compared.length < data.hanoi_moves && (
              <p className="text-xs text-muted">Increase the days to {data.hanoi_moves} to compare the whole Hanoi solution.</p>
            )}
          </div>

          <ProofRow realLabel="Days matching the Hanoi move" real={matched} recurrenceLatex={compared.length < data.hanoi_moves ? `\\text{days compared}` : `T_{${data.drives}} = 2^{${data.drives}}-1`} recurrence={compared.length} />

          <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <Chip tone="ok">
              <CheckCircle2 size={12} /> {data.drives} drives
            </Chip>
            keep backups up to <b className="text-fg">{data.oldest_backup_days} days</b> old, while the most-used drive (A) is reused every 2 days.
          </div>
        </>
      )}
    </div>
  );
}
