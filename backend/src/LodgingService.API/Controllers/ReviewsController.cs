using LodgingService.API.Extensions;
using LodgingService.Application.Common;
using LodgingService.Application.DTOs.Review;
using LodgingService.Application.Interfaces;
using LodgingService.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LodgingService.API.Controllers;

[ApiController]
[Route("api/v1/reviews")]
public class ReviewsController(IReviewService reviews) : ControllerBase
{
    [HttpPost, Authorize]
    public async Task<IActionResult> Create(CreateReviewDto dto)
    {
        var result = await reviews.CreateAsync(User.GetUserId(), dto);
        return Ok(ApiResponse<ReviewDto>.Ok(result));
    }

    [HttpGet("room-type/{roomTypeId:guid}")]
    public async Task<IActionResult> GetByRoomType(Guid roomTypeId, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
    {
        var result = await reviews.GetByRoomTypeAsync(roomTypeId, page, Math.Min(pageSize, 50));
        return Ok(ApiResponse<PagedResult<ReviewDto>>.Ok(result));
    }

    [HttpGet("room-type/{roomTypeId:guid}/summary")]
    public async Task<IActionResult> GetSummary(Guid roomTypeId)
    {
        var result = await reviews.GetSummaryAsync(roomTypeId);
        return Ok(ApiResponse<RoomRatingSummaryDto>.Ok(result));
    }

    [HttpDelete("{id:guid}"), Authorize]
    public async Task<IActionResult> Delete(Guid id)
    {
        var isAdmin = User.IsInRole(UserRole.Admin.ToString());
        await reviews.DeleteAsync(User.GetUserId(), id, isAdmin);
        return Ok(ApiResponse<object>.Ok(new { message = "Review deleted." }));
    }
}
