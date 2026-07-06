using KshipraPrasada.Application.DTOs.Admin;
using KshipraPrasada.Application.DTOs.Booking;
using KshipraPrasada.Application.Interfaces;
using KshipraPrasada.Domain.Entities;
using KshipraPrasada.Domain.Enums;
using KshipraPrasada.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace KshipraPrasada.Infrastructure.Services;

public class AdminService(AppDbContext db) : IAdminService
{
    public async Task<DailyReportDto> GetDailyReportAsync(DateOnly date)
    {
        var newBookings = await db.Bookings
            .Include(b => b.User).Include(b => b.Items).ThenInclude(i => i.RoomType)
            .Include(b => b.Items).ThenInclude(i => i.Room)
            .Include(b => b.Payments).ThenInclude(p => p.Refunds)
            .Where(b => DateOnly.FromDateTime(b.CreatedAt) == date).ToListAsync();

        var checkedInCount = await db.BookingItems.CountAsync(bi => bi.CheckIn == date &&
            bi.Booking.Status != BookingStatus.Cancelled && bi.Booking.Status != BookingStatus.NoShow);
        var checkedOutCount = await db.BookingItems.CountAsync(bi => bi.CheckOut == date &&
            bi.Booking.Status != BookingStatus.Cancelled && bi.Booking.Status != BookingStatus.NoShow);
        var cancelledCount = await db.Bookings.CountAsync(b => b.CancelledAt.HasValue && DateOnly.FromDateTime(b.CancelledAt.Value) == date);
        var confirmedCount = await db.Bookings.CountAsync(b => DateOnly.FromDateTime(b.CreatedAt) == date && b.Status == BookingStatus.Confirmed);

        var totalRevenue = await db.Payments
            .Where(p => p.Status == PaymentStatus.Captured && DateOnly.FromDateTime(p.UpdatedAt) == date)
            .SumAsync(p => (decimal?)p.AmountPaise / 100m) ?? 0;

        var pendingRevenue = await db.Bookings
            .Where(b => DateOnly.FromDateTime(b.CreatedAt) == date && b.Status == BookingStatus.Pending)
            .SumAsync(b => (decimal?)b.FinalAmount) ?? 0;

        var rooms = await db.Rooms.Include(u => u.RoomType)
            .Include(u => u.BookingItems).ThenInclude(bi => bi.Booking).ThenInclude(b => b.User)
            .OrderBy(u => u.RoomType.SortOrder).ThenBy(u => u.RoomNumber)
            .ToListAsync();

        var unitStatuses = rooms.Select(u =>
        {
            var activeItem = u.IsActive ? u.BookingItems.FirstOrDefault(bi =>
                bi.CheckIn <= date && bi.CheckOut > date &&
                bi.Booking.Status != BookingStatus.Cancelled && bi.Booking.Status != BookingStatus.NoShow) : null;
            return new UnitStatusDto
            {
                RoomName = u.RoomName, RoomTypeName = u.RoomType.Name,
                IsActive = u.IsActive, IsOccupied = activeItem is not null,
                GuestName = activeItem?.Booking.User?.FullName, BookingNumber = activeItem?.Booking.BookingNumber,
                CheckIn = activeItem?.CheckIn, CheckOut = activeItem?.CheckOut,
            };
        }).ToList();

        var activeUnits = unitStatuses.Count(u => u.IsActive);
        var occupiedUnits = unitStatuses.Count(u => u.IsOccupied);
        var blockedUnits = unitStatuses.Count(u => !u.IsActive);

        return new DailyReportDto
        {
            Date = date,
            TotalBookings = newBookings.Count,
            ConfirmedBookings = confirmedCount,
            CheckedInBookings = checkedInCount,
            CheckedOutBookings = checkedOutCount,
            CancelledBookings = cancelledCount,
            AvailableUnits = activeUnits - occupiedUnits,
            OccupiedUnits = occupiedUnits,
            BlockedUnits = blockedUnits,
            TotalRevenue = totalRevenue,
            PendingRevenue = pendingRevenue,
            OccupancyRate = activeUnits > 0 ? (decimal)occupiedUnits / activeUnits : 0,
            Bookings = newBookings.Select(MapAdminBooking).ToList(),
            Units = unitStatuses,
        };
    }

    public async Task<List<AdminBookingDto>> GetBookingsAsync(DateOnly? date, string? search, int page, int pageSize)
    {
        var query = db.Bookings.Include(b => b.User)
            .Include(b => b.Items).ThenInclude(i => i.RoomType)
            .Include(b => b.Items).ThenInclude(i => i.Room)
            .Include(b => b.Payments).ThenInclude(p => p.Refunds).AsQueryable();

        if (date.HasValue) query = query.Where(b => b.Items.Any(i => i.CheckIn <= date.Value && i.CheckOut > date.Value));
        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            query = query.Where(b => b.User.FullName.ToLower().Contains(s) ||
                b.User.Email.ToLower().Contains(s) || b.BookingNumber.ToLower().Contains(s));
        }

