"use client";

import Image from "next/image";
import { createPortal } from "react-dom";
import { Copy, Printer, X } from "lucide-react";
import { toast } from "sonner";

import { formatCurrency, formatDateIndo, formatTimeSlot } from "@/shared/lib/format";
import { StatusBadge } from "@/shared/components/status-badge";
import { useDialog } from "@/shared/lib/use-dialog";

export interface ETicketData {
  code: string;
  courtName: string;
  date: string;
  startTime: number;
  endTime: number;
  totalPrice: number;
  userName: string;
  userPhone: string;
  status: string;
}

export function ETicketModal({
  tickets,
  notice,
  onClose,
}: {
  tickets: ETicketData[];
  notice?: string | null;
  onClose: () => void;
}) {
  const dialogRef = useDialog<HTMLDivElement>(onClose, tickets.length > 0);

  if (tickets.length === 0 || typeof document === "undefined") return null;

  const headingId = `e-ticket-heading-${tickets[0].code.slice(0, 8)}`;

  return createPortal(
    <div
      className="print-ticket-modal fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy/70 p-4 print:static print:block print:overflow-visible print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="my-auto w-full max-w-md space-y-3 print:my-0 print:max-w-none print:space-y-4"
      >
        {notice ? (
          <p className="rounded-[2px] border border-terracotta bg-terracotta/10 px-3 py-2 font-mono text-[11px] uppercase leading-relaxed tracking-wide text-terracotta print:hidden">
            {notice}
          </p>
        ) : null}

        {tickets.map((ticket, index) => {
          const ticketHeadingId = index === 0 ? headingId : `${headingId}-${index}`;
          const durationHours = Math.max(1, ticket.endTime - ticket.startTime);
          const isPending = ticket.status === "PENDING_PAYMENT";
          return (
            <div
              key={ticket.code}
              className="print-ticket overflow-hidden rounded-[2px] border-2 border-navy bg-paper print:mb-4 print:break-inside-avoid"
              id={`printable-ticket-${ticket.code.slice(0, 8)}`}
            >
              <div className="flex items-center justify-between gap-3 bg-navy px-5 py-4 text-paper">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-paper/40 bg-paper">
                    <Image
                      src="/logo.png"
                      alt="Omah Guyub Logo"
                      width={40}
                      height={40}
                      className="h-full w-full object-cover"
                    />
                  </span>
                  <div>
                    <span className="block font-mono text-[11px] uppercase tracking-[0.2em] text-terracotta-bright">
                      OMAH GUYUB · ARENA BULUTANGKIS
                    </span>
                    <h3 id={ticketHeadingId} className="mt-0.5 font-display text-lg font-bold sm:text-xl">
                      E-TIKET RESERVASI
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup e-ticket"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] border border-paper/30 font-mono text-[11px] uppercase text-paper transition-colors hover:border-paper print:hidden"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy bg-birch px-5 py-3">
                <div className="min-w-0 flex-1">
                  <span className="block font-mono text-[11px] uppercase text-slate-muted">
                    Kode Booking
                  </span>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2">
                    <span className="break-all font-mono text-sm font-bold tracking-wide text-navy">
                      {ticket.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard
                          .writeText(ticket.code)
                          .then(() => toast.success("Kode booking disalin"))
                          .catch(() => toast.error("Gagal menyalin kode booking"));
                      }}
                      className="inline-flex items-center gap-1 rounded-[2px] border border-navy/40 bg-paper px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-navy transition-colors hover:bg-navy hover:text-paper print:hidden"
                    >
                      <Copy className="h-3 w-3" strokeWidth={1.5} />
                      Salin
                    </button>
                  </div>
                </div>
                <StatusBadge status={ticket.status} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 bg-cobalt px-5 py-2 font-mono text-[11px] uppercase tracking-wider text-paper">
                <span>Standar BWF · Arena Indoor</span>
                <span>Check-in 15 mnt awal</span>
              </div>

              <div className="space-y-4 p-5">
                <div className="grid grid-cols-2 gap-3 border-b border-navy/15 pb-3 font-mono text-xs">
                  <div>
                    <span className="block text-[11px] uppercase text-slate-muted">Pemesan</span>
                    <span className="mt-0.5 block font-bold text-navy">{ticket.userName}</span>
                  </div>
                  <div>
                    <span className="block text-[11px] uppercase text-slate-muted">WhatsApp</span>
                    <span className="mt-0.5 block font-bold text-navy">{ticket.userPhone}</span>
                  </div>
                  <div>
                    <span className="block text-[11px] uppercase text-slate-muted">Lapangan</span>
                    <span className="mt-0.5 block font-semibold text-navy">{ticket.courtName}</span>
                  </div>
                  <div>
                    <span className="block text-[11px] uppercase text-slate-muted">Total Biaya</span>
                    <span className="mt-0.5 block font-bold text-terracotta">
                      {formatCurrency(ticket.totalPrice)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-navy/20 bg-chalk p-3 font-mono text-xs">
                  <div>
                    <span className="block text-[11px] uppercase text-slate-muted">Jadwal main</span>
                    <span className="mt-0.5 block font-semibold text-navy">
                      {formatDateIndo(new Date(ticket.date))}
                    </span>
                    <span className="block font-semibold text-navy">
                      {formatTimeSlot({ startTime: ticket.startTime, endTime: ticket.endTime })} WIB
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[11px] uppercase text-slate-muted">Durasi</span>
                    <span className="mt-0.5 block font-bold text-navy">{durationHours} Jam</span>
                  </div>
                </div>

                <div className="rounded-[2px] border border-navy/25 bg-chalk p-3 font-mono text-[11px] leading-relaxed">
                  <p className="font-bold uppercase tracking-wide text-navy">
                    Tunjukkan e-tiket ini di meja resepsionis saat kedatangan.
                  </p>
                  <p className="mt-1 text-slate-muted">
                    WhatsApp Admin: +62 813-3117-0400 · Lokasi: Omah Guyub Arena
                  </p>
                  <p className="mt-1.5 uppercase tracking-wide text-terracotta">
                    {isPending
                      ? "Status belum lunas — selesaikan pembayaran sebelum batas waktu agar slot tidak terlepas."
                      : "Jangan bagikan kode booking/e-tiket kepada pihak yang tidak berkepentingan."}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 print:hidden">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-[2px] border border-navy bg-birch px-3 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-navy transition-colors hover:bg-navy hover:text-paper"
                  >
                    <Printer className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Cetak / Simpan PDF
                  </button>
                  <a
                    href={`/bookings/${ticket.code}`}
                    className="flex min-h-11 flex-1 items-center justify-center rounded-[2px] border border-navy bg-terracotta px-3 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-paper transition-colors hover:bg-navy"
                  >
                    {isPending ? "Bayar tiket ini" : "Detail tiket"}
                  </a>
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-11 flex-1 rounded-[2px] border border-navy/30 bg-paper px-3 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-navy transition-colors hover:bg-birch"
                  >
                    Selesai
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>,
    document.body
  );
}
