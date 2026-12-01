import { listBookings } from "@/features/admin/server/queries";
import { createBookingSchema } from "@/features/booking/schemas";
import { createBooking, updateBookingStatusByAdmin } from "@/features/booking/server/booking.service";
import { requireAdmin } from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";
import { fail, handleRouteError, ok, readJson } from "@/shared/api/response";
import { parseDateOnly } from "@/shared/lib/date";
import { BookingStatus } from "@prisma/client";

export async function GET(request: Request) {
  try {
    await requireAdmin();

    const { searchParams } = new URL(request.url);
    const { bookings, meta } = await listBookings({
      search: searchParams.get("search") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      page: Number.parseInt(searchParams.get("page") ?? "1", 10),
      pageSize: Number.parseInt(searchParams.get("pageSize") ?? "20", 10),
    });

    return ok(bookings, 200, meta);
  } catch (error) {
    return handleRouteError(error, "Gagal mengambil data booking");
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();

    const body = await readJson<unknown>(request);
    const parsed = createBookingSchema.safeParse(body);

    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? "Data booking tidak lengkap", 400);
    }

    const date = parseDateOnly(parsed.data.date);
    if (!date) return fail("Format tanggal harus YYYY-MM-DD", 400);

    const booking = await createBooking({
      courtId: parsed.data.courtId,
      date,
      startTime: parsed.data.startTime,
      endTime: parsed.data.endTime,
      userName: parsed.data.userName,
      userPhone: parsed.data.userPhone,
    });

    await prisma.payment.update({
      where: { bookingId: booking.id },
      data: { method: "DIRECT" },
    });

    const confirmed = await updateBookingStatusByAdmin(
      booking.id,
      BookingStatus.CONFIRMED,
      "ADMIN"
    );

    return ok(confirmed, 201);
  } catch (error) {
    return handleRouteError(error, "Gagal membuat booking manual");
  }
}
