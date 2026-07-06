using System.Security.Cryptography;
using System.Text;
using KshipraPrasada.Application.DTOs.Auth;
using KshipraPrasada.Application.Interfaces;
using KshipraPrasada.Domain.Entities;
using KshipraPrasada.Domain.Enums;
using KshipraPrasada.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace KshipraPrasada.Infrastructure.Services;

public class AuthService(AppDbContext db, TokenService tokenService, IEmailService emailService, IConfiguration config) : IAuthService
{
    private int RefreshTokenExpiryDays =>
        int.TryParse(config["Jwt:RefreshTokenExpiryDays"], out var d) ? d : 30;

    public async Task<AuthResponseDto> RegisterAsync(RegisterDto dto)
    {
        if (await db.Users.AnyAsync(u => u.Email == dto.Email.ToLower().Trim()))
            throw new InvalidOperationException("Email already registered.");

        var user = new User
        {
            Email = dto.Email.ToLower().Trim(),
            Username = dto.Email.ToLower().Trim(),
            FullName = $"{dto.FirstName.Trim()} {dto.LastName.Trim()}",
            Phone = dto.Phone,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password, workFactor: 12)
        };
        db.Users.Add(user);
        await SaveRefreshToken(user);
        return BuildAuthResponse(user);
    }

    public async Task<AuthResponseDto> LoginAsync(LoginDto dto)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == dto.Email.ToLower().Trim())
            ?? throw new UnauthorizedAccessException("Invalid email or password.");
        if (!user.IsActive)
            throw new UnauthorizedAccessException("Account is disabled.");
        if (!BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
            throw new UnauthorizedAccessException("Invalid email or password.");

        user.LastLoginAt = DateTime.UtcNow;
        await SaveRefreshToken(user);
        return BuildAuthResponse(user);
    }

    public async Task<AuthResponseDto> RefreshTokenAsync(string refreshToken)
    {
        var hashed = tokenService.HashToken(refreshToken);
        var user = await db.Users.FirstOrDefaultAsync(u =>
            u.RefreshToken == hashed && u.RefreshTokenExpiry > DateTime.UtcNow)
            ?? throw new UnauthorizedAccessException("Invalid or expired refresh token.");
        await SaveRefreshToken(user);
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
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email.ToLower().Trim());
        if (user is null) return; // silent — don't reveal whether the email exists
        var otp = Random.Shared.Next(100_000, 1_000_000).ToString();
        user.PasswordResetCode = HashOtp(otp);
        user.PasswordResetCodeExpiry = DateTime.UtcNow.AddMinutes(15);
        await db.SaveChangesAsync();
        _ = emailService.SendPasswordResetOtpAsync(user.Email, user.FullName, otp);
    }

    public async Task ResetPasswordAsync(ResetPasswordDto dto)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == dto.Email.ToLower().Trim())
            ?? throw new KeyNotFoundException("User not found.");
        if (user.PasswordResetCode is null || user.PasswordResetCodeExpiry is null)
            throw new InvalidOperationException("No active password reset request.");
        if (user.PasswordResetCodeExpiry < DateTime.UtcNow)
            throw new InvalidOperationException("OTP has expired. Please request a new one.");

        var expectedHash = Encoding.UTF8.GetBytes(HashOtp(dto.Otp));
        var actualHash   = Encoding.UTF8.GetBytes(user.PasswordResetCode);
        if (expectedHash.Length != actualHash.Length ||
            !CryptographicOperations.FixedTimeEquals(expectedHash, actualHash))
            throw new UnauthorizedAccessException("Invalid OTP.");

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
        user.FullName = $"{dto.FirstName.Trim()} {dto.LastName.Trim()}";
        user.Phone = dto.Phone;
        await db.SaveChangesAsync();
        return MapToDto(user);
    }

    public async Task RequestChangePasswordOtpAsync(Guid userId)
    {
        var user = await db.Users.FindAsync(userId) ?? throw new KeyNotFoundException("User not found.");
        var otp = Random.Shared.Next(100_000, 1_000_000).ToString();
        user.PasswordResetCode = HashOtp(otp);
        user.PasswordResetCodeExpiry = DateTime.UtcNow.AddMinutes(15);
        await db.SaveChangesAsync();
        _ = emailService.SendPasswordResetOtpAsync(user.Email, user.FullName, otp);
    }

    public async Task ChangePasswordAsync(Guid userId, ChangePasswordDto dto)
    {
        var user = await db.Users.FindAsync(userId) ?? throw new KeyNotFoundException("User not found.");
        if (!BCrypt.Net.BCrypt.Verify(dto.CurrentPassword, user.PasswordHash))
            throw new UnauthorizedAccessException("Current password is incorrect.");
        if (user.PasswordResetCode is null || user.PasswordResetCodeExpiry is null)
            throw new InvalidOperationException("No OTP requested. Please request an OTP first.");
        if (user.PasswordResetCodeExpiry < DateTime.UtcNow)
            throw new InvalidOperationException("OTP has expired. Please request a new one.");
        var expectedHash = Encoding.UTF8.GetBytes(HashOtp(dto.Otp));
        var actualHash   = Encoding.UTF8.GetBytes(user.PasswordResetCode);
        if (expectedHash.Length != actualHash.Length ||
            !CryptographicOperations.FixedTimeEquals(expectedHash, actualHash))
            throw new UnauthorizedAccessException("Invalid OTP.");
        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword, workFactor: 12);
        user.PasswordResetCode = null;
        user.PasswordResetCodeExpiry = null;
        await db.SaveChangesAsync();
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private async Task SaveRefreshToken(User user)
    {
        var raw = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
        user.RefreshToken = tokenService.HashToken(raw);
        user.RefreshTokenExpiry = DateTime.UtcNow.AddDays(RefreshTokenExpiryDays);
        // Store the raw token temporarily so BuildAuthResponse can return it.
        // Tag it on the entity as a transient field via a workaround: we return raw from here.
        _pendingRefreshToken = raw;
        await db.SaveChangesAsync();
    }

    // Transient state — holds the raw refresh token between SaveRefreshToken and BuildAuthResponse
    // within the same request. Thread-safe because AuthService is Scoped (one instance per request).
    private string _pendingRefreshToken = string.Empty;

    private AuthResponseDto BuildAuthResponse(User user) => new()
    {
        AccessToken = tokenService.GenerateAccessToken(user),
        RefreshToken = _pendingRefreshToken,
        User = MapToDto(user)
    };

    private static UserDto MapToDto(User u)
    {
        var parts = (u.FullName ?? string.Empty).Split(' ', 2, StringSplitOptions.RemoveEmptyEntries);
        return new UserDto
        {
            Id = u.Id,
            Email = u.Email,
            FirstName = parts.Length > 0 ? parts[0] : string.Empty,
            LastName = parts.Length > 1 ? parts[1] : string.Empty,
            Phone = u.Phone,
            Role = u.Role.ToString()
        };
    }

    private static string HashOtp(string otp)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(otp));
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }
}
