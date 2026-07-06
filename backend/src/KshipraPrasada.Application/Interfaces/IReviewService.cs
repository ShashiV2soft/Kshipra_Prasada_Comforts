using KshipraPrasada.Application.Common;
using KshipraPrasada.Application.DTOs.Review;

namespace KshipraPrasada.Application.Interfaces;

public interface IReviewService
{
    Task<ReviewDto> CreateAsync(Guid userId, CreateReviewDto dto);
    Task<PagedResult<ReviewDto>> GetByRoomTypeAsync(Guid roomTypeId, int page, int pageSize);
    Task<RoomRatingSummaryDto> GetSummaryAsync(Guid roomTypeId);
    Task DeleteAsync(Guid userId, Guid reviewId, bool isAdmin);
}
