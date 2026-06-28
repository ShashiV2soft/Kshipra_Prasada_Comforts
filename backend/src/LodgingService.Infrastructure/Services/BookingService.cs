using LodgingService.Application.DTOs.Booking;
using LodgingService.Application.Interfaces;
using LodgingService.Domain.Entities;
using LodgingService.Domain.Enums;
using LodgingService.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace LodgingService.Infrastructure.Services;

public class BookingService(AppDbContext db, IEmailService emailService) : IBookingService
{
    public async Task<BookingDto> CreateFromCartAsync(Guid userId)
    {
        var cart = await db.Carts.Include(c => c.Items).ThenInclude(i => i.RoomType)
            .FirstOrDefaultAsync(c => c.UserId == userId);
        if (cart is null || !cart.Items.Any()) throw new InvalidOperationException("Cart is empty.");

        var bookingItems = new List<BookingItem>();
        foreach (var item in cart.Items)
        {
            var roomId = await PickAvailableRoomAsync(item.RoomTypeId, item.CheckIn, item.CheckOut);
            var nights = item.CheckOut.DayNumber - item.CheckIn.DayNumber;
            bookingItems.Add(new BookingItem
            {
                RoomId = roomId,
                RoomTypeId = item.RoomTypeId,
                CheckIn = item.CheckIn,
                CheckOut = item.CheckOut,
                Nights = nights,
                Guests = item.Guests,
                PricePerNight = item.PricePerNight,
                TotalAmount = item.TotalAmount,
                SpecialRequests = item.SpecialRequests
            });
        }

        var total = bookingItems.Sum(i => i.TotalAmount);
        var booking = new Booking
        {
            BookingNumber = await GenerateBookingNumberAsync(),
            UserId = userId,
            TotalAmount = total,
            TaxAmount = 0,
            FinalAmount = total,
            Items = bookingItems
        };
        booking.History.Add(new BookingHistory { ToStatus = BookingStatus.Pending, ChangedBy = userId, Notes = "Booking created" });

        db.Bookings.Add(booking);
        db.CartItems.RemoveRange(cart.Items);
        await db.SaveChangesAsync();

        var dto = await LoadBookingDtoAsync(booking.Id);
        var user = await db.Users.FindAsync(userId);
        if (user is not null) _ = emailService.SendBookingConfirmationAsync(user.Email, user.FullName, dto);
        return dto;
    }

    public async Task<object> GetUserBookingsAsync(Guid userId, BookingStatus? status = null, int page = 1, int pageSize = 10)
    {
        var query = db.Bookings.Where(b => b.UserId == userId);
        if (status.HasValue) query = query.Where(b => b.Status == status.Value);
        var total = await query.CountAsync();
        var ids = await query.OrderByDescending(b => b.CreatedAt).Skip((page - 1) * pageSize).Take(pageSize).Select(b => b.Id).ToListAsync();
        var items = new List<BookingDto>();
        foreach (var id in ids) items.Add(await LoadBookingDtoAsync(id));
        return new { items, totalCount = total, page, pageSize, totalPages = (int)Math.Ceiling((double)total / pageSize) };
    }

    public async Task<BookingDto> GetBookingAsync(Guid userId, Guid bookingId)
    {
        _ = await db.Bookings.FirstOrDefaultAsync(b => b.Id == bookingId && b.UserId == userId)
            ?? throw new KeyNotFoundException("Booking not found.");
        return await LoadBookingDtoAsync(bookingId);
    }

    public async Task<List<BookingHistoryDto>> GetHistoryAsync(Guid userId, Guid bookingId)
    {
        _ = await db.Bookings.FirstOrDefaultAsync(b => b.Id == bookingId && b.UserId == userId)
            ?? throw new KeyNotFoundException("Booking not found.");
        return await db.BookingHistories.Where(h => h.BookingId == bookingId).OrderBy(h => h.CreatedAt)
            .Select(h => new BookingHistoryDto { FromStatus = h.FromStatus, ToStatus = h.ToStatus, Notes = h.Notes, ChangedAt = h.CreatedAt }).ToListAsync();
    }

    public async Task<BookingDto> CancelBookingAsync(Guid userId, Guid bookingId, CancelBookingDto dto)
    {
        var booking = await db.Bookings.AsNoTracking()
            .FirstOrDefaultAsync(b => b.Id == bookingId && b.UserId == userId)
            ?? throw new KeyNotFoundException("Booking not found.");
        if (booking.Status is BookingStatus.Cancelled or BookingStatus.CheckedIn or BookingStatus.CheckedOut)
            throw new InvalidOperationException($"Cannot cancel a booking with status {booking.Status}.");
        var now = DateTime.UtcNow;
        await db.Bookings.Where(b => b.Id == bookingId)
            .ExecuteUpdateAsync(s => s
                .SetProperty(b => b.Status, BookingStatus.Cancelled)
                .SetProperty(b => b.CancellationReason, dto.Reason)
                .SetProperty(b => b.CancelledAt, now)
                .SetProperty(b => b.UpdatedAt, now));
        db.BookingHistories.Add(new BookingHistory
        {
            BookingId = bookingId,
            FromStatus = booking.Status,
            ToStatus = BookingStatus.Cancelled,
            ChangedBy = userId,
            Notes = dto.Reason ?? "Cancelled by user"
        });
        await db.SaveChangesAsync();
        return await LoadBookingDtoAsync(bookingId);
    }

