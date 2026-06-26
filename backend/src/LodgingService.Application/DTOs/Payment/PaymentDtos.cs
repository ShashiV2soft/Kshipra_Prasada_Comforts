namespace LodgingService.Application.DTOs.Payment;

public class CreatePaymentOrderDto { public Guid BookingId { get; set; } }

public class PaymentOrderResponseDto
{
    public string RazorpayOrderId { get; set; } = string.Empty;
    public long AmountPaise { get; set; }
    public string Currency { get; set; } = "INR";
    public string KeyId { get; set; } = string.Empty;
    public string BookingNumber { get; set; } = string.Empty;
}

public class VerifyPaymentDto
{
    public Guid BookingId { get; set; }
    public string RazorpayOrderId { get; set; } = string.Empty;
    public string RazorpayPaymentId { get; set; } = string.Empty;
    public string RazorpaySignature { get; set; } = string.Empty;
}

public class AvailabilityQueryDto
{
    public Guid RoomTypeId { get; set; }
    public DateOnly CheckIn { get; set; }
    public DateOnly CheckOut { get; set; }
    public int Guests { get; set; } = 1;
}

public class AvailabilityResultDto
{
    public bool Available { get; set; }
    public int UnitsLeft { get; set; }
    public decimal TotalAmount { get; set; }
    public int Nights { get; set; }
}

public class CalendarDayDto
{
    public DateOnly Date { get; set; }
    public bool Available { get; set; }
    public int UnitsLeft { get; set; }
}