        var bookings = await query.OrderByDescending(b => b.CreatedAt).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync();
        return bookings.Select(MapAdminBooking).ToList();
    }

    public async Task<List<AdminRoomTypeDto>> GetRoomTypesAsync()
    {
        var types = await db.RoomTypes.Include(s => s.Rooms).OrderBy(s => s.SortOrder).ToListAsync();
        return types.Select(MapAdminRoomType).ToList();
    }

    public async Task<AdminRoomTypeDto> UpdateRoomTypeAsync(Guid roomTypeId, AdminRoomTypeUpdateDto dto)
    {
        var rt = await db.RoomTypes.Include(s => s.Rooms).FirstOrDefaultAsync(s => s.Id == roomTypeId)
            ?? throw new KeyNotFoundException("Room type not found.");
        if (dto.PricePerNight.HasValue)
        {
            if (dto.PricePerNight.Value <= 0) throw new ArgumentException("Price must be greater than zero.");
            rt.PricePerNight = dto.PricePerNight.Value;
        }
        if (dto.ImageUrls is not null) rt.ImageUrls = dto.ImageUrls;
        if (dto.Description is not null) rt.Description = dto.Description;
        if (dto.Amenities is not null) rt.Amenities = dto.Amenities;
        if (dto.MaxGuests.HasValue)
        {
            if (dto.MaxGuests.Value < 1) throw new ArgumentException("MaxGuests must be at least 1.");
            rt.MaxGuests = dto.MaxGuests.Value;
        }
        await db.SaveChangesAsync();
        return MapAdminRoomType(rt);
    }

    public async Task<AdminRoomDto> UpdateRoomAsync(Guid roomId, AdminRoomUpdateDto dto)
    {
        var room = await db.Rooms.FirstOrDefaultAsync(u => u.Id == roomId)
            ?? throw new KeyNotFoundException("Room not found.");
        if (dto.ImageUrl is not null) room.ImageUrl = dto.ImageUrl;
        if (dto.Description is not null) room.Description = dto.Description;
        if (dto.IsActive.HasValue) room.IsActive = dto.IsActive.Value;
        if (dto.Notes is not null) room.Notes = dto.Notes;
        await db.SaveChangesAsync();
        return MapAdminRoom(room);
    }

    public async Task<AdminRoomDto> AddRoomAsync(Guid roomTypeId, AddRoomDto dto)
    {
        var rt = await db.RoomTypes.FirstOrDefaultAsync(s => s.Id == roomTypeId)
            ?? throw new KeyNotFoundException("Room type not found.");
        var maxNumber = await db.Rooms.Where(r => r.RoomTypeId == roomTypeId).MaxAsync(r => (int?)r.RoomNumber) ?? 0;
        var room = new Room
        {
            RoomTypeId = roomTypeId,
            RoomName = dto.RoomName,
            RoomNumber = maxNumber + 1,
            ImageUrl = dto.ImageUrl,
            Description = dto.Description,
            Notes = dto.Notes
        };
        db.Rooms.Add(room);
        await db.SaveChangesAsync();
        return MapAdminRoom(room);
    }

    private static AdminBookingDto MapAdminBooking(Domain.Entities.Booking b)
    {
        var payment = b.Payments.OrderByDescending(p => p.CreatedAt).FirstOrDefault();
        var checkIn = b.Items.Any() ? b.Items.Min(i => i.CheckIn) : default;
        var checkOut = b.Items.Any() ? b.Items.Max(i => i.CheckOut) : default;
        return new AdminBookingDto
        {
            Id = b.Id,
            BookingNumber = b.BookingNumber,
            GuestName = b.User?.FullName ?? "Unknown",
            GuestEmail = b.User?.Email ?? string.Empty,
            Status = b.Status,
            PaymentStatus = payment?.Status.ToString() ?? "Pending",
            Total = b.FinalAmount,
            ItemCount = b.Items.Count,
            CheckIn = checkIn,
            CheckOut = checkOut,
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
                Subtotal = i.TotalAmount,
            }).ToList(),
            Payment = payment is null ? null : new PaymentSummaryDto
            {
                Id = payment.Id,
                Status = payment.Status.ToString(),
                AmountRupees = payment.AmountPaise / 100m,
                PaymentMethod = payment.PaymentMethod,
                Refund = payment.Refunds.FirstOrDefault() is { } r
                    ? new RefundSummaryDto { Status = r.Status.ToString(), AmountRupees = r.AmountPaise / 100m, Percentage = r.Percentage } : null,
            },
        };
    }

    private static AdminRoomTypeDto MapAdminRoomType(RoomType s) => new()
    {
        Id = s.Id, Name = s.Name, Slug = s.Slug, PricePerNight = s.PricePerNight, MaxGuests = s.MaxGuests,
        TotalUnits = s.Rooms.Count(u => u.IsActive), IsActive = s.IsActive, Description = s.Description,
        ImageUrls = s.ImageUrls, Amenities = s.Amenities,
        Rooms = s.Rooms.OrderBy(u => u.RoomNumber).Select(MapAdminRoom).ToList(),
    };

    private static AdminRoomDto MapAdminRoom(Room u) => new()
    {
        Id = u.Id, RoomName = u.RoomName, RoomNumber = u.RoomNumber,
        IsActive = u.IsActive, ImageUrl = u.ImageUrl, Description = u.Description, Notes = u.Notes,
    };
}
