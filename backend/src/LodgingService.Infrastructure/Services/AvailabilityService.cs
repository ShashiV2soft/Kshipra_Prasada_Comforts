using LodgingService.Application.DTOs.Payment;
using LodgingService.Application.Interfaces;
using LodgingService.Domain.Enums;
using LodgingService.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace LodgingService.Infrastructure.Services;

public class AvailabilityService(AppDbContext db) : IAvailabilityService
{
    public async Task<AvailabilityResultDto> CheckAsync(AvailabilityQueryDto query)
    {
        if (query.CheckOut <= query.CheckIn) throw new ArgumentException("Check-out must be after check-in.");
        if (query.CheckIn < DateOnly.FromDateTime(DateTime.UtcNow)) throw new ArgumentException("Check-in cannot be in the past.");

        var roomType = await db.RoomTypes.FirstOrDefaultAsync(s => s.Id == query.RoomTypeId && s.IsActive)
            ?? throw new KeyNotFoundException("Room type not found.");

        var available = await CountAvailableRoomsAsync(query.RoomTypeId, query.CheckIn, query.CheckOut);
        var nights = query.CheckOut.DayNumber - query.CheckIn.DayNumber;
        var total = available > 0 ? roomType.PricePerNight * nights : 0;

        return new AvailabilityResultDto { Available = available > 0, UnitsLeft = available, TotalAmount = total, Nights = nights };
    }

    public async Task<List<CalendarDayDto>> GetMonthCalendarAsync(Guid roomTypeId, int year, int month)
    {
        var start = new DateOnly(year, month, 1);
        var end = start.AddMonths(1);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var days = new List<CalendarDayDto>();
        for (var d = start; d < end; d = d.AddDays(1))
        {
            if (d < today) { days.Add(new CalendarDayDto { Date = d, Available = false, UnitsLeft = 0 }); continue; }
            var units = await CountAvailableRoomsAsync(roomTypeId, d, d.AddDays(1));
            days.Add(new CalendarDayDto { Date = d, Available = units > 0, UnitsLeft = units });
        }
        return days;
    }

    internal async Task<int> CountAvailableRoomsAsync(Guid roomTypeId, DateOnly checkIn, DateOnly checkOut)
    {
        var totalRooms = await db.Rooms.CountAsync(u => u.RoomTypeId == roomTypeId && u.IsActive);
        var occupied = await db.BookingItems
            .Where(bi => bi.RoomTypeId == roomTypeId &&
                bi.Booking.Status != BookingStatus.Cancelled && bi.Booking.Status != BookingStatus.NoShow &&
                bi.CheckIn < checkOut && bi.CheckOut > checkIn)
            .Select(bi => bi.RoomId).Distinct().CountAsync();
        return totalRooms - occupied;
    }
}
