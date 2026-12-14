import { useEffect, useState } from "react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { DEFAULT_WEIGHTS } from "@/lib/utils";
import type { WeightConfig } from "@/types/resilience";

interface WeightSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  weights: WeightConfig;
  onApply: (next: WeightConfig) => void;
  onReset: () => void;
}

const WEIGHT_FIELDS: Array<{
  key: keyof WeightConfig;
  label: string;
  hint: string;
}> = [
  {
    key: "severity",
    label: "Keparahan terkonfirmasi",
    hint: "Tingkat sumbatan/luapan dari foto atau verifikasi petugas",
  },
  {
    key: "reporters",
    label: "Pelapor berbeda",
    hint: "Jumlah warga unik yang melaporkan titik klaster yang sama",
  },
  {
    key: "recurring",
    label: "Muncul kembali",
    hint: "Titik bermasalah lagi setelah sebelumnya berstatus Selesai",
  },
  {
    key: "age",
    label: "Usia laporan",
    hint: "Lama hari laporan terbuka sejak laporan pertama masuk",
  },
  {
    key: "publicFacility",
    label: "Dekat fasilitas publik",
    hint: "Kedekatan titik dengan sekolah, puskesmas, pasar, atau jalan utama",
  },
];

export function WeightSettingsDialog({
  open,
  onOpenChange,
  weights,
  onApply,
  onReset,
}: WeightSettingsDialogProps) {
  const [draft, setDraft] = useState<WeightConfig>(weights);

  useEffect(() => {
    if (open) {
      setDraft(weights);
    }
  }, [open, weights]);

  const total =
    draft.severity +
    draft.reporters +
    draft.recurring +
    draft.age +
    draft.publicFacility;
  const isValid = total === 100;

  const handleReset = () => {
    setDraft(DEFAULT_WEIGHTS);
    onReset();
  };

  const handleAutoBalance = () => {
    if (total === 0) {
      setDraft(DEFAULT_WEIGHTS);
      return;
    }
    const keys = WEIGHT_FIELDS.map((f) => f.key);
    const scaled: WeightConfig = { ...draft };
    let running = 0;
    keys.forEach((k, idx) => {
      if (idx === keys.length - 1) {
        scaled[k] = Math.max(0, 100 - running);
      } else {
        const val = Math.round((draft[k] / total) * 100);
        scaled[k] = val;
        running += val;
      }
    });
    setDraft(scaled);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-5 w-5 text-[#1A8A7E]" />
            <DialogTitle>Atur bobot skor</DialogTitle>
          </div>
          <DialogDescription>
            Sesuaikan bobot lima komponen prioritas. Total seluruh bobot wajib
            tepat 100%.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          <div className="flex items-center justify-between rounded-xl bg-[#EEF3F6] px-3.5 py-2.5 text-sm">
            <span className="font-semibold text-[#0B3A5B]">Total bobot</span>
            <div className="flex items-center gap-2">
              <Badge variant={isValid ? "teal" : "high"}>{total}%</Badge>
              {!isValid && (
                <button
                  type="button"
                  onClick={handleAutoBalance}
                  className="text-xs font-semibold text-[#1A8A7E] underline hover:text-[#147268]"
                >
                  Seimbangkan ke 100%
                </button>
              )}
            </div>
          </div>

          {WEIGHT_FIELDS.map((field) => (
            <div key={field.key} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-[#0B3A5B]">
                  {field.label}
                </span>
                <span className="font-mono font-bold text-[#0B3A5B]">
                  {draft[field.key]}%
                </span>
              </div>
              <Slider
                value={[draft[field.key]]}
                min={0}
                max={70}
                step={5}
                aria-label={field.label}
                onValueChange={([val]) =>
                  setDraft((prev) => ({ ...prev, [field.key]: val }))
                }
              />
              <p className="text-[11px] text-[#5B6B7B]">{field.hint}</p>
            </div>
          ))}

          <p className="rounded-lg border border-[#0B3A5B]/15 bg-[#EEF3F6]/70 px-3 py-2 text-xs font-medium text-[#5B6B7B]">
            Bobot awal adalah asumsi yang dapat diubah OPD.
          </p>
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button type="button" variant="outline" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" />
            Reset ke bawaan
          </Button>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={!isValid}
              onClick={() => {
                onApply(draft);
                onOpenChange(false);
              }}
            >
              Terapkan bobot
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
