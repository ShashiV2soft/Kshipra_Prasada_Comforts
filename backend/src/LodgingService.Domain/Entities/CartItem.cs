namespace LodgingService.Domain.Entities;

public class CartItem : BaseEntity
{
    public Guid CartId { get; set; }
    public Guid RoomTypeId { get; set; }
    public DateOnly CheckIn { get; set; }
    public DateOnly CheckOut { get; set; }
    public int Guests { get; set; }
    public decimal PricePerNight { get; set; }
    public decimal TotalAmount { get; set; }
    public string? SpecialRequests { get; set; }

    public Cart Cart { get; set; } = null!;
    public RoomType RoomType { get; set; } = null!;
}
