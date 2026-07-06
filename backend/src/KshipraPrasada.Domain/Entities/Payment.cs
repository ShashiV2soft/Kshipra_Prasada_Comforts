using KshipraPrasada.Domain.Enums;

namespace KshipraPrasada.Domain.Entities;

public class Payment : BaseEntity
{
    public Guid BookingId { get; set; }
    public string? RazorpayOrderId { get; set; }
    public string? RazorpayPaymentId { get; set; }
    public string? RazorpaySignature { get; set; }
    public long AmountPaise { get; set; }
    public string Currency { get; set; } = "INR";
    public PaymentStatus Status { get; set; } = PaymentStatus.Pending;
    public string? PaymentMethod { get; set; }
    public string? PaymentGateway { get; set; } = "Razorpay";
    public string? GatewayResponse { get; set; }
    public int RetryCount { get; set; } = 0;
    public string? ErrorMessage { get; set; }

    public Booking Booking { get; set; } = null!;
    public ICollection<Refund> Refunds { get; set; } = [];
}
