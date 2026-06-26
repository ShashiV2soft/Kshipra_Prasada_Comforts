using LodgingService.Application.DTOs.Wishlist;

namespace LodgingService.Application.Interfaces;

public interface IWishlistService
{
    Task<List<WishlistItemDto>> GetAsync(Guid userId);
    Task<WishlistItemDto> AddAsync(Guid userId, Guid roomTypeId);
    Task RemoveAsync(Guid userId, Guid roomTypeId);
    Task<bool> IsWishlistedAsync(Guid userId, Guid roomTypeId);
}
