'use client';

import { motion } from 'framer-motion';

interface Table {
  id: string;
  tableNumber: number;
  status: string;
  capacity?: number;
}

interface TableHeatmapProps {
  tables: Table[];
  branchName?: string;
}

const STATUS_CONFIG: Record<string, { label: string; bg: string; border: string; dot: string }> = {
  AVAILABLE: { label: 'Free',      bg: 'bg-[#1E1914]',      border: 'border-[#D4AF37]/15', dot: 'bg-[#D6C7AE]' },
  OCCUPIED:  { label: 'Occupied',  bg: 'bg-[#D4AF37]/20',   border: 'border-[#D4AF37]/60', dot: 'bg-[#D4AF37]' },
  BILL_PENDING: { label: 'Bill',   bg: 'bg-[#D4AF37]/30',   border: 'border-[#D4AF37]',    dot: 'bg-[#FFE29A]' },
  RESERVED:  { label: 'Reserved',  bg: 'bg-[#28211A]',      border: 'border-[#D4AF37]/40', dot: 'bg-[#C9A227]' },
  CLEANING:  { label: 'Cleaning',  bg: 'bg-[#28211A]',      border: 'border-[#D6C7AE]/30', dot: 'bg-[#D6C7AE]' },
};

const LEGEND = [
  { status: 'AVAILABLE',    label: 'Free' },
  { status: 'OCCUPIED',     label: 'Occupied' },
  { status: 'BILL_PENDING', label: 'Bill Due' },
  { status: 'RESERVED',     label: 'Reserved' },
];

export function TableHeatmap({ tables, branchName }: TableHeatmapProps) {
  const occupied  = tables.filter((t) => t.status === 'OCCUPIED').length;
  const billDue   = tables.filter((t) => t.status === 'BILL_PENDING').length;
  const available = tables.filter((t) => t.status === 'AVAILABLE').length;

  return (
    <div>
      {branchName && (
        <div className="mb-3 text-xs font-bold uppercase tracking-widest text-[#D6C7AE]">
          {branchName}
        </div>
      )}

      {/* Summary pills */}
      <div className="mb-4 flex flex-wrap gap-2">
        <span className="rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3 py-1 text-[11px] font-bold text-[#D4AF37]">
          {occupied} Occupied
        </span>
        {billDue > 0 && (
          <span className="rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/20 px-3 py-1 text-[11px] font-bold text-[#FFE29A]">
            {billDue} Bill Due
          </span>
        )}
        <span className="rounded-full border border-[#D4AF37]/15 bg-[#1E1914] px-3 py-1 text-[11px] font-semibold text-[#D6C7AE]">
          {available} Free
        </span>
      </div>

      {/* Grid heatmap */}
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-8">
        {tables.map((t, i) => {
          const cfg = STATUS_CONFIG[t.status] ?? STATUS_CONFIG.AVAILABLE;
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.03, duration: 0.2 }}
              title={`Table #${t.tableNumber} — ${cfg.label}${t.capacity ? ` (${t.capacity} seats)` : ''}`}
              className={`flex flex-col items-center justify-center rounded-xl border p-2.5 text-center transition ${cfg.bg} ${cfg.border}`}
            >
              <div className={`mb-1 h-2 w-2 rounded-full ${cfg.dot}`} />
              <div className="font-display text-sm font-bold text-[#FFF9ED]">
                T{t.tableNumber}
              </div>
              <div className="text-[9px] text-[#D6C7AE]">{cfg.label}</div>
            </motion.div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap gap-3">
        {LEGEND.map((l) => {
          const cfg = STATUS_CONFIG[l.status];
          return (
            <div key={l.status} className="flex items-center gap-1.5 text-[10px] text-[#D6C7AE]">
              <span className={`h-2 w-2 rounded-full ${cfg.dot}`} />
              {l.label}
            </div>
          );
        })}
      </div>
    </div>
  );
}
