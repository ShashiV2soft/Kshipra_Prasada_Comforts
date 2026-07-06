using KshipraPrasada.API.Extensions;
using KshipraPrasada.Application.Common;
using KshipraPrasada.Application.DTOs.Wishlist;
using KshipraPrasada.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace KshipraPrasada.API.Controllers;

[ApiController]
[Route("api/v1/wishlist")]
[Authorize]
public class WishlistController(IWishlistService wishlist) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var result = await wishlist.GetAsync(User.GetUserId());
        return Ok(ApiResponse<List<WishlistItemDto>>.Ok(result));
    }

    [HttpPost("{roomTypeId:guid}")]
    public async Task<IActionResult> Add(Guid roomTypeId)
    {
        var result = await wishlist.AddAsync(User.GetUserId(), roomTypeId);
        return Ok(ApiResponse<WishlistItemDto>.Ok(result));
    }

    [HttpDelete("{roomTypeId:guid}")]
    public async Task<IActionResult> Remove(Guid roomTypeId)
    {
        await wishlist.RemoveAsync(User.GetUserId(), roomTypeId);
        return Ok(ApiResponse<object>.Ok(new { message = "Removed from wishlist." }));
    }

    [HttpGet("{roomTypeId:guid}/status")]
    public async Task<IActionResult> Status(Guid roomTypeId)
    {
        var isWishlisted = await wishlist.IsWishlistedAsync(User.GetUserId(), roomTypeId);
        return Ok(ApiResponse<object>.Ok(new { isWishlisted }));
    }
}
