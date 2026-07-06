using KshipraPrasada.API.Extensions;
using KshipraPrasada.Application.Common;
using KshipraPrasada.Application.DTOs.Payment;
using KshipraPrasada.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace KshipraPrasada.API.Controllers;

[ApiController]
[Route("api/v1/payments")]
public class PaymentsController(IPaymentService payments) : ControllerBase
{
    [HttpPost("create-order"), Authorize]
    public async Task<IActionResult> CreateOrder(CreatePaymentOrderDto dto)
    {
        var result = await payments.CreateOrderAsync(User.GetUserId(), dto);
        return Ok(ApiResponse<PaymentOrderResponseDto>.Ok(result));
    }

    [HttpPost("verify"), Authorize]
    public async Task<IActionResult> Verify(VerifyPaymentDto dto)
    {
        var result = await payments.VerifyAndCaptureAsync(User.GetUserId(), dto);
        return Ok(ApiResponse<object>.Ok(new { verified = result }));
    }

    [HttpPost("{paymentId:guid}/retry"), Authorize]
    public async Task<IActionResult> Retry(Guid paymentId)
    {
        var result = await payments.RetryPaymentAsync(User.GetUserId(), paymentId);
        return Ok(ApiResponse<PaymentOrderResponseDto>.Ok(result));
    }

    [HttpPost("webhook")]
    public async Task<IActionResult> Webhook()
    {
        using var reader = new StreamReader(Request.Body);
        var body = await reader.ReadToEndAsync();
        var signature = Request.Headers["X-Razorpay-Signature"].ToString();
        await payments.HandleWebhookAsync(body, signature);
        return Ok();
    }
}
