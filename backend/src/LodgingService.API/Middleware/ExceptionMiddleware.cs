using System.Net;
using System.Text.Json;
using LodgingService.Application.Common;
using Microsoft.EntityFrameworkCore;

namespace LodgingService.API.Middleware;

public class ExceptionMiddleware(RequestDelegate next, ILogger<ExceptionMiddleware> logger, IWebHostEnvironment env)
{
    public async Task InvokeAsync(HttpContext ctx)
    {
        try { await next(ctx); }
        catch (Exception ex)
        {
            logger.LogError(ex, "Unhandled exception: {Type} — {Message}", ex.GetType().Name, ex.Message);
            await WriteErrorAsync(ctx, ex);
        }
    }

    private async Task WriteErrorAsync(HttpContext ctx, Exception ex)
    {
        ctx.Response.ContentType = "application/json";
        var (status, code, message) = ex switch
        {
            KeyNotFoundException => (HttpStatusCode.NotFound, "NOT_FOUND", ex.Message),
            UnauthorizedAccessException => (HttpStatusCode.Unauthorized, "UNAUTHORIZED", ex.Message),
            InvalidOperationException => (HttpStatusCode.BadRequest, "INVALID_OPERATION", ex.Message),
            ArgumentException => (HttpStatusCode.BadRequest, "BAD_REQUEST", ex.Message),
            DbUpdateConcurrencyException => (HttpStatusCode.Conflict, "CONCURRENCY_CONFLICT", "The resource was modified by another operation. Please try again."),
            _ => (HttpStatusCode.InternalServerError, "SERVER_ERROR",
                env.IsDevelopment() ? $"{ex.GetType().Name}: {ex.Message}" : "An unexpected error occurred.")
        };
        ctx.Response.StatusCode = (int)status;
        var response = ApiResponse<object>.Fail(code, message);
        await ctx.Response.WriteAsync(JsonSerializer.Serialize(response,
            new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase }));
    }
}
