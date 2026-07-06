using System.Text;
using System.Threading.RateLimiting;
using DotNetEnv;
using KshipraPrasada.Infrastructure;
using KshipraPrasada.Infrastructure.Data;
using KshipraPrasada.API.Middleware;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

// ── 1. Find and load .env (local dev only) ───────────────────────────────────────────────
// Searches upward from the process working directory until it finds a .env file or reaches
// the filesystem root.  Safe in production — silently skips if no file is found.
{
    var dir = new DirectoryInfo(Directory.GetCurrentDirectory());
    while (dir is not null)
    {
        var candidate = Path.Combine(dir.FullName, ".env");
        if (File.Exists(candidate))
        {
            Env.Load(candidate);
            break;
        }
        dir = dir.Parent;
    }
}

var builder = WebApplication.CreateBuilder(args);

// ── 2. Config sources (lowest → highest priority) ────────────────────────────────────────
builder.Configuration
    .AddJsonFile("appsettings.json", optional: false, reloadOnChange: true)
    .AddJsonFile($"appsettings.{builder.Environment.EnvironmentName}.json", optional: true)
    // ASP.NET Core's built-in env-var provider reads process env vars already set by step 1.
    // It also supports the __ separator natively:
    //   ConnectionStrings__DefaultConnection → ConnectionStrings:DefaultConnection
    .AddEnvironmentVariables();

// ── 3. Map flat .env / Azure App Service names to ASP.NET Core config keys ───────────────
// In Azure, set these exact names as Application Settings; Key Vault references
// (@Microsoft.KeyVault(...)) are resolved by the platform before the app reads them.
var envOverrides = new Dictionary<string, string?>
{
    ["ConnectionStrings:DefaultConnection"] = Environment.GetEnvironmentVariable("DATABASE_URL"),
    ["Jwt:SecretKey"]                       = Environment.GetEnvironmentVariable("JWT_SECRET_KEY"),
    ["Razorpay:KeyId"]                      = Environment.GetEnvironmentVariable("RAZORPAY_KEY_ID"),
    ["Razorpay:KeySecret"]                  = Environment.GetEnvironmentVariable("RAZORPAY_KEY_SECRET"),
    ["Razorpay:WebhookSecret"]              = Environment.GetEnvironmentVariable("RAZORPAY_WEBHOOK_SECRET"),
    ["Email:Host"]                          = Environment.GetEnvironmentVariable("SMTP_HOST"),
    ["Email:Port"]                          = Environment.GetEnvironmentVariable("SMTP_PORT"),
    ["Email:Username"]                      = Environment.GetEnvironmentVariable("SMTP_USERNAME"),
    ["Email:Password"]                      = Environment.GetEnvironmentVariable("SMTP_PASSWORD"),
    ["Email:FromAddress"]                   = Environment.GetEnvironmentVariable("SMTP_FROM_ADDRESS"),
    ["Admin:Email"]                         = Environment.GetEnvironmentVariable("ADMIN_EMAIL"),
};

builder.Configuration.AddInMemoryCollection(
    envOverrides
        .Where(kv => !string.IsNullOrWhiteSpace(kv.Value))
        .ToDictionary(kv => kv.Key, kv => kv.Value)!);

// ── 4. Validate required secrets are present before registering services ──────────────────
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
if (string.IsNullOrWhiteSpace(connectionString))
    throw new InvalidOperationException(
        "DATABASE_URL is not set. Add it to your .env file (local) " +
        "or as an Application Setting in Azure App Service (production).");

var jwtKey = builder.Configuration["Jwt:SecretKey"];
if (string.IsNullOrWhiteSpace(jwtKey))
    throw new InvalidOperationException(
        "JWT_SECRET_KEY is not set. Add it to your .env file (local) " +
        "or as an Application Setting in Azure App Service (production).");

// ── 5. Services ───────────────────────────────────────────────────────────────────────────
builder.Services.AddControllers()
    .AddJsonOptions(opts =>
        opts.JsonSerializerOptions.Converters.Add(
            new System.Text.Json.Serialization.JsonStringEnumConverter()));
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "KshipraPrasada API", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization", Type = SecuritySchemeType.Http, Scheme = "bearer", BearerFormat = "JWT",
        In = ParameterLocation.Header, Description = "Enter JWT token"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        { new OpenApiSecurityScheme { Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" } }, [] }
    });
});

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(opts =>
    {
        opts.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ClockSkew = TimeSpan.Zero
        };
    });

builder.Services.AddAuthorization();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        var origins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
                      ?? ["http://localhost:5173"];
        policy.WithOrigins(origins).AllowAnyMethod().AllowAnyHeader().AllowCredentials();
    });
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddFixedWindowLimiter("auth", opt =>
    {
        opt.PermitLimit = 5;
        opt.Window = TimeSpan.FromMinutes(15);
        opt.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
        opt.QueueLimit = 0;
    });
    options.AddFixedWindowLimiter("api", opt =>
    {
        opt.PermitLimit = 100;
        opt.Window = TimeSpan.FromMinutes(1);
        opt.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
        opt.QueueLimit = 0;
    });
});

builder.Services.AddInfrastructure(builder.Configuration);

// ── 6. Middleware pipeline ────────────────────────────────────────────────────────────────
var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db     = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
    var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();
    await db.Database.MigrateAsync();
    await DbSeeder.SeedAsync(db, logger, config);
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseMiddleware<ExceptionMiddleware>();
app.UseRateLimiter();
app.UseCors("AllowFrontend");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
