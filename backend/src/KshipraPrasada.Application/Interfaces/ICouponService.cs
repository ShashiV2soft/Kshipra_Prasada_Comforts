using KshipraPrasada.Application.DTOs.Coupon;

namespace KshipraPrasada.Application.Interfaces;

public interface ICouponService
{
    Task<CouponValidationDto> ValidateAsync(string code, decimal cartTotal);
    Task<CouponDto> CreateAsync(CreateCouponDto dto);
    Task<List<CouponDto>> GetAllAsync();
    Task<CouponDto> ToggleActiveAsync(Guid id);
    Task DeleteAsync(Guid id);
}
