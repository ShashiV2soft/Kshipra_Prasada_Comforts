namespace LodgingService.Domain.Entities;

public class RoomType : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal PricePerNight { get; set; }
    public int MaxGuests { get; set; } = 2;
    public List<string> ImageUrls { get; set; } = [];
    public List<string> Amenities { get; set; } = [];
    public bool IsActive { get; set; } = true;
    public int SortOrder { get; set; } = 0;

    public ICollection<Room> Rooms { get; set; } = [];
    public ICollection<RoomReview> Reviews { get; set; } = [];
    public ICollection<WishlistItem> WishlistedBy { get; set; } = [];
}
