using KshipraPrasada.Application.Interfaces;
using KshipraPrasada.Infrastructure.Data;
using KshipraPrasada.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace KshipraPrasada.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<AppDbContext>(options =>
            options.UseNpgsql(configuration.GetConnectionString("DefaultConnection"),
                npgsql => npgsql.MigrationsAssembly(typeof(AppDbContext).Assembly.FullName)));

        services.AddScoped<TokenService>();
        services.AddScoped<IEmailService, EmailService>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<ICartService, CartService>();
        services.AddScoped<IAdminService, AdminService>();
        services.AddScoped<AvailabilityService>();
        services.AddScoped<IAvailabilityService>(sp => sp.GetRequiredService<AvailabilityService>());
        services.AddScoped<BookingService>();
        services.AddScoped<IBookingService>(sp => sp.GetRequiredService<BookingService>());
        services.AddScoped<IPaymentService, PaymentService>();
        services.AddScoped<IReviewService, ReviewService>();
        services.AddScoped<ICouponService, CouponService>();
        services.AddScoped<IWishlistService, WishlistService>();

        return services;
    }
}
