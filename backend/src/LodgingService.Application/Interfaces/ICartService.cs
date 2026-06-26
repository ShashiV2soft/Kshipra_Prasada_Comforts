using LodgingService.Application.DTOs.Cart;

namespace LodgingService.Application.Interfaces;

public interface ICartService
{
    Task<CartDto> GetCartAsync(Guid userId);
    Task<CartItemDto> AddItemAsync(Guid userId, AddCartItemDto dto);
    Task<CartItemDto> UpdateItemAsync(Guid userId, Guid itemId, UpdateCartItemDto dto);
    Task RemoveItemAsync(Guid userId, Guid itemId);
    Task ClearCartAsync(Guid userId);
    Task<CartDto> ApplyCouponAsync(Guid userId, string couponCode);
    Task<CartDto> RemoveCouponAsync(Guid userId);
}
