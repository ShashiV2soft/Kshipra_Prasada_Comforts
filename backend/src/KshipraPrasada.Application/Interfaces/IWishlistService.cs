using KshipraPrasada.Application.DTOs.Wishlist;

namespace KshipraPrasada.Application.Interfaces;

public interface IWishlistService
{
    Task<List<WishlistItemDto>> GetAsync(Guid userId);
    Task<WishlistItemDto> AddAsync(Guid userId, Guid roomTypeId);
    Task RemoveAsync(Guid userId, Guid roomTypeId);
    Task<bool> IsWishlistedAsync(Guid userId, Guid roomTypeId);
}
