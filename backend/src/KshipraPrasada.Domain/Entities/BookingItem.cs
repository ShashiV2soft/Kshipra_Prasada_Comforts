namespace KshipraPrasada.Domain.Entities;

public class BookingItem : BaseEntity
{
    public Guid BookingId { get; set; }
    public Guid RoomId { get; set; }
    public Guid RoomTypeId { get; set; }
    public DateOnly CheckIn { get; set; }
    public DateOnly CheckOut { get; set; }
    public int Nights { get; set; }
    public int Guests { get; set; }
    public decimal PricePerNight { get; set; }
    public decimal TotalAmount { get; set; }
    public string? SpecialRequests { get; set; }

    public Booking Booking { get; set; } = null!;
    public Room Room { get; set; } = null!;
    public RoomType RoomType { get; set; } = null!;
}
