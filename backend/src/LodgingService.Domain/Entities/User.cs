using LodgingService.Domain.Enums;

namespace LodgingService.Domain.Entities;

public class User : BaseEntity
{
    public string Email { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public UserRole Role { get; set; } = UserRole.Guest;
    public bool IsActive { get; set; } = true;
    public bool EmailVerified { get; set; } = false;
    public string? RefreshToken { get; set; }
    public DateTime? RefreshTokenExpiry { get; set; }
    public string? PasswordResetCode { get; set; }
    public DateTime? PasswordResetCodeExpiry { get; set; }
    public DateTime? LastLoginAt { get; set; }

    public Cart? Cart { get; set; }
    public ICollection<Booking> Bookings { get; set; } = [];
    public ICollection<RoomReview> Reviews { get; set; } = [];
    public ICollection<WishlistItem> Wishlist { get; set; } = [];
}
