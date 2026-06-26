using LodgingService.API.Extensions;
using LodgingService.Application.Common;
using LodgingService.Application.DTOs.Auth;
using LodgingService.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LodgingService.API.Controllers;

[ApiController]
[Route("api/v1/auth")]
public class AuthController(IAuthService auth) : ControllerBase
{
    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterDto dto)
    {
        var result = await auth.RegisterAsync(dto);
        return Ok(ApiResponse<AuthResponseDto>.Ok(result));
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginDto dto)
    {
        var result = await auth.LoginAsync(dto);
        return Ok(ApiResponse<AuthResponseDto>.Ok(result));
    }

    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh([FromBody] string refreshToken)
    {
        var result = await auth.RefreshTokenAsync(refreshToken);
        return Ok(ApiResponse<AuthResponseDto>.Ok(result));
    }

    [HttpPost("logout"), Authorize]
    public async Task<IActionResult> Logout()
    {
        await auth.LogoutAsync(User.GetUserId());
        return Ok(ApiResponse<object>.Ok(new { message = "Logged out." }));
    }

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordDto dto)
    {
        await auth.ForgotPasswordAsync(dto.Email);
        return Ok(ApiResponse<object>.Ok(new { message = "If the email exists, a reset code has been sent." }));
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetPasswordDto dto)
    {
        await auth.ResetPasswordAsync(dto);
        return Ok(ApiResponse<object>.Ok(new { message = "Password reset successfully." }));
    }
}
