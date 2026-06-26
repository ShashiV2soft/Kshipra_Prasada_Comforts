namespace LodgingService.Domain.Entities;

public class RoomReview : BaseEntity
{
    public Guid UserId { get; set; }
    public Guid RoomTypeId { get; set; }
    public Guid BookingId { get; set; }
    public int Rating { get; set; }
    public string? Comment { get; set; }
    public bool IsApproved { get; set; } = true;

    public User User { get; set; } = null!;
    public RoomType RoomType { get; set; } = null!;
    public Booking Booking { get; set; } = null!;
}
