using KshipraPrasada.Application.Common;
using KshipraPrasada.Application.DTOs.Coupon;
using KshipraPrasada.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace KshipraPrasada.API.Controllers;

[ApiController]
[Route("api/v1/coupons")]
public class CouponsController(ICouponService coupons) : ControllerBase
{
    [HttpPost("validate"), Authorize]
    public async Task<IActionResult> Validate([FromBody] ApplyCouponDto dto, [FromQuery] decimal cartTotal)
    {
        var result = await coupons.ValidateAsync(dto.Code, cartTotal);
        return Ok(ApiResponse<CouponValidationDto>.Ok(result));
    }

    [HttpGet, Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAll()
    {
        var result = await coupons.GetAllAsync();
        return Ok(ApiResponse<List<CouponDto>>.Ok(result));
    }

    [HttpPost, Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create(CreateCouponDto dto)
    {
        var result = await coupons.CreateAsync(dto);
        return Ok(ApiResponse<CouponDto>.Ok(result));
    }

    [HttpPatch("{id:guid}/toggle"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> Toggle(Guid id)
    {
        var result = await coupons.ToggleActiveAsync(id);
        return Ok(ApiResponse<CouponDto>.Ok(result));
    }

    [HttpDelete("{id:guid}"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(Guid id)
    {
        await coupons.DeleteAsync(id);
        return Ok(ApiResponse<object>.Ok(new { message = "Coupon deleted." }));
    }
}
