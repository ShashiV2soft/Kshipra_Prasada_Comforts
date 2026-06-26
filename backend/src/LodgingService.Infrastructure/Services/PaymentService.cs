using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using LodgingService.Application.DTOs.Booking;
using LodgingService.Application.DTOs.Payment;
using LodgingService.Application.Interfaces;
using LodgingService.Domain.Entities;
using LodgingService.Domain.Enums;
using LodgingService.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Polly;
using Polly.Retry;
using Razorpay.Api;
using DomainPayment = LodgingService.Domain.Entities.Payment;

namespace LodgingService.Infrastructure.Services;

public class PaymentService(AppDbContext db, IConfiguration config, IEmailService emailService,
    ILogger<PaymentService> logger) : IPaymentService
{
    private RazorpayClient Client => new(config["Razorpay:KeyId"], config["Razorpay:KeySecret"]);

    private static readonly AsyncRetryPolicy _retryPolicy = Policy
        .Handle<Exception>(ex => ex is not (UnauthorizedAccessException or KeyNotFoundException))
        .WaitAndRetryAsync(3, attempt => attempt switch { 1 => TimeSpan.FromSeconds(5), 2 => TimeSpan.FromSeconds(20), _ => TimeSpan.FromSeconds(40) });

    public async Task<PaymentOrderResponseDto> CreateOrderAsync(Guid userId, CreatePaymentOrderDto dto)
    {
        var keyId = config["Razorpay:KeyId"];
        var keySecret = config["Razorpay:KeySecret"];
        if (string.IsNullOrWhiteSpace(keyId) || string.IsNullOrWhiteSpace(keySecret))
            throw new InvalidOperationException("Payment gateway is not configured. Please contact support.");

        var booking = await db.Bookings.FirstOrDefaultAsync(b => b.Id == dto.BookingId && b.UserId == userId)
            ?? throw new KeyNotFoundException("Booking not found.");
        if (booking.Status != BookingStatus.Pending)
            throw new InvalidOperationException("Booking is not in Pending status.");

        var amountPaise = (long)(booking.FinalAmount * 100);
        Order? order = null;
        try
        {
            await _retryPolicy.ExecuteAsync(async () =>
            {
                await Task.Yield();
                var options = new Dictionary<string, object> { ["amount"] = amountPaise, ["currency"] = "INR", ["receipt"] = booking.BookingNumber };
                order = Client.Order.Create(options);
            });
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Razorpay order creation failed for booking {BookingId}", dto.BookingId);
            throw new InvalidOperationException("Payment gateway is unavailable. Please try again later.");
        }

        var payment = new DomainPayment { BookingId = booking.Id, RazorpayOrderId = order!["id"].ToString(), AmountPaise = amountPaise, PaymentGateway = "Razorpay", Status = PaymentStatus.Pending };
        db.Payments.Add(payment);
        await db.SaveChangesAsync();

        return new PaymentOrderResponseDto { RazorpayOrderId = payment.RazorpayOrderId!, AmountPaise = amountPaise, Currency = "INR", KeyId = keyId!, BookingNumber = booking.BookingNumber };
    }

    public async Task<bool> VerifyAndCaptureAsync(Guid userId, VerifyPaymentDto dto)
    {
        if (!VerifySignature(dto.RazorpayOrderId, dto.RazorpayPaymentId, dto.RazorpaySignature))
            throw new UnauthorizedAccessException("Payment signature verification failed.");

        var payment = await db.Payments.Include(p => p.Booking)
            .FirstOrDefaultAsync(p => p.RazorpayOrderId == dto.RazorpayOrderId && p.Booking.UserId == userId)
            ?? throw new KeyNotFoundException("Payment record not found.");

        payment.RazorpayPaymentId = dto.RazorpayPaymentId;
        payment.RazorpaySignature = dto.RazorpaySignature;
        payment.Status = PaymentStatus.Captured;
        payment.GatewayResponse = JsonSerializer.Serialize(dto);
        payment.Booking.Status = BookingStatus.Confirmed;
        payment.Booking.History.Add(new BookingHistory { FromStatus = BookingStatus.Pending, ToStatus = BookingStatus.Confirmed, Notes = $"Payment captured — {dto.RazorpayPaymentId}" });
        await db.SaveChangesAsync();

        var user = await db.Users.FindAsync(payment.Booking.UserId);
        if (user is not null)
        {
            var bookingDto = await BuildBookingDtoForEmail(payment.Booking.Id);
            _ = emailService.SendPaymentConfirmationAsync(user.Email, user.FullName, bookingDto);
        }
        return true;
    }

    public async Task<PaymentOrderResponseDto> RetryPaymentAsync(Guid userId, Guid paymentId)
    {
        var payment = await db.Payments.Include(p => p.Booking).FirstOrDefaultAsync(p => p.Id == paymentId && p.Booking.UserId == userId)
            ?? throw new KeyNotFoundException("Payment not found.");
        if (payment.Status == PaymentStatus.Captured) throw new InvalidOperationException("Payment already captured.");
        if (payment.RetryCount >= 3) throw new InvalidOperationException("Maximum retry attempts (3) reached.");
        payment.RetryCount++;
        payment.Status = PaymentStatus.Pending;
        Order? order = null;
        await _retryPolicy.ExecuteAsync(async () =>
        {
            await Task.Yield();
            order = Client.Order.Create(new Dictionary<string, object> { ["amount"] = payment.AmountPaise, ["currency"] = "INR", ["receipt"] = payment.Booking.BookingNumber });
        });
        payment.RazorpayOrderId = order!["id"].ToString();
        await db.SaveChangesAsync();
        return new PaymentOrderResponseDto { RazorpayOrderId = payment.RazorpayOrderId!, AmountPaise = payment.AmountPaise, Currency = "INR", KeyId = config["Razorpay:KeyId"]!, BookingNumber = payment.Booking.BookingNumber };
    }

    public async Task HandleWebhookAsync(string body, string signature)
    {
        if (!VerifyWebhookSignature(body, signature)) throw new UnauthorizedAccessException("Webhook signature invalid.");
        using var doc = JsonDocument.Parse(body);
        if (doc.RootElement.GetProperty("event").GetString() == "payment.captured")
        {
            var paymentId = doc.RootElement.GetProperty("payload").GetProperty("payment").GetProperty("entity").GetProperty("id").GetString();
            var payment = await db.Payments.Include(p => p.Booking).FirstOrDefaultAsync(p => p.RazorpayPaymentId == paymentId);
            if (payment is not null && payment.Status == PaymentStatus.Pending)
            {
                payment.Status = PaymentStatus.Captured;
                payment.Booking.Status = BookingStatus.Confirmed;
                await db.SaveChangesAsync();
            }
        }
    }

    private async Task<BookingDto> BuildBookingDtoForEmail(Guid bookingId)
    {
        var b = await db.Bookings.Include(x => x.Items).ThenInclude(i => i.RoomType)
            .Include(x => x.Items).ThenInclude(i => i.Room)
            .Include(x => x.Payments).ThenInclude(p => p.Refunds).FirstAsync(x => x.Id == bookingId);
        var payment = b.Payments.OrderByDescending(p => p.CreatedAt).FirstOrDefault();
        return new BookingDto
        {
            Id = b.Id, BookingNumber = b.BookingNumber, Status = b.Status,
            TotalAmount = b.TotalAmount, TaxAmount = b.TaxAmount, FinalAmount = b.FinalAmount, CreatedAt = b.CreatedAt,
            Items = b.Items.Select(i => new BookingItemDto { Id = i.Id, RoomTypeName = i.RoomType.Name, RoomName = i.Room.RoomName, CheckIn = i.CheckIn, CheckOut = i.CheckOut, Nights = i.Nights, Guests = i.Guests, PricePerNight = i.PricePerNight, TotalAmount = i.TotalAmount }).ToList(),
            Payment = payment is null ? null : new PaymentSummaryDto { Id = payment.Id, Status = payment.Status.ToString(), AmountRupees = payment.AmountPaise / 100m }
        };
    }

    private bool VerifySignature(string orderId, string paymentId, string signature)
    {
        var payload = $"{orderId}|{paymentId}";
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(config["Razorpay:KeySecret"]!));
        var hash = BitConverter.ToString(hmac.ComputeHash(Encoding.UTF8.GetBytes(payload))).Replace("-", "").ToLower();
        return CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(hash), Encoding.UTF8.GetBytes(signature));
    }

    private bool VerifyWebhookSignature(string body, string signature)
    {
        var secret = config["Razorpay:WebhookSecret"] ?? config["Razorpay:KeySecret"]!;
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secret));
        var hash = BitConverter.ToString(hmac.ComputeHash(Encoding.UTF8.GetBytes(body))).Replace("-", "").ToLower();
        return CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(hash), Encoding.UTF8.GetBytes(signature));
    }
}
