"use client";

import { useCallback, useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

interface NotificationLog {
  id: string;
  target: string;
  type: string;
  referenceId: string;
  status: "SENT" | "FAILED" | "ERROR";
  errorMessage?: string | null;
  retryCount: number;
  createdAt: string;
  idempotencyKey?: string | null;
}

interface NotificationsMeta {
  total: number;
  page: number;
  pageSize: number;
}

const PAGE_SIZE = 50;

const ACTION_BUTTON =
  "rounded-[2px] border px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors whitespace-nowrap";

function getStatusClass(status: "SENT" | "FAILED" | "ERROR"): string {
  if (status === "SENT") return "text-navy";
  if (status === "FAILED") return "text-terracotta";
  return "text-slate-muted";
}

function formatDateIndo(dateStr: string) {
  const date = new Date(dateStr);
  return date.toLocaleDateString("id-ID", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });
}

export default function AdminNotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);
  const [, setPage] = useState(1);
  const [meta, setMeta] = useState<NotificationsMeta>({ total: 0, page: 1, pageSize: PAGE_SIZE });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [q, setQ] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<NotificationLog | null>(null);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(meta.page),
        pageSize: String(PAGE_SIZE),
        status: statusFilter === "all" ? "" : statusFilter,
        type: typeFilter === "all" ? "" : typeFilter,
      });
      if (q.trim()) params.set("q", q);

      const res = await fetch(`/api/admin/notifications?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message ?? "Gagal memuat notifikasi");
      }
      setNotifications(data.data || []);
      setMeta({
        total: data.meta?.total ?? 0,
        page: data.meta?.page ?? meta.page,
        pageSize: data.meta?.pageSize ?? PAGE_SIZE,
      });
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : "Gagal memuat notifikasi");
    } finally {
      setLoading(false);
    }
  }, [meta.page, statusFilter, typeFilter, q]);

  useEffect(() => {
    const timer = setTimeout(fetchNotifications, 0);
    return () => clearTimeout(timer);
  }, [fetchNotifications]);

  const retryNotification = async (notification: NotificationLog) => {
    if (notification.status === "SENT") {
      toast.info("Notifikasi sudah terkirim, tidak perlu retry");
      return;
    }
    setError("");
    try {
      const res = await fetch(`/api/admin/notifications/${notification.id}/retry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Retry notifikasi berhasil");
        fetchNotifications();
      } else {
        toast.error(data.message ?? "Gagal retry notifikasi");
      }
    } catch {
      toast.error("Gagal melakukan retry, periksa koneksi");
    }
  };

  const deleteNotification = async (id: string) => {
    if (!confirm("Yakin ingin menghapus log notifikasi ini?")) return;
    setError("");
    try {
      const res = await fetch(`/api/admin/notifications/${id}?delete=true`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Log notifikasi dihapus");
        fetchNotifications();
      } else {
        toast.error(data.message ?? "Gagal menghapus log");
      }
    } catch {
      toast.error("Gagal menghapus log, periksa koneksi");
    }
  };

  if (loading) {
    return (
      <div className="p-8">
        <p className="font-mono text-[12px] uppercase tracking-wider text-slate-muted">
          Memuat data notifikasi…
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="space-y-3 px-4 py-10 text-center">
          <p className="font-mono text-[12px] uppercase tracking-wider text-terracotta">
            Gagal memuat data notifikasi
          </p>
          <p className="text-xs text-slate-muted">{error}</p>
          <button
            type="button"
            onClick={fetchNotifications}
            className="min-h-11 rounded-[2px] border border-navy bg-navy px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-paper"
          >
            Coba lagi
          </button>
        </div>
      </div>
    );
  }

  const visibleCount = notifications.length;
  const totalPages = Math.max(1, Math.ceil(meta.total / meta.pageSize));
  const from = meta.total === 0 ? 0 : (meta.page - 1) * meta.pageSize + 1;
  const to = Math.min(meta.total, meta.page * meta.pageSize);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-navy pb-3">
        <div>
          <span className="font-mono text-[12px] font-bold uppercase tracking-[0.22em] text-terracotta">
            Modul 05
          </span>
          <h1 className="mt-1 font-display text-xl font-bold tracking-tight sm:text-2xl">
            Dashboard Notifikasi WhatsApp
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-[2px] border border-navy/30 bg-paper px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-navy disabled:opacity-40"
          >
            <option value="all">Semua Status</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-[2px] border border-navy/30 bg-paper px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-navy disabled:opacity-40"
          >
            <option value="all">Semua Tipe</option>
          </select>
          <Input
            placeholder="Cari referensi ID atau target..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            disabled
            className="rounded-[2px] border border-navy/30 bg-paper px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-muted disabled:opacity-40 w-64"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 border border-navy bg-birch p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-muted">
            {from}–{to} dari {meta.total} notifikasi
          </span>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-slate-muted">
          {loading ? "Memuat…" : `${meta.page} dari ${totalPages}`}
        </span>
      </div>

      <section className="border border-navy bg-paper">
        {visibleCount === 0 ? (
          <p className="px-4 py-10 text-center font-mono text-[12px] uppercase tracking-wider text-slate-muted">
            Tidak ada notifikasi pada filter ini
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left">
              <thead>
                <tr className="border-b border-navy bg-birch">
                  {[
                    "ID",
                    "Tipe",
                    "Referensi",
                    "Target",
                    "Status",
                    "Error",
                    "Retry",
                    "Dibuat",
                    "Aksi",
                  ].map((header) => (
                    <th
                      key={header}
                      scope="col"
                      className="whitespace-nowrap px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-navy"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {notifications.map((notif) => (
                  <tr
                    key={notif.id}
                    className="border-b border-navy/10 last:border-0 hover:bg-birch/40"
                  >
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-navy">
                      {notif.id.slice(0, 8)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-slate-muted">
                        {notif.type}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-slate-muted">
                      {notif.referenceId.slice(0, 12)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-navy">
                      {notif.target}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span className={getStatusClass(notif.status)}>
                        {notif.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-terracotta">
                      {notif.errorMessage?.slice(0, 50) || "-"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => retryNotification(notif)}
                        disabled={notif.status === "SENT"}
                        className={`${ACTION_BUTTON} ${
                          notif.status === "SENT"
                            ? "border-navy/40 bg-paper text-navy disabled:opacity-50"
                            : "border-cobalt bg-cobalt text-paper hover:bg-navy hover:border-navy"
                        }`}
                      >
                        {notif.status === "SENT"
                          ? "Sudah terkirim"
                          : "Retry"}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-slate-muted">
                      {formatDateIndo(notif.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedNotification(notif);
                          setShowDialog(true);
                        }}
                        className="min-h-11 rounded-[2px] border border-navy/30 bg-chalk px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-navy transition-colors hover:border-navy hover:bg-navy hover:text-paper"
                      >
                        Detail
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteNotification(notif.id)}
                        className="min-h-11 rounded-[2px] border border-terracotta/30 bg-terracotta/10 px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-terracotta transition-colors hover:bg-terracotta hover:text-paper"
                        style={{ marginLeft: "0.5rem" }}
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {meta.total > meta.pageSize ? (
        <nav
          aria-label="Navigasi halaman notifikasi"
          className="flex flex-wrap items-center justify-between gap-2 border border-navy/25 bg-paper px-3 py-2"
        >
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-muted">
            Halaman {meta.page} dari {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={meta.page <= 1 || loading}
              className="min-h-11 rounded-[2px] border border-navy/30 bg-paper px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-navy disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              disabled={meta.page >= totalPages || loading}
              className="min-h-11 rounded-[2px] border border-navy/30 bg-paper px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-navy disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </nav>
      ) : null}

      {showDialog && selectedNotification && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy/70 p-4" role="dialog" aria-modal="true">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-[2px] border border-navy bg-paper p-6">
            <header className="flex items-center justify-between border-b border-navy bg-navy px-4 py-3 text-paper">
              <div>
                <span className="block font-mono text-[11px] uppercase tracking-[0.22em] text-birch/70">
                  Detail Notifikasi
                </span>
                <h2 className="font-display text-base font-bold">
                  {selectedNotification.type}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowDialog(false)}
                className="rounded-[2px] border border-navy/30 bg-paper px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-navy transition-colors hover:border-navy hover:bg-birch"
              >
                Tutup
              </button>
            </header>

            <div className="p-4 space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-muted">ID</span>
                <span className="font-mono text-sm text-navy">{selectedNotification.id}</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-muted">Tipe</span>
                <span className="font-mono text-sm text-navy">{selectedNotification.type}</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-muted">Referensi ID</span>
                <span className="font-mono text-sm text-slate-muted">{selectedNotification.referenceId}</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-muted">Target</span>
                <span className="font-mono text-sm text-navy">{selectedNotification.target}</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-muted">Status</span>
                <span className={getStatusClass(selectedNotification.status)}>
                  {selectedNotification.status}
                </span>
              </div>
              {selectedNotification.errorMessage && (
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-slate-muted">Pesan Error</span>
                  <span className="font-mono text-sm text-terracotta break-all">{selectedNotification.errorMessage}</span>
                </div>
              )}
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-muted">Jumlah Retry</span>
                <span className="font-mono text-sm text-navy">{selectedNotification.retryCount}</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-muted">Dibuat Pada</span>
                <span className="font-mono text-sm text-slate-muted">
                  {formatDateIndo(selectedNotification.createdAt)}
                </span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-navy/15 flex flex-col gap-2">
              {selectedNotification.status !== "SENT" && (
                <button
                  type="button"
                  onClick={() => retryNotification(selectedNotification)}
                  className="rounded-[2px] border border-cobalt bg-cobalt text-paper px-4 py-3 font-mono text-[11px] font-bold uppercase tracking-wider hover:bg-navy hover-border-navy"
                >
                  Kirim Ulang (Retry)
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowDialog(false)}
                className="rounded-[2px] border border-navy/30 bg-paper px-4 py-3 font-mono text-[11px] font-bold uppercase tracking-wider text-navy transition-colors hover:border-navy hover:bg-birch disabled:opacity-50"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}