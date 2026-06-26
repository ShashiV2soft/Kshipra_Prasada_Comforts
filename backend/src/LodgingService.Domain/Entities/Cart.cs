namespace LodgingService.Domain.Entities;

public class Cart : BaseEntity
{
    public Guid UserId { get; set; }
    public string? AppliedCouponCode { get; set; }

    public User User { get; set; } = null!;
    public ICollection<CartItem> Items { get; set; } = [];
}
