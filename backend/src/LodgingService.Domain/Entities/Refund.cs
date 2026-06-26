using LodgingService.Domain.Enums;

namespace LodgingService.Domain.Entities;

public class Refund : BaseEntity
{
    public Guid PaymentId { get; set; }
    public Guid BookingId { get; set; }
    public string? RazorpayRefundId { get; set; }
    public long AmountPaise { get; set; }
    public int Percentage { get; set; }
    public RefundStatus Status { get; set; } = RefundStatus.Pending;
    public string? Reason { get; set; }
    public DateTime? ProcessedAt { get; set; }

    public Payment Payment { get; set; } = null!;
    public Booking Booking { get; set; } = null!;
}
