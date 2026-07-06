using KshipraPrasada.Application.DTOs.Payment;

namespace KshipraPrasada.Application.Interfaces;

public interface IAvailabilityService
{
    Task<AvailabilityResultDto> CheckAsync(AvailabilityQueryDto query);
    Task<List<CalendarDayDto>> GetMonthCalendarAsync(Guid roomTypeId, int year, int month);
}
