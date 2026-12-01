import { requireAdmin } from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";
import { ok, fail, handleRouteError } from "@/shared/api/response";

export async function GET(request: Request) {
  try {
    await requireAdmin();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") as "SENT" | "FAILED" | "ERROR" | null;
    const type = searchParams.get("type") as string | null;
    const q = searchParams.get("q") || "";
    const limit = Math.min(Number(searchParams.get("limit")) || 50, 200);
    const offset = Math.max(0, Number(searchParams.get("offset")) || 0);

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (type) where.type = type;
    if (q.length > 0) {
      where.OR = [
        { referenceId: { contains: q } },
        { target: { contains: q } },
      ];
    }

    const [items, total] = await prisma.$transaction([
      prisma.notificationLog.findMany({
        where,
        take: limit,
        skip: offset,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          target: true,
          type: true,
          referenceId: true,
          status: true,
          errorMessage: true,
          retryCount: true,
          createdAt: true,
          idempotencyKey: true,
        },
      }),
      prisma.notificationLog.count({ where }),
    ]);

    return ok({ items, total, page: Math.max(1, offset / limit + 1), limit });
  } catch (error) {
    return handleRouteError(error, "Gagal mengambil notifikasi logs");
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin();

    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get("id"));

    if (!id) {
      return fail("ID notifikasi wajib", 400);
    }

    await prisma.notificationLog.delete({ where: { id } });

    return ok({ success: true, message: "Log notifikasi dihapus" });
  } catch (error) {
    return handleRouteError(error, "Gagal menghapus notifikasi log");
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();

    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get("id"));

    if (!id) {
      return fail("ID notifikasi wajib", 400);
    }

    const notification = await prisma.notificationLog.findUnique({
      where: { id },
    });

    if (!notification) {
      return fail("Notifikasi log tidak ditemukan", 404);
    }

    // Re-send the notification using the existing sendWhatsAppNotification logic
    // We need to reconstruct the payload from the logged data
    if (notification.idempotencyKey) {
      const existing = await prisma.notificationLog.findUnique({
        where: { idempotencyKey: notification.idempotencyKey },
      });
      if (existing?.status === "SENT") {
        return ok({ success: true, skipped: true, message: "Event sudah terkirim sebelumnya" });
      }
    }

    const apiKey = process.env.WHATSAPP_API_KEY || process.env.FONNTE_API_KEY;

    if (!apiKey) {
      return ok({ success: false, error: "WhatsApp API key not configured", code: "KEY_NOT_CONFIGURED" });
    }

    // Map type to template and extract context
    const type = notification.type;
    let message = "";

    const bookingId = notification.referenceId;

    // Build a minimal context from what we can infer
    // For now, we'll send a generic message based on type
    switch (type) {
      case "BOOKING_CREATED":
        message = `🏸 *Booking Berhasil!*\n\nKode booking: ${bookingId}\nSilakan cek tiket Anda.`;
        break;
      case "PAYMENT_SUBMITTED":
        message = `💰 *Bukti Pembayaran Diterima*\n\nBooking: ${bookingId}\nPembayaran sedang diverifikasi admin.`;
        break;
      case "PAYMENT_APPROVED":
        message = `✅ *Pembayaran Dikonfirmasi!*\n\nBooking: ${bookingId}\nBooking Anda telah dikonfirmasi. Silakan datang tepat waktu.`;
        break;
      case "PAYMENT_REJECTED":
        message = `❌ *Pembayaran Ditolak*\n\nBooking: ${bookingId}\nAlasan: ${notification.errorMessage || "Tidak ada alasan tersimpan"}`.replace(/\\n/g, "\n");
        break;
      case "BOOKING_EXPIRED":
        message = `⏰ *Booking Kadaluarsa*\n\nBooking: ${bookingId}\nWaktu pembayaran telah habis. Slot telah dibuka untuk user lain.`;
        break;
      case "BOOKING_CANCELLED":
        message = `🚫 *Booking Dibatalkan*\n\nBooking: ${bookingId}\nDibatalkan oleh admin. Jika ini bukan keinginan Anda, hubungi admin.`;
        break;
      default:
        message = `Notifikasi dari OMAH GUYUB\n\nReferensi: ${bookingId}\nTipe: ${type}`;
    }

    const response = await fetch(process.env.WHATSAPP_API_URL || "https://api.fonnte.com/send", {
      method: "POST",
      headers: {
        Authorization: apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        target: notification.target,
        message: message,
        countryCode: "62",
      }),
    });

    const data = (await response.json()) as { status?: boolean; messageId?: string; reason?: string };

    if (response.ok && data.status === true) {
      await prisma.notificationLog.update({
        where: { id },
        data: {
          status: "SENT",
          retryCount: 0,
          errorMessage: null,
          providerResponse: JSON.stringify(data),
        },
      });

      return ok({ success: true, messageId: data.messageId, skipped: false });
    }

    await prisma.notificationLog.update({
      where: { id },
      data: {
        status: "FAILED",
        errorMessage: data.reason || "Unknown Fonnte error",
        retryCount: { increment: 1 },
      },
    });

    return ok({ success: false, error: data.reason || "Unknown Fonnte error", code: "FAILED" });
  } catch (error) {
    return handleRouteError(error, "Gagal mengirim notifikasi ulang");
  }
}