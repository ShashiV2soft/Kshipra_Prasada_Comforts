using LodgingService.Application.Common;
using LodgingService.Application.DTOs.Admin;
using LodgingService.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace LodgingService.API.Controllers;

[ApiController]
[Route("api/v1/admin")]
[Authorize(Roles = "Admin")]
[EnableRateLimiting("api")]
public class AdminController(IAdminService adminService) : ControllerBase
{
    [HttpGet("roomtypes")]
    public async Task<IActionResult> GetRoomTypes()
    {
        var result = await adminService.GetRoomTypesAsync();
        return Ok(ApiResponse<List<AdminRoomTypeDto>>.Ok(result));
    }

    [HttpPut("roomtypes/{id:guid}")]
    public async Task<IActionResult> UpdateRoomType(Guid id, [FromBody] AdminRoomTypeUpdateDto dto)
    {
        var result = await adminService.UpdateRoomTypeAsync(id, dto);
        return Ok(ApiResponse<AdminRoomTypeDto>.Ok(result));
    }

    [HttpPost("roomtypes/{id:guid}/rooms")]
    public async Task<IActionResult> AddRoom(Guid id, [FromBody] AddRoomDto dto)
    {
        var result = await adminService.AddRoomAsync(id, dto);
        return Ok(ApiResponse<AdminRoomDto>.Ok(result));
    }

    [HttpPut("rooms/{id:guid}")]
    public async Task<IActionResult> UpdateRoom(Guid id, [FromBody] AdminRoomUpdateDto dto)
    {
        var result = await adminService.UpdateRoomAsync(id, dto);
        return Ok(ApiResponse<AdminRoomDto>.Ok(result));
    }

    [HttpGet("report")]
    public async Task<IActionResult> GetDailyReport([FromQuery] DateOnly? date)
    {
        var reportDate = date ?? DateOnly.FromDateTime(DateTime.UtcNow);
        var result = await adminService.GetDailyReportAsync(reportDate);
        return Ok(ApiResponse<DailyReportDto>.Ok(result));
    }

    [HttpGet("bookings")]
    public async Task<IActionResult> GetBookings([FromQuery] DateOnly? date, [FromQuery] string? search, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        var result = await adminService.GetBookingsAsync(date, search, page, pageSize);
        return Ok(ApiResponse<List<AdminBookingDto>>.Ok(result));
    }
}
