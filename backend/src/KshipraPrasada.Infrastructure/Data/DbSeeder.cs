using KshipraPrasada.Domain.Entities;
using KshipraPrasada.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace KshipraPrasada.Infrastructure.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext db, ILogger logger, IConfiguration config)
    {
        await SeedAdminUserAsync(db, logger, config);
        await SeedRoomTypesAsync(db, logger);
    }

    // Bootstrap password used only for the initial seed.
    // Verification always uses the hash stored in the DB — this constant is never read at login time.
    // Change via PUT /api/v1/profile/password after first login.
    private const string InitialAdminPassword = "Admin@2026!";

    private static async Task SeedAdminUserAsync(AppDbContext db, ILogger logger, IConfiguration config)
    {
        var adminEmail = config["Admin:Email"];

        if (string.IsNullOrWhiteSpace(adminEmail))
        {
            logger.LogWarning("ADMIN_EMAIL not set — skipping admin seed. " +
                              "Add it to .env (local) or as an Application Setting in Azure.");
            return;
        }

        if (await db.Users.AnyAsync(u => u.Email == adminEmail)) return;

        db.Users.Add(new User
        {
            Email         = adminEmail,
            Username      = adminEmail,
            FullName      = "Kshipra Prasada comforts Admin",
            PasswordHash  = BCrypt.Net.BCrypt.HashPassword(InitialAdminPassword, workFactor: 12),
            Role          = UserRole.Admin,
            IsActive      = true,
            EmailVerified = true,
        });
        await db.SaveChangesAsync();
        logger.LogInformation("Seeded admin user: {Email}. Use the initial password to log in, then reset it.", adminEmail);
    }

    private static async Task SeedRoomTypesAsync(AppDbContext db, ILogger logger)
    {
        if (await db.RoomTypes.AnyAsync()) return;

        logger.LogInformation("Seeding room types and rooms...");

        var doubleRoom = new RoomType
        {
            Id = Guid.NewGuid(),
            Name = "Double Bed Room",
            Slug = "double-bed",
            Description = "A spacious, well-furnished room with a comfortable double bed, private en-suite bathroom, air conditioning, flat-screen TV, and wardrobe. Ideal for couples or solo travellers seeking extra comfort.",
            PricePerNight = 1800,
            MaxGuests = 2,
            ImageUrls = ["/images/double-bed-room.jpg"],
            Amenities = ["Double bed", "En-suite bathroom", "Air conditioning", "Flat-screen TV", "Free Wi-Fi", "Wardrobe", "Breakfast included"],
            SortOrder = 1
        };

        var singleRoom = new RoomType
        {
            Id = Guid.NewGuid(),
            Name = "Single Bed Room",
            Slug = "single-bed",
            Description = "A cosy, compact room with a single bed, private bathroom, and all the essential amenities. Perfect for business travellers or solo guests looking for value and comfort.",
            PricePerNight = 1000,
            MaxGuests = 1,
            ImageUrls = ["/images/single-bed-room.jpg"],
            Amenities = ["Single bed", "Private bathroom", "Air conditioning", "Work desk", "Free Wi-Fi", "Wardrobe"],
            SortOrder = 2
        };

        var familyRoom = new RoomType
        {
            Id = Guid.NewGuid(),
            Name = "Family Room",
            Slug = "family-room",
            Description = "A generously sized room with two double beds designed for families with up to 4 adults. Features a spacious bathroom, seating area, children-friendly setup, and all modern comforts.",
            PricePerNight = 3500,
            MaxGuests = 4,
            ImageUrls = ["/images/family-room.jpg"],
            Amenities = ["Two double beds", "Spacious bathroom", "Air conditioning", "Flat-screen TV", "Seating area", "Free Wi-Fi", "Mini fridge", "Breakfast included"],
            SortOrder = 3
        };

        var dormitory = new RoomType
        {
            Id = Guid.NewGuid(),
            Name = "Dormitory Room",
            Slug = "dormitory",
            Description = "A shared dormitory with 8 bunk beds — ideal for group travellers, backpackers, or budget-conscious guests. Features secure lockers, shared bathrooms, a common lounge area, and free Wi-Fi.",
            PricePerNight = 5500,
            MaxGuests = 8,
            ImageUrls = ["/images/dormitory-room.jpg"],
            Amenities = ["8 bunk beds", "Secure lockers", "Shared bathrooms", "Common lounge", "Air conditioning", "Free Wi-Fi", "Reading lights"],
            SortOrder = 4
        };

        db.RoomTypes.AddRange(doubleRoom, singleRoom, familyRoom, dormitory);
        await db.SaveChangesAsync();

        // 21 double rooms
        var doubleRooms = Enumerable.Range(1, 21).Select(i => new Room
        {
            RoomTypeId  = doubleRoom.Id,
            RoomName    = $"Double {i:D2}",
            RoomNumber  = 100 + i,
            ImageUrl    = "/images/double-bed-room.jpg",
            Description = $"Double Bed Room {100 + i} — comfortable stay for up to 2 guests."
        });

        // 12 single rooms
        var singleRooms = Enumerable.Range(1, 12).Select(i => new Room
        {
            RoomTypeId  = singleRoom.Id,
            RoomName    = $"Single {i:D2}",
            RoomNumber  = 200 + i,
            ImageUrl    = "/images/single-bed-room.jpg",
            Description = $"Single Bed Room {200 + i} — cosy room for solo travellers."
        });

        // 5 family rooms
        var familyRooms = Enumerable.Range(1, 5).Select(i => new Room
        {
            RoomTypeId  = familyRoom.Id,
            RoomName    = $"Family {i:D2}",
            RoomNumber  = 300 + i,
            ImageUrl    = "/images/family-room.jpg",
            Description = $"Family Room {300 + i} — spacious room for up to 4 adults."
        });

        // 1 dormitory
        Room[] dormRooms = [new Room
        {
            RoomTypeId  = dormitory.Id,
            RoomName    = "Dormitory 01",
            RoomNumber  = 401,
            ImageUrl    = "/images/dormitory-room.jpg",
            Description = "Shared dormitory with 8 bunk beds for group stays."
        }];

        db.Rooms.AddRange(doubleRooms);
        db.Rooms.AddRange(singleRooms);
        db.Rooms.AddRange(familyRooms);
        db.Rooms.AddRange(dormRooms);
        await db.SaveChangesAsync();

        logger.LogInformation("Seeded 4 room types: 21 double, 12 single, 5 family, 1 dormitory.");
    }
}