    public async Task<List<BookingDto>> GetAllBookingsAsync(BookingStatus? status = null, int page = 1, int pageSize = 20)
    {
        var query = db.Bookings.AsQueryable();
        if (status.HasValue) query = query.Where(b => b.Status == status.Value);
        var ids = await query.OrderByDescending(b => b.CreatedAt).Skip((page - 1) * pageSize).Take(pageSize).Select(b => b.Id).ToListAsync();
        var result = new List<BookingDto>();
        foreach (var id in ids) result.Add(await LoadBookingDtoAsync(id));
        return result;
    }

    public async Task<BookingDto> AdminUpdateStatusAsync(Guid bookingId, Guid adminId, AdminUpdateStatusDto dto)
    {
        var booking = await db.Bookings.AsNoTracking()
            .FirstOrDefaultAsync(b => b.Id == bookingId)
            ?? throw new KeyNotFoundException("Booking not found.");
        var now = DateTime.UtcNow;
        await db.Bookings.Where(b => b.Id == bookingId)
            .ExecuteUpdateAsync(s => s
                .SetProperty(b => b.Status, dto.Status)
                .SetProperty(b => b.UpdatedAt, now));
        db.BookingHistories.Add(new BookingHistory
        {
            BookingId = bookingId,
            FromStatus = booking.Status,
            ToStatus = dto.Status,
            ChangedBy = adminId,
            Notes = dto.Notes
        });
        await db.SaveChangesAsync();
        return await LoadBookingDtoAsync(bookingId);
    }

    private async Task<Guid> PickAvailableRoomAsync(Guid roomTypeId, DateOnly checkIn, DateOnly checkOut)
    {
        var occupied = await db.BookingItems
            .Where(bi => bi.RoomTypeId == roomTypeId &&
                bi.Booking.Status != BookingStatus.Cancelled && bi.Booking.Status != BookingStatus.NoShow &&
                bi.CheckIn < checkOut && bi.CheckOut > checkIn)
            .Select(bi => bi.RoomId).ToListAsync();

        var room = await db.Rooms.Where(u => u.RoomTypeId == roomTypeId && u.IsActive && !occupied.Contains(u.Id)).FirstOrDefaultAsync()
            ?? throw new InvalidOperationException("No rooms available for the selected dates.");
        return room.Id;
    }

    private async Task<string> GenerateBookingNumberAsync()
    {
        var year = DateTime.UtcNow.Year;
        var count = await db.Bookings.CountAsync(b => b.CreatedAt.Year == year);
        return $"LS-{year}-{(count + 1):D4}";
    }

    private async Task<BookingDto> LoadBookingDtoAsync(Guid bookingId)
    {
        var b = await db.Bookings
            .AsNoTracking()
            .Include(x => x.User)
            .Include(x => x.Items).ThenInclude(i => i.RoomType)
            .Include(x => x.Items).ThenInclude(i => i.Room)
            .Include(x => x.Payments).ThenInclude(p => p.Refunds)
            .FirstAsync(x => x.Id == bookingId);
        var payment = b.Payments.OrderByDescending(p => p.CreatedAt).FirstOrDefault();
        var checkIn = b.Items.Any() ? b.Items.Min(i => i.CheckIn) : default;
        var checkOut = b.Items.Any() ? b.Items.Max(i => i.CheckOut) : default;
        return new BookingDto
        {
            Id = b.Id,
            BookingNumber = b.BookingNumber,
            Status = b.Status,
            PaymentStatus = payment?.Status.ToString() ?? "Pending",
            GuestName = b.User?.FullName ?? string.Empty,
            GuestEmail = b.User?.Email ?? string.Empty,
            CheckIn = checkIn,
            CheckOut = checkOut,
            Subtotal = b.TotalAmount,
            DiscountAmount = Math.Max(0, b.TotalAmount - b.FinalAmount),
            Total = b.FinalAmount,
            TaxAmount = b.TaxAmount,
            CreatedAt = b.CreatedAt,
            CancelledAt = b.CancelledAt,
            CancellationReason = b.CancellationReason,
            Items = b.Items.Select(i => new BookingItemDto
            {
                Id = i.Id,
                RoomTypeName = i.RoomType?.Name ?? string.Empty,
                RoomName = i.Room?.RoomName ?? string.Empty,
                CheckIn = i.CheckIn,
                CheckOut = i.CheckOut,
                Nights = i.Nights,
                Guests = i.Guests,
                PricePerNight = i.PricePerNight,
                Subtotal = i.TotalAmount
            }).ToList(),
            Payment = payment is null ? null : new PaymentSummaryDto
            {
                Id = payment.Id,
                Status = payment.Status.ToString(),
                AmountRupees = payment.AmountPaise / 100m,
                PaymentMethod = payment.PaymentMethod,
                Refund = payment.Refunds.FirstOrDefault() is { } r
                    ? new RefundSummaryDto { Status = r.Status.ToString(), AmountRupees = r.AmountPaise / 100m, Percentage = r.Percentage } : null
            }
        };
    }
}
