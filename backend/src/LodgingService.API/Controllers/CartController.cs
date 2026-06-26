using LodgingService.API.Extensions;
using LodgingService.Application.Common;
using LodgingService.Application.DTOs.Cart;
using LodgingService.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LodgingService.API.Controllers;

[ApiController]
[Route("api/v1/cart")]
[Authorize]
public class CartController(ICartService cart) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var result = await cart.GetCartAsync(User.GetUserId());
        return Ok(ApiResponse<CartDto>.Ok(result));
    }

    [HttpPost("items")]
    public async Task<IActionResult> AddItem(AddCartItemDto dto)
    {
        var result = await cart.AddItemAsync(User.GetUserId(), dto);
        return Ok(ApiResponse<CartItemDto>.Ok(result));
    }

    [HttpPut("items/{id:guid}")]
    public async Task<IActionResult> UpdateItem(Guid id, UpdateCartItemDto dto)
    {
        var result = await cart.UpdateItemAsync(User.GetUserId(), id, dto);
        return Ok(ApiResponse<CartItemDto>.Ok(result));
    }

    [HttpDelete("items/{id:guid}")]
    public async Task<IActionResult> RemoveItem(Guid id)
    {
        await cart.RemoveItemAsync(User.GetUserId(), id);
        return Ok(ApiResponse<object>.Ok(new { message = "Item removed." }));
    }

    [HttpDelete]
    public async Task<IActionResult> Clear()
    {
        await cart.ClearCartAsync(User.GetUserId());
        return Ok(ApiResponse<object>.Ok(new { message = "Cart cleared." }));
    }

    [HttpPost("coupon")]
    public async Task<IActionResult> ApplyCoupon([FromBody] ApplyCouponToCartDto dto)
    {
        var result = await cart.ApplyCouponAsync(User.GetUserId(), dto.Code);
        return Ok(ApiResponse<CartDto>.Ok(result));
    }

    [HttpDelete("coupon")]
    public async Task<IActionResult> RemoveCoupon()
    {
        var result = await cart.RemoveCouponAsync(User.GetUserId());
        return Ok(ApiResponse<CartDto>.Ok(result));
    }
}
