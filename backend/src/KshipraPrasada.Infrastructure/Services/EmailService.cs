using System.Net;
using KshipraPrasada.Application.DTOs.Booking;
using KshipraPrasada.Application.Interfaces;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using MimeKit;

namespace KshipraPrasada.Infrastructure.Services;

public class EmailService(IConfiguration config, ILogger<EmailService> logger) : IEmailService
{
    private string FromName => config["Smtp:FromName"] ?? "Kshipra Prasada comforts Online";
    private string FromAddress => config["Smtp:FromAddress"] ?? "noreply@kshipraprasada.com";

    public Task SendPasswordResetOtpAsync(string toEmail, string fullName, string otp) =>
        SendAsync(toEmail, $"{otp} is your Kshipra Prasada comforts password reset code", OtpHtml(fullName, otp));

    public Task SendBookingConfirmationAsync(string toEmail, string fullName, BookingDto booking) =>
        SendAsync(toEmail, $"Booking Confirmed — {booking.BookingNumber}", BookingHtml(fullName, booking, "confirmed"));

    public Task SendPaymentConfirmationAsync(string toEmail, string fullName, BookingDto booking) =>
        SendAsync(toEmail, $"Payment Received — {booking.BookingNumber}", BookingHtml(fullName, booking, "payment"));

    private async Task SendAsync(string toEmail, string subject, string htmlBody)
    {
        var host = config["Smtp:Host"];
        if (string.IsNullOrEmpty(host)) { logger.LogWarning("SMTP not configured — skipping email to {To}", toEmail); return; }
        try
        {
            var message = new MimeMessage();
            message.From.Add(new MailboxAddress(FromName, FromAddress));
            message.To.Add(new MailboxAddress(string.Empty, toEmail));
            message.Subject = subject;
            message.Body = new BodyBuilder { HtmlBody = htmlBody }.ToMessageBody();
            using var client = new SmtpClient();
            var port = int.Parse(config["Smtp:Port"] ?? "587");
            var useSsl = bool.Parse(config["Smtp:UseSsl"] ?? "false");
            await client.ConnectAsync(host, port, useSsl ? SecureSocketOptions.SslOnConnect : SecureSocketOptions.StartTls);
            var username = config["Smtp:Username"]; var password = config["Smtp:Password"];
            if (!string.IsNullOrEmpty(username) && !string.IsNullOrEmpty(password)) await client.AuthenticateAsync(username, password);
            await client.SendAsync(message);
            await client.DisconnectAsync(true);
        }
        catch (Exception ex) { logger.LogError(ex, "Failed to send email to {To}: {Subject}", toEmail, subject); }
    }

    private static string Enc(string? s) => WebUtility.HtmlEncode(s ?? string.Empty);

    private static string OtpHtml(string name, string otp) => Header()
        + $"""<div style="padding:40px 32px"><p style="color:#1a1a1a;font-size:16px;margin:0 0 8px">Hi {Enc(name)},</p><div style="background:#1a3557;border-radius:12px;padding:24px;text-align:center;margin:24px 0"><span style="font-size:42px;font-weight:bold;letter-spacing:12px;color:#c9a84c;font-family:monospace">{Enc(otp)}</span></div><p style="color:#888;font-size:13px;margin:0;text-align:center">This code expires in <strong>15 minutes</strong>.</p></div>"""
        + Footer();

    private static string BookingHtml(string name, BookingDto b, string type)
    {
        var rows = string.Concat(b.Items.Select(i =>
            $"""<tr><td style="padding:10px 8px;border-bottom:1px solid #eee;font-size:13px">{Enc(i.RoomTypeName)} — {Enc(i.RoomName)}</td><td style="padding:10px 8px;border-bottom:1px solid #eee;font-size:13px;text-align:center">{i.CheckIn} to {i.CheckOut}<br/><span style="color:#999;font-size:12px">{i.Nights} night(s), {i.Guests} guest(s)</span></td><td style="padding:10px 8px;border-bottom:1px solid #eee;font-size:13px;font-weight:bold;text-align:right">₹{i.Subtotal:N0}</td></tr>"""));
        return Header()
            + $"""<div style="padding:40px 32px"><p style="font-size:15px;margin:0 0 4px">Hi {Enc(name)},</p><p style="color:#555;font-size:13px;margin:0 0 28px">Booking reference: <strong>{Enc(b.BookingNumber)}</strong></p><table style="width:100%;border-collapse:collapse;margin-bottom:24px"><thead><tr style="background:#f0f4f8"><th style="padding:10px 8px;text-align:left;font-size:11px;text-transform:uppercase">Room</th><th style="padding:10px 8px;text-align:center;font-size:11px;text-transform:uppercase">Dates</th><th style="padding:10px 8px;text-align:right;font-size:11px;text-transform:uppercase">Amount</th></tr></thead><tbody>{rows}</tbody><tfoot><tr><td colspan="2" style="padding:14px 8px;font-weight:bold">Total</td><td style="padding:14px 8px;font-weight:bold;text-align:right">₹{b.Total:N0}</td></tr></tfoot></table></div>"""
            + Footer();
    }

    private static string Header() =>
        """<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="font-family:system-ui,sans-serif;background:#f0f4f8;margin:0;padding:24px"><div style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)"><div style="background:#1a3557;padding:32px;text-align:center"><h1 style="color:#fff;margin:0;font-size:24px">Lodging <span style="color:#c9a84c">Service Online</span></h1><p style="color:rgba(255,255,255,.7);margin:8px 0 0;font-size:13px">Your comfortable stay, guaranteed</p></div>""";

    private static string Footer() =>
        """<div style="background:#f0f4f8;padding:20px;text-align:center"><p style="color:#aaa;font-size:12px;margin:0">&copy; 2026 Kshipra Prasada comforts Online</p></div></div></body></html>""";
}
