using KshipraPrasada.API.Extensions;
using KshipraPrasada.Application.Common;
using KshipraPrasada.Application.DTOs.Auth;
using KshipraPrasada.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace KshipraPrasada.API.Controllers;

[ApiController]
[Route("api/v1/profile")]
[Authorize]
public class ProfileController(IAuthService auth) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var result = await auth.GetProfileAsync(User.GetUserId());
        return Ok(ApiResponse<UserDto>.Ok(result));
    }

    [HttpPut]
    public async Task<IActionResult> Update(UpdateProfileDto dto)
    {
        var result = await auth.UpdateProfileAsync(User.GetUserId(), dto);
        return Ok(ApiResponse<UserDto>.Ok(result));
    }

    [HttpPost("password/request-otp")]
    public async Task<IActionResult> RequestChangePasswordOtp()
    {
        await auth.RequestChangePasswordOtpAsync(User.GetUserId());
        return Ok(ApiResponse<object>.Ok(new { message = "OTP sent to your email." }));
    }

    [HttpPut("password")]
    public async Task<IActionResult> ChangePassword(ChangePasswordDto dto)
    {
        await auth.ChangePasswordAsync(User.GetUserId(), dto);
        return Ok(ApiResponse<object>.Ok(new { message = "Password changed." }));
    }
}
