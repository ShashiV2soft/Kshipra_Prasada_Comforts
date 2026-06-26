using LodgingService.Application.DTOs.Admin;

namespace LodgingService.Application.Interfaces;

public interface IAdminService
{
    Task<DailyReportDto> GetDailyReportAsync(DateOnly date);
    Task<List<AdminBookingDto>> GetBookingsAsync(DateOnly? date, string? search, int page, int pageSize);
    Task<List<AdminRoomTypeDto>> GetRoomTypesAsync();
    Task<AdminRoomTypeDto> UpdateRoomTypeAsync(Guid roomTypeId, AdminRoomTypeUpdateDto dto);
    Task<AdminRoomDto> UpdateRoomAsync(Guid roomId, AdminRoomUpdateDto dto);
    Task<AdminRoomDto> AddRoomAsync(Guid roomTypeId, AddRoomDto dto);
}
