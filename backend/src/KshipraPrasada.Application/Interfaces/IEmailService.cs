using KshipraPrasada.Application.DTOs.Booking;

namespace KshipraPrasada.Application.Interfaces;

public interface IEmailService
{
    Task SendPasswordResetOtpAsync(string toEmail, string fullName, string otp);
    Task SendBookingConfirmationAsync(string toEmail, string fullName, BookingDto booking);
    Task SendPaymentConfirmationAsync(string toEmail, string fullName, BookingDto booking);
}
