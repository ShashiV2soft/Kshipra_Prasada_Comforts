using System.Security.Cryptography;
using System.Text;
using LodgingService.Application.DTOs.Auth;
using LodgingService.Application.Interfaces;
using LodgingService.Domain.Entities;
using LodgingService.Domain.Enums;
using LodgingService.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace LodgingService.Infrastructure.Services;

public class AuthService(AppDbContext db, TokenService tokenService, IEmailService emailService) : IAuthService
{
    public async Task<AuthResponseDto> RegisterAsync(RegisterDto dto)
    {
        if (await db.Users.AnyAsync(u => u.Email == dto.Email.ToLower()))
            throw new InvalidOperationException("Email already registered.");
        if (await db.Users.AnyAsync(u => u.Username == dto.Username))
            throw new InvalidOperationException("Username already taken.");

        var user = new User
        {
            Email = dto.Email.ToLower().Trim(),
            Username = dto.Username.Trim(),
            FullName = dto.FullName.Trim(),
            Phone = dto.Phone,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password, workFactor: 12)
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return BuildAuthResponse(user);
    }

    public async Task<AuthResponseDto> LoginAsync(LoginDto dto)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == dto.Email.ToLower())
            ?? throw new UnauthorizedAccessException("Invalid email or password.");
        if (!user.IsActive) throw new UnauthorizedAccessException("Account is disabled.");
        if (!BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
            throw new UnauthorizedAccessException("Invalid email or password.");
        user.LastLoginAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return BuildAuthResponse(user);
    }

    public async Task<AuthResponseDto> RefreshTokenAsync(string refreshToken)
    {
        var hashed = tokenService.HashToken(refreshToken);
        var user = await db.Users.FirstOrDefaultAsync(u =>
            u.RefreshToken == hashed && u.RefreshTokenExpiry > DateTime.UtcNow)
            ?? throw new UnauthorizedAccessException("Invalid or expired refresh token.");
        return BuildAuthResponse(user);
    }

    public async Task LogoutAsync(Guid userId)
    {
        var user = await db.Users.FindAsync(userId);
        if (user is null) return;
        user.RefreshToken = null;
        user.RefreshTokenExpiry = null;
        await db.SaveChangesAsync();
    }

    public async Task ForgotPasswordAsync(string email)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email.ToLower());
        if (user is null) return;
        var otp = Random.Shared.Next(100_000, 1_000_000).ToString();
        user.PasswordResetCode = HashOtp(otp);
        user.PasswordResetCodeExpiry = DateTime.UtcNow.AddMinutes(15);
        await db.SaveChangesAsync();
        _ = emailService.SendPasswordResetOtpAsync(user.Email, user.FullName, otp);
    }

    public async Task ResetPasswordAsync(ResetPasswordDto dto)
    {
        if (dto.NewPassword != dto.ConfirmPassword) throw new ArgumentException("Passwords do not match.");
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == dto.Email.ToLower())
            ?? throw new KeyNotFoundException("User not found.");
        if (user.PasswordResetCode is null || user.PasswordResetCodeExpiry is null)
            throw new InvalidOperationException("No active password reset request.");
        if (user.PasswordResetCodeExpiry < DateTime.UtcNow)
            throw new InvalidOperationException("Reset code has expired.");
        if (!CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(HashOtp(dto.Code)),
            Encoding.UTF8.GetBytes(user.PasswordResetCode)))
            throw new UnauthorizedAccessException("Invalid reset code.");
        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword, workFactor: 12);
        user.PasswordResetCode = null;
        user.PasswordResetCodeExpiry = null;
        await db.SaveChangesAsync();
    }

    public async Task<UserDto> GetProfileAsync(Guid userId)
    {
        var user = await db.Users.FindAsync(userId) ?? throw new KeyNotFoundException("User not found.");
        return MapToDto(user);
    }

    public async Task<UserDto> UpdateProfileAsync(Guid userId, UpdateProfileDto dto)
    {
        var user = await db.Users.FindAsync(userId) ?? throw new KeyNotFoundException("User not found.");
        user.FullName = dto.FullName.Trim();
        user.Phone = dto.Phone;
        await db.SaveChangesAsync();
        return MapToDto(user);
    }

    public async Task ChangePasswordAsync(Guid userId, ChangePasswordDto dto)
    {
        var user = await db.Users.FindAsync(userId) ?? throw new KeyNotFoundException("User not found.");
        if (!BCrypt.Net.BCrypt.Verify(dto.CurrentPassword, user.PasswordHash))
            throw new UnauthorizedAccessException("Current password is incorrect.");
        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword, workFactor: 12);
        await db.SaveChangesAsync();
    }

    private AuthResponseDto BuildAuthResponse(User user) => new()
    {
        AccessToken = tokenService.GenerateAccessToken(user),
        User = MapToDto(user)
    };

    private static UserDto MapToDto(User u) => new()
    {
        Id = u.Id, Email = u.Email, Username = u.Username,
        FullName = u.FullName, Phone = u.Phone, Role = u.Role.ToString()
    };

    private static string HashOtp(string otp)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(otp));
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }
}
