using LodgingService.Application.DTOs.Payment;

namespace LodgingService.Application.Interfaces;

public interface IPaymentService
{
    Task<PaymentOrderResponseDto> CreateOrderAsync(Guid userId, CreatePaymentOrderDto dto);
    Task<bool> VerifyAndCaptureAsync(Guid userId, VerifyPaymentDto dto);
    Task HandleWebhookAsync(string body, string signature);
    Task<PaymentOrderResponseDto> RetryPaymentAsync(Guid userId, Guid paymentId);
}
