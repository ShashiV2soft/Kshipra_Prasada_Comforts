using KshipraPrasada.API.Extensions;
using KshipraPrasada.Application.Common;
using KshipraPrasada.Application.DTOs.Booking;
using KshipraPrasada.Application.Interfaces;
using KshipraPrasada.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace KshipraPrasada.API.Controllers;

[ApiController]
[Route("api/v1/bookings")]
[Authorize]
public class BookingsController(IBookingService bookings) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Create()
    {
        var result = await bookings.CreateFromCartAsync(User.GetUserId());
        return Ok(ApiResponse<BookingDto>.Ok(result));
    }

    [HttpGet]
    public async Task<IActionResult> GetMine([FromQuery] BookingStatus? status, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
    {
        var result = await bookings.GetUserBookingsAsync(User.GetUserId(), status, page, pageSize);
        return Ok(ApiResponse<object>.Ok(result));
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var result = await bookings.GetBookingAsync(User.GetUserId(), id);
        return Ok(ApiResponse<BookingDto>.Ok(result));
    }

    [HttpGet("{id:guid}/history")]
    public async Task<IActionResult> GetHistory(Guid id)
    {
        var result = await bookings.GetHistoryAsync(User.GetUserId(), id);
        return Ok(ApiResponse<List<BookingHistoryDto>>.Ok(result));
    }

    [HttpPost("{id:guid}/cancel")]
    public async Task<IActionResult> Cancel(Guid id, [FromBody] CancelBookingDto dto)
    {
        var result = await bookings.CancelBookingAsync(User.GetUserId(), id, dto ?? new CancelBookingDto());
        return Ok(ApiResponse<BookingDto>.Ok(result));
    }

    [HttpGet("admin/all"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> AdminGetAll([FromQuery] BookingStatus? status, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        var result = await bookings.GetAllBookingsAsync(status, page, pageSize);
        return Ok(ApiResponse<List<BookingDto>>.Ok(result));
    }

    [HttpPut("admin/{id:guid}/status"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> AdminUpdateStatus(Guid id, AdminUpdateStatusDto dto)
    {
        var result = await bookings.AdminUpdateStatusAsync(id, User.GetUserId(), dto);
        return Ok(ApiResponse<BookingDto>.Ok(result));
    }
}
