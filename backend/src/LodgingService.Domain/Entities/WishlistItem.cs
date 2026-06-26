namespace LodgingService.Domain.Entities;

public class WishlistItem : BaseEntity
{
    public Guid UserId { get; set; }
    public Guid RoomTypeId { get; set; }

    public User User { get; set; } = null!;
    public RoomType RoomType { get; set; } = null!;
}
