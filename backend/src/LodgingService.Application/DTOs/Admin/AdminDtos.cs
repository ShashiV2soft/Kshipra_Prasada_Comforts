using LodgingService.Application.DTOs.Booking;
using LodgingService.Domain.Enums;

namespace LodgingService.Application.DTOs.Admin;

public class AdminBookingDto
{
    public Guid Id { get; set; }
    public string BookingNumber { get; set; } = string.Empty;
    public string UserFullName { get; set; } = string.Empty;
    public string UserEmail { get; set; } = string.Empty;
    public BookingStatus Status { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal FinalAmount { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? CancelledAt { get; set; }
    public string? CancellationReason { get; set; }
    public List<BookingItemDto> Items { get; set; } = [];
    public PaymentSummaryDto? Payment { get; set; }
}

public class DailyReportDto
{
    public DateOnly Date { get; set; }
    public int NewBookings { get; set; }
    public int CheckIns { get; set; }
    public int CheckOuts { get; set; }
    public int Cancellations { get; set; }
    public decimal Revenue { get; set; }
    public int OccupiedUnits { get; set; }
    public int TotalUnits { get; set; }
    public List<AdminBookingDto> Bookings { get; set; } = [];
    public List<UnitStatusDto> Units { get; set; } = [];
}

public class UnitStatusDto
{
    public string RoomName { get; set; } = string.Empty;
    public string RoomTypeName { get; set; } = string.Empty;
    public bool IsOccupied { get; set; }
    public string? GuestName { get; set; }
    public string? BookingNumber { get; set; }
    public DateOnly? CheckIn { get; set; }
    public DateOnly? CheckOut { get; set; }
}

public record PriceUpdateDto(decimal NewPrice);

public class AdminRoomTypeDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public decimal PricePerNight { get; set; }
    public int MaxGuests { get; set; }
    public int TotalUnits { get; set; }
    public bool IsActive { get; set; }
    public string? Description { get; set; }
    public List<string> ImageUrls { get; set; } = [];
    public List<string> Amenities { get; set; } = [];
    public List<AdminRoomDto> Rooms { get; set; } = [];
}

public class AdminRoomDto
{
    public Guid Id { get; set; }
    public string RoomName { get; set; } = string.Empty;
    public int RoomNumber { get; set; }
    public bool IsActive { get; set; }
    public string? ImageUrl { get; set; }
    public string? Description { get; set; }
    public string? Notes { get; set; }
}

public class AdminRoomTypeUpdateDto
{
    public decimal? PricePerNight { get; set; }
    public List<string>? ImageUrls { get; set; }
    public string? Description { get; set; }
    public List<string>? Amenities { get; set; }
    public int? MaxGuests { get; set; }
}

public class AdminRoomUpdateDto
{
    public string? ImageUrl { get; set; }
    public string? Description { get; set; }
    public bool? IsActive { get; set; }
    public string? Notes { get; set; }
}

public class AddRoomDto
{
    public string RoomName { get; set; } = string.Empty;
    public string? ImageUrl { get; set; }
    public string? Description { get; set; }
    public string? Notes { get; set; }
}
