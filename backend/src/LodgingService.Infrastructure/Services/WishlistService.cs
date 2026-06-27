using LodgingService.Application.DTOs.Wishlist;
using LodgingService.Application.Interfaces;
using LodgingService.Domain.Entities;
using LodgingService.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace LodgingService.Infrastructure.Services;

public class WishlistService(AppDbContext db) : IWishlistService
{
    public async Task<List<WishlistItemDto>> GetAsync(Guid userId) =>
        await db.WishlistItems.Include(w => w.RoomType).Where(w => w.UserId == userId)
            .OrderByDescending(w => w.CreatedAt).Select(w => MapToDto(w)).ToListAsync();

    public async Task<WishlistItemDto> AddAsync(Guid userId, Guid roomTypeId)
    {
        var roomType = await db.RoomTypes.FirstOrDefaultAsync(s => s.Id == roomTypeId && s.IsActive)
            ?? throw new KeyNotFoundException("Room type not found.");
        if (await db.WishlistItems.AnyAsync(w => w.UserId == userId && w.RoomTypeId == roomTypeId))
            throw new InvalidOperationException("Already in wishlist.");
        var item = new WishlistItem { UserId = userId, RoomTypeId = roomTypeId };
        db.WishlistItems.Add(item);
        await db.SaveChangesAsync();
        item.RoomType = roomType;
        return MapToDto(item);
    }

    public async Task RemoveAsync(Guid userId, Guid roomTypeId)
    {
        var item = await db.WishlistItems.FirstOrDefaultAsync(w => w.UserId == userId && w.RoomTypeId == roomTypeId)
            ?? throw new KeyNotFoundException("Wishlist item not found.");
        db.WishlistItems.Remove(item);
        await db.SaveChangesAsync();
    }

    public async Task<bool> IsWishlistedAsync(Guid userId, Guid roomTypeId) =>
        await db.WishlistItems.AnyAsync(w => w.UserId == userId && w.RoomTypeId == roomTypeId);

    private static WishlistItemDto MapToDto(WishlistItem w) => new()
    {
        Id = w.Id,
        RoomTypeId = w.RoomTypeId,
        RoomTypeName = w.RoomType.Name,
        RoomTypeSlug = w.RoomType.Slug,
        PricePerNight = w.RoomType.PricePerNight,
        MaxGuests = w.RoomType.MaxGuests,
        ImageUrl = w.RoomType.ImageUrls.Count > 0 ? w.RoomType.ImageUrls[0] : null,
        AddedAt = w.CreatedAt
    };
}
