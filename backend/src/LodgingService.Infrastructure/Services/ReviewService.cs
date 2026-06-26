using LodgingService.Application.Common;
using LodgingService.Application.DTOs.Review;
using LodgingService.Application.Interfaces;
using LodgingService.Domain.Entities;
using LodgingService.Domain.Enums;
using LodgingService.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace LodgingService.Infrastructure.Services;

public class ReviewService(AppDbContext db) : IReviewService
{
    public async Task<ReviewDto> CreateAsync(Guid userId, CreateReviewDto dto)
    {
        var booking = await db.Bookings.Include(b => b.Items)
            .FirstOrDefaultAsync(b => b.Id == dto.BookingId && b.UserId == userId &&
                b.Status == BookingStatus.CheckedOut && b.Items.Any(i => i.RoomTypeId == dto.RoomTypeId))
            ?? throw new InvalidOperationException("You can only review a stay you have completed.");

        if (await db.RoomReviews.AnyAsync(r => r.UserId == userId && r.BookingId == dto.BookingId))
            throw new InvalidOperationException("You have already reviewed this booking.");

        var review = new RoomReview { UserId = userId, RoomTypeId = dto.RoomTypeId, BookingId = dto.BookingId, Rating = dto.Rating, Comment = dto.Comment };
        db.RoomReviews.Add(review);
        await db.SaveChangesAsync();

        var user = await db.Users.FindAsync(userId);
        var roomType = await db.RoomTypes.FindAsync(dto.RoomTypeId);
        return MapToDto(review, user!, roomType!);
    }

    public async Task<PagedResult<ReviewDto>> GetByRoomTypeAsync(Guid roomTypeId, int page, int pageSize)
    {
        var query = db.RoomReviews.Include(r => r.User).Include(r => r.RoomType)
            .Where(r => r.RoomTypeId == roomTypeId && r.IsApproved).OrderByDescending(r => r.CreatedAt);
        var total = await query.CountAsync();
        var items = await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync();
        return new PagedResult<ReviewDto> { Items = items.Select(r => MapToDto(r, r.User, r.RoomType)).ToList(), TotalCount = total, Page = page, PageSize = pageSize };
    }

    public async Task<RoomRatingSummaryDto> GetSummaryAsync(Guid roomTypeId)
    {
        var reviews = await db.RoomReviews.Where(r => r.RoomTypeId == roomTypeId && r.IsApproved).Select(r => r.Rating).ToListAsync();
        if (reviews.Count == 0) return new RoomRatingSummaryDto { AverageRating = 0, ReviewCount = 0 };
        return new RoomRatingSummaryDto
        {
            AverageRating = Math.Round(reviews.Average(), 1),
            ReviewCount = reviews.Count,
            RatingBreakdown = Enumerable.Range(1, 5).ToDictionary(k => k, k => reviews.Count(r => r == k))
        };
    }

    public async Task DeleteAsync(Guid userId, Guid reviewId, bool isAdmin)
    {
        var review = await db.RoomReviews.FindAsync(reviewId) ?? throw new KeyNotFoundException("Review not found.");
        if (!isAdmin && review.UserId != userId) throw new UnauthorizedAccessException("Cannot delete another user's review.");
        db.RoomReviews.Remove(review);
        await db.SaveChangesAsync();
    }

    private static ReviewDto MapToDto(RoomReview r, User u, RoomType rt) => new()
    {
        Id = r.Id, UserId = r.UserId, UserFullName = u.FullName, RoomTypeId = r.RoomTypeId,
        RoomTypeName = rt.Name, Rating = r.Rating, Comment = r.Comment, CreatedAt = r.CreatedAt
    };
}
