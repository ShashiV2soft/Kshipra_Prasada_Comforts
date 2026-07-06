using KshipraPrasada.Application.Common;
using KshipraPrasada.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KshipraPrasada.API.Controllers;

[ApiController]
[Route("api/v1/room-types")]
public class RoomTypesController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? q,
        [FromQuery] int? maxGuests,
        [FromQuery] decimal? minPrice,
        [FromQuery] decimal? maxPrice,
        [FromQuery] string? amenity,
        [FromQuery] string sortBy = "sort",
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        var query = db.RoomTypes.Where(s => s.IsActive).AsQueryable();

        if (!string.IsNullOrWhiteSpace(q))
        {
            var lower = q.ToLower();
            query = query.Where(s => s.Name.ToLower().Contains(lower) || (s.Description != null && s.Description.ToLower().Contains(lower)));
        }
        if (maxGuests.HasValue) query = query.Where(s => s.MaxGuests >= maxGuests.Value);
        if (minPrice.HasValue) query = query.Where(s => s.PricePerNight >= minPrice.Value);
        if (maxPrice.HasValue) query = query.Where(s => s.PricePerNight <= maxPrice.Value);
        if (!string.IsNullOrWhiteSpace(amenity)) query = query.Where(s => s.Amenities.Contains(amenity));

        query = sortBy switch
        {
            "price_asc" => query.OrderBy(s => s.PricePerNight),
            "price_desc" => query.OrderByDescending(s => s.PricePerNight),
            _ => query.OrderBy(s => s.SortOrder)
        };

        var total = await query.CountAsync();
        var items = await query.Skip((page - 1) * pageSize).Take(pageSize)
            .Select(s => new
            {
                s.Id, s.Name, s.Slug, s.Description, s.PricePerNight, s.MaxGuests,
                s.ImageUrls, s.Amenities,
                UnitCount = s.Rooms.Count(u => u.IsActive),
                AverageRating = s.Reviews.Any() ? Math.Round(s.Reviews.Where(r => r.IsApproved).Average(r => (double)r.Rating), 1) : 0.0,
                ReviewCount = s.Reviews.Count(r => r.IsApproved)
            }).ToListAsync();

        return Ok(ApiResponse<object>.Ok(new { items, totalCount = total, page, pageSize, totalPages = (int)Math.Ceiling((double)total / pageSize) }));
    }

    [HttpGet("{slug}")]
    public async Task<IActionResult> GetBySlug(string slug)
    {
        var type = await db.RoomTypes.Where(s => s.Slug == slug && s.IsActive)
            .Select(s => new
            {
                s.Id, s.Name, s.Slug, s.Description, s.PricePerNight, s.MaxGuests,
                s.ImageUrls, s.Amenities,
                UnitCount = s.Rooms.Count(u => u.IsActive),
                AverageRating = s.Reviews.Any() ? Math.Round(s.Reviews.Where(r => r.IsApproved).Average(r => (double)r.Rating), 1) : 0.0,
                ReviewCount = s.Reviews.Count(r => r.IsApproved)
            }).FirstOrDefaultAsync();

        if (type is null) return NotFound(ApiResponse<object>.Fail("NOT_FOUND", "Room type not found."));
        return Ok(ApiResponse<object>.Ok(type));
    }

    [HttpGet("{slug}/rooms")]
    public async Task<IActionResult> GetRooms(string slug)
    {
        var roomType = await db.RoomTypes.Where(s => s.Slug == slug && s.IsActive).FirstOrDefaultAsync();
        if (roomType is null) return NotFound(ApiResponse<object>.Fail("NOT_FOUND", "Room type not found."));

        var rooms = await db.Rooms.Where(u => u.RoomTypeId == roomType.Id && u.IsActive).OrderBy(u => u.RoomNumber)
            .Select(u => new
            {
                u.Id, u.RoomName, u.RoomNumber, u.IsActive, u.ImageUrl, u.Description, u.Notes,
                RoomTypeId = roomType.Id, RoomTypeName = roomType.Name, RoomTypeSlug = roomType.Slug,
                PricePerNight = roomType.PricePerNight, MaxGuests = roomType.MaxGuests, Amenities = roomType.Amenities,
            }).ToListAsync();

        return Ok(ApiResponse<object>.Ok(rooms));
    }

    [HttpGet("search/{term}")]
    public async Task<IActionResult> Search(string term)
    {
        var lower = term.ToLower();
        var results = await db.RoomTypes.Where(s => s.IsActive && (
            s.Name.ToLower().Contains(lower) ||
            (s.Description != null && s.Description.ToLower().Contains(lower)) ||
            s.Amenities.Any(a => a.ToLower().Contains(lower))))
            .OrderBy(s => s.SortOrder)
            .Select(s => new { s.Id, s.Name, s.Slug, s.Description, s.PricePerNight, s.MaxGuests, s.ImageUrls, s.Amenities, UnitCount = s.Rooms.Count(u => u.IsActive) })
            .ToListAsync();
        return Ok(ApiResponse<object>.Ok(results));
    }
}
