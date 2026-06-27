using LodgingService.Application.DTOs.Cart;
using LodgingService.Application.Interfaces;
using LodgingService.Domain.Entities;
using LodgingService.Domain.Enums;
using LodgingService.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace LodgingService.Infrastructure.Services;

public class CartService(AppDbContext db) : ICartService
{
    public async Task<CartDto> GetCartAsync(Guid userId)
    {
        var cart = await GetOrCreateCartAsync(userId);
        Coupon? coupon = null;
        if (cart.AppliedCouponCode is not null)
            coupon = await db.Coupons.FirstOrDefaultAsync(c => c.Code == cart.AppliedCouponCode && c.IsActive);
        return MapToDto(cart, coupon);
    }

    public async Task<CartItemDto> AddItemAsync(Guid userId, AddCartItemDto dto)
    {
        if (dto.CheckOut <= dto.CheckIn) throw new ArgumentException("Check-out must be after check-in.");
        if (dto.CheckIn < DateOnly.FromDateTime(DateTime.UtcNow)) throw new ArgumentException("Check-in cannot be in the past.");

        var roomType = await db.RoomTypes.FirstOrDefaultAsync(s => s.Id == dto.RoomTypeId && s.IsActive)
            ?? throw new KeyNotFoundException("Room type not found.");

        var cart = await GetOrCreateCartAsync(userId);
        var nights = dto.CheckOut.DayNumber - dto.CheckIn.DayNumber;
        var total = roomType.PricePerNight * nights;

        var item = new CartItem
        {
            CartId = cart.Id,
            RoomTypeId = dto.RoomTypeId,
            CheckIn = dto.CheckIn,
            CheckOut = dto.CheckOut,
            Guests = dto.Guests,
            PricePerNight = roomType.PricePerNight,
            TotalAmount = total,
            SpecialRequests = dto.SpecialRequests
        };
        db.CartItems.Add(item);
        await db.SaveChangesAsync();
        return MapItemToDto(item, roomType);
    }

    public async Task<CartItemDto> UpdateItemAsync(Guid userId, Guid itemId, UpdateCartItemDto dto)
    {
        var cart = await GetOrCreateCartAsync(userId);
        var item = await db.CartItems.Include(i => i.RoomType)
            .FirstOrDefaultAsync(i => i.Id == itemId && i.CartId == cart.Id)
            ?? throw new KeyNotFoundException("Cart item not found.");

        if (dto.CheckIn.HasValue) item.CheckIn = dto.CheckIn.Value;
        if (dto.CheckOut.HasValue) item.CheckOut = dto.CheckOut.Value;
        if (dto.Guests.HasValue) item.Guests = dto.Guests.Value;

        var nights = item.CheckOut.DayNumber - item.CheckIn.DayNumber;
        item.TotalAmount = item.PricePerNight * nights;
        await db.SaveChangesAsync();
        return MapItemToDto(item, item.RoomType);
    }

    public async Task RemoveItemAsync(Guid userId, Guid itemId)
    {
        var cart = await GetOrCreateCartAsync(userId);
        var item = await db.CartItems.FirstOrDefaultAsync(i => i.Id == itemId && i.CartId == cart.Id)
            ?? throw new KeyNotFoundException("Cart item not found.");
        db.CartItems.Remove(item);
        await db.SaveChangesAsync();
    }

    public async Task ClearCartAsync(Guid userId)
    {
        var cart = await GetOrCreateCartAsync(userId);
        db.CartItems.RemoveRange(cart.Items);
        cart.AppliedCouponCode = null;
        await db.SaveChangesAsync();
    }

    public async Task<CartDto> ApplyCouponAsync(Guid userId, string couponCode)
    {
        var coupon = await db.Coupons.FirstOrDefaultAsync(c => c.Code == couponCode.ToUpper().Trim() && c.IsActive)
            ?? throw new KeyNotFoundException("Coupon not found or inactive.");
        if (coupon.ExpiresAt.HasValue && coupon.ExpiresAt.Value < DateTime.UtcNow)
            throw new InvalidOperationException("This coupon has expired.");
        if (coupon.MaxUses.HasValue && coupon.UsesCount >= coupon.MaxUses.Value)
            throw new InvalidOperationException("This coupon has reached its usage limit.");

        var cart = await GetOrCreateCartAsync(userId);
        var subTotal = cart.Items.Sum(i => i.TotalAmount);
        if (coupon.MinOrderAmount.HasValue && subTotal < coupon.MinOrderAmount.Value)
            throw new InvalidOperationException($"Minimum order amount of ₹{coupon.MinOrderAmount:N0} required.");

        cart.AppliedCouponCode = coupon.Code;
        await db.SaveChangesAsync();
        return MapToDto(cart, coupon);
    }

    public async Task<CartDto> RemoveCouponAsync(Guid userId)
    {
        var cart = await GetOrCreateCartAsync(userId);
        cart.AppliedCouponCode = null;
        await db.SaveChangesAsync();
        return MapToDto(cart, null);
    }

    private async Task<Cart> GetOrCreateCartAsync(Guid userId)
    {
        var cart = await db.Carts.Include(c => c.Items).ThenInclude(i => i.RoomType)
            .FirstOrDefaultAsync(c => c.UserId == userId);
        if (cart is not null) return cart;
        cart = new Cart { UserId = userId };
        db.Carts.Add(cart);
        await db.SaveChangesAsync();
        return cart;
    }

    private static CartDto MapToDto(Cart c, Coupon? coupon = null)
    {
        var subTotal = c.Items.Sum(i => i.TotalAmount);
        decimal discount = 0;
        if (coupon is not null)
        {
            discount = coupon.DiscountType == CouponDiscountType.Percentage
                ? subTotal * coupon.DiscountValue / 100 : coupon.DiscountValue;
            if (coupon.MaxDiscountAmount.HasValue) discount = Math.Min(discount, coupon.MaxDiscountAmount.Value);
            discount = Math.Min(discount, subTotal);
            discount = Math.Round(discount, 2);
        }
        return new CartDto
        {
            Id = c.Id,
            Items = c.Items.Select(i => MapItemToDto(i, i.RoomType)).ToList(),
            Subtotal = subTotal,
            CouponCode = coupon?.Code ?? c.AppliedCouponCode,
            DiscountAmount = discount,
            Total = Math.Round(subTotal - discount, 2)
        };
    }

    private static CartItemDto MapItemToDto(CartItem i, RoomType rt) => new()
    {
        Id = i.Id,
        RoomTypeId = i.RoomTypeId,
        RoomTypeName = rt.Name,
        RoomTypeSlug = rt.Slug,
        ImageUrl = rt.ImageUrls.Count > 0 ? rt.ImageUrls[0] : null,
        CheckIn = i.CheckIn,
        CheckOut = i.CheckOut,
        Nights = i.CheckOut.DayNumber - i.CheckIn.DayNumber,
        Guests = i.Guests,
        PricePerNight = i.PricePerNight,
        Subtotal = i.TotalAmount
    };
}
