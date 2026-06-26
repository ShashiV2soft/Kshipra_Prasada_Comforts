namespace LodgingService.Domain.Entities;

public class Room : BaseEntity
{
    public Guid RoomTypeId { get; set; }
    public string RoomName { get; set; } = string.Empty;
    public int RoomNumber { get; set; }
    public bool IsActive { get; set; } = true;
    public string? Notes { get; set; }
    public string? ImageUrl { get; set; }
    public string? Description { get; set; }

    public RoomType RoomType { get; set; } = null!;
    public ICollection<BookingItem> BookingItems { get; set; } = [];
}
