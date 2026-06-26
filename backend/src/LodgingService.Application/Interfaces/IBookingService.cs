using LodgingService.Application.DTOs.Booking;
using LodgingService.Domain.Enums;

namespace LodgingService.Application.Interfaces;

public interface IBookingService
{
    Task<BookingDto> CreateFromCartAsync(Guid userId);
    Task<object> GetUserBookingsAsync(Guid userId, BookingStatus? status = null, int page = 1, int pageSize = 10);
    Task<BookingDto> GetBookingAsync(Guid userId, Guid bookingId);
    Task<List<BookingHistoryDto>> GetHistoryAsync(Guid userId, Guid bookingId);
    Task<BookingDto> CancelBookingAsync(Guid userId, Guid bookingId, CancelBookingDto dto);
    Task<List<BookingDto>> GetAllBookingsAsync(BookingStatus? status = null, int page = 1, int pageSize = 20);
    Task<BookingDto> AdminUpdateStatusAsync(Guid bookingId, Guid adminId, AdminUpdateStatusDto dto);
}
