using LodgingService.Application.DTOs.Payment;

namespace LodgingService.Application.Interfaces;

public interface IAvailabilityService
{
    Task<AvailabilityResultDto> CheckAsync(AvailabilityQueryDto query);
    Task<List<CalendarDayDto>> GetMonthCalendarAsync(Guid roomTypeId, int year, int month);
}
