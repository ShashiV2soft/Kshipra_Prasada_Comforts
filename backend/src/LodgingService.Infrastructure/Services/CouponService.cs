using LodgingService.Application.DTOs.Coupon;
using LodgingService.Application.Interfaces;
using LodgingService.Domain.Entities;
using LodgingService.Domain.Enums;
using LodgingService.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace LodgingService.Infrastructure.Services;

public class CouponService(AppDbContext db) : ICouponService
{
    public async Task<CouponValidationDto> ValidateAsync(string code, decimal cartTotal)
    {
        var coupon = await db.Coupons.FirstOrDefaultAsync(c => c.Code == code.ToUpper().Trim() && c.IsActive);
        if (coupon is null) return new CouponValidationDto { IsValid = false, Message = "Coupon code not found." };
        if (coupon.ExpiresAt.HasValue && coupon.ExpiresAt.Value < DateTime.UtcNow)
            return new CouponValidationDto { IsValid = false, Message = "This coupon has expired." };
        if (coupon.MaxUses.HasValue && coupon.UsesCount >= coupon.MaxUses.Value)
            return new CouponValidationDto { IsValid = false, Message = "This coupon has reached its usage limit." };
        if (coupon.MinOrderAmount.HasValue && cartTotal < coupon.MinOrderAmount.Value)
            return new CouponValidationDto { IsValid = false, Message = $"Minimum order amount of ₹{coupon.MinOrderAmount:N0} required." };

        var discount = coupon.DiscountType == CouponDiscountType.Percentage
            ? cartTotal * coupon.DiscountValue / 100 : coupon.DiscountValue;
        if (coupon.MaxDiscountAmount.HasValue) discount = Math.Min(discount, coupon.MaxDiscountAmount.Value);
        discount = Math.Min(discount, cartTotal);

        return new CouponValidationDto
        {
            IsValid = true, Code = coupon.Code, DiscountType = coupon.DiscountType,
            DiscountValue = coupon.DiscountValue, DiscountAmount = Math.Round(discount, 2),
            FinalAmount = Math.Round(cartTotal - discount, 2)
        };
    }

    public async Task<CouponDto> CreateAsync(CreateCouponDto dto)
    {
        var upper = dto.Code.ToUpper().Trim();
        if (await db.Coupons.AnyAsync(c => c.Code == upper))
            throw new InvalidOperationException($"Coupon code '{upper}' already exists.");
        var coupon = new Coupon
        {
            Code = upper, Description = dto.Description, DiscountType = dto.DiscountType,
            DiscountValue = dto.DiscountValue, MinOrderAmount = dto.MinOrderAmount,
            MaxDiscountAmount = dto.MaxDiscountAmount, MaxUses = dto.MaxUses, ExpiresAt = dto.ExpiresAt
        };
        db.Coupons.Add(coupon);
        await db.SaveChangesAsync();
        return MapToDto(coupon);
    }

    public async Task<List<CouponDto>> GetAllAsync() =>
        (await db.Coupons.OrderByDescending(c => c.CreatedAt).ToListAsync()).Select(MapToDto).ToList();

    public async Task<CouponDto> ToggleActiveAsync(Guid id)
    {
        var coupon = await db.Coupons.FindAsync(id) ?? throw new KeyNotFoundException("Coupon not found.");
        coupon.IsActive = !coupon.IsActive;
        await db.SaveChangesAsync();
        return MapToDto(coupon);
    }

    public async Task DeleteAsync(Guid id)
    {
        var coupon = await db.Coupons.FindAsync(id) ?? throw new KeyNotFoundException("Coupon not found.");
        db.Coupons.Remove(coupon);
        await db.SaveChangesAsync();
    }

    private static CouponDto MapToDto(Coupon c) => new()
    {
        Id = c.Id, Code = c.Code, Description = c.Description, DiscountType = c.DiscountType,
        DiscountValue = c.DiscountValue, MinOrderAmount = c.MinOrderAmount, MaxDiscountAmount = c.MaxDiscountAmount,
        MaxUses = c.MaxUses, UsesCount = c.UsesCount, ExpiresAt = c.ExpiresAt, IsActive = c.IsActive
    };
}
