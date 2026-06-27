using LodgingService.Domain.Enums;

namespace LodgingService.Application.DTOs.Booking;

public class BookingDto
{
    public Guid Id { get; set; }
    public string BookingNumber { get; set; } = string.Empty;
    public BookingStatus Status { get; set; }
    public string PaymentStatus { get; set; } = "Pending";
    public string GuestName { get; set; } = string.Empty;
    public string GuestEmail { get; set; } = string.Empty;
    public DateOnly CheckIn { get; set; }
    public DateOnly CheckOut { get; set; }
    public decimal Subtotal { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal Total { get; set; }
    public decimal TaxAmount { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? CancelledAt { get; set; }
    public string? CancellationReason { get; set; }
    public List<BookingItemDto> Items { get; set; } = [];
    public PaymentSummaryDto? Payment { get; set; }
}

public class BookingItemDto
{
    public Guid Id { get; set; }
    public string RoomTypeName { get; set; } = string.Empty;
    public string RoomName { get; set; } = string.Empty;
    public DateOnly CheckIn { get; set; }
    public DateOnly CheckOut { get; set; }
    public int Nights { get; set; }
    public int Guests { get; set; }
    public decimal PricePerNight { get; set; }
    public decimal Subtotal { get; set; }
}

public class PaymentSummaryDto
{
    public Guid Id { get; set; }
    public string Status { get; set; } = string.Empty;
    public decimal AmountRupees { get; set; }
    public string? PaymentMethod { get; set; }
    public RefundSummaryDto? Refund { get; set; }
}

public class RefundSummaryDto
{
    public string Status { get; set; } = string.Empty;
    public decimal AmountRupees { get; set; }
    public int Percentage { get; set; }
}

public class CancelBookingDto { public string? Reason { get; set; } }

public class AdminUpdateStatusDto
{
    public BookingStatus Status { get; set; }
    public string? Notes { get; set; }
}

public class BookingHistoryDto
{
    public BookingStatus? FromStatus { get; set; }
    public BookingStatus ToStatus { get; set; }
    public string? Notes { get; set; }
    public DateTime ChangedAt { get; set; }
}
