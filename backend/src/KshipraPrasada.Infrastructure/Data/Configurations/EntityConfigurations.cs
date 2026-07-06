using KshipraPrasada.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace KshipraPrasada.Infrastructure.Data.Configurations;

public class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> b)
    {
        b.HasKey(u => u.Id);
        b.Property(u => u.Email).HasMaxLength(255).IsRequired();
        b.HasIndex(u => u.Email).IsUnique();
        b.Property(u => u.Username).HasMaxLength(100).IsRequired();
        b.HasIndex(u => u.Username).IsUnique();
        b.Property(u => u.PasswordHash).HasMaxLength(255).IsRequired();
        b.Property(u => u.FullName).HasMaxLength(200).IsRequired();
        b.Property(u => u.Phone).HasMaxLength(20);
        b.Property(u => u.Role).HasConversion<string>().HasMaxLength(20);
        b.Property(u => u.RefreshToken).HasMaxLength(500);
        b.HasOne(u => u.Cart).WithOne(c => c.User).HasForeignKey<Cart>(c => c.UserId);
    }
}

public class RoomTypeConfiguration : IEntityTypeConfiguration<RoomType>
{
    public void Configure(EntityTypeBuilder<RoomType> b)
    {
        b.HasKey(s => s.Id);
        b.Property(s => s.Name).HasMaxLength(100).IsRequired();
        b.Property(s => s.Slug).HasMaxLength(50).IsRequired();
        b.HasIndex(s => s.Slug).IsUnique();
        b.Property(s => s.PricePerNight).HasPrecision(10, 2).IsRequired();
        b.Property(s => s.ImageUrls).HasColumnType("text[]");
        b.Property(s => s.Amenities).HasColumnType("text[]");
        b.HasMany(s => s.Rooms).WithOne(u => u.RoomType).HasForeignKey(u => u.RoomTypeId);
    }
}

public class BookingConfiguration : IEntityTypeConfiguration<Booking>
{
    public void Configure(EntityTypeBuilder<Booking> b)
    {
        b.HasKey(bk => bk.Id);
        b.Property(bk => bk.BookingNumber).HasMaxLength(20).IsRequired();
        b.HasIndex(bk => bk.BookingNumber).IsUnique();
        b.Property(bk => bk.Status).HasConversion<string>().HasMaxLength(30);
        b.Property(bk => bk.TotalAmount).HasPrecision(10, 2);
        b.Property(bk => bk.TaxAmount).HasPrecision(10, 2);
        b.Property(bk => bk.FinalAmount).HasPrecision(10, 2);
        b.HasOne(bk => bk.User).WithMany(u => u.Bookings).HasForeignKey(bk => bk.UserId).OnDelete(DeleteBehavior.Restrict);
        b.HasMany(bk => bk.Items).WithOne(i => i.Booking).HasForeignKey(i => i.BookingId).OnDelete(DeleteBehavior.Cascade);
        b.HasMany(bk => bk.Payments).WithOne(p => p.Booking).HasForeignKey(p => p.BookingId);
        b.HasMany(bk => bk.History).WithOne(h => h.Booking).HasForeignKey(h => h.BookingId);
        b.HasIndex(bk => bk.UserId);
        b.HasIndex(bk => bk.Status);
    }
}

public class BookingItemConfiguration : IEntityTypeConfiguration<BookingItem>
{
    public void Configure(EntityTypeBuilder<BookingItem> b)
    {
        b.HasKey(i => i.Id);
        b.Property(i => i.PricePerNight).HasPrecision(10, 2);
        b.Property(i => i.TotalAmount).HasPrecision(10, 2);
        b.HasOne(i => i.Room).WithMany(u => u.BookingItems).HasForeignKey(i => i.RoomId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(i => i.RoomType).WithMany().HasForeignKey(i => i.RoomTypeId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class PaymentConfiguration : IEntityTypeConfiguration<Payment>
{
    public void Configure(EntityTypeBuilder<Payment> b)
    {
        b.HasKey(p => p.Id);
        b.Property(p => p.Status).HasConversion<string>().HasMaxLength(30);
        b.Property(p => p.RazorpayOrderId).HasMaxLength(100);
        b.Property(p => p.RazorpayPaymentId).HasMaxLength(100);
        b.Property(p => p.RazorpaySignature).HasMaxLength(512);
        b.Property(p => p.PaymentMethod).HasMaxLength(50);
        b.Property(p => p.Currency).HasMaxLength(5);
        b.Property(p => p.GatewayResponse).HasColumnType("jsonb");
        b.HasMany(p => p.Refunds).WithOne(r => r.Payment).HasForeignKey(r => r.PaymentId);
    }
}

public class RefundConfiguration : IEntityTypeConfiguration<Refund>
{
    public void Configure(EntityTypeBuilder<Refund> b)
    {
        b.HasKey(r => r.Id);
        b.Property(r => r.Status).HasConversion<string>().HasMaxLength(30);
        b.Property(r => r.RazorpayRefundId).HasMaxLength(100);
        b.HasOne(r => r.Booking).WithMany().HasForeignKey(r => r.BookingId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class BookingHistoryConfiguration : IEntityTypeConfiguration<BookingHistory>
{
    public void Configure(EntityTypeBuilder<BookingHistory> b)
    {
        b.HasKey(h => h.Id);
        b.Property(h => h.FromStatus).HasConversion<string>().HasMaxLength(30);
        b.Property(h => h.ToStatus).HasConversion<string>().HasMaxLength(30);
        b.HasIndex(h => h.BookingId);
    }
}

public class CartConfiguration : IEntityTypeConfiguration<Cart>
{
    public void Configure(EntityTypeBuilder<Cart> b)
    {
        b.HasKey(c => c.Id);
        b.HasIndex(c => c.UserId).IsUnique();
        b.HasMany(c => c.Items).WithOne(i => i.Cart).HasForeignKey(i => i.CartId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class CartItemConfiguration : IEntityTypeConfiguration<CartItem>
{
    public void Configure(EntityTypeBuilder<CartItem> b)
    {
        b.HasKey(i => i.Id);
        b.Property(i => i.PricePerNight).HasPrecision(10, 2);
        b.Property(i => i.TotalAmount).HasPrecision(10, 2);
        b.HasOne(i => i.RoomType).WithMany().HasForeignKey(i => i.RoomTypeId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class RoomReviewConfiguration : IEntityTypeConfiguration<RoomReview>
{
    public void Configure(EntityTypeBuilder<RoomReview> b)
    {
        b.HasKey(r => r.Id);
        b.HasOne(r => r.User).WithMany(u => u.Reviews).HasForeignKey(r => r.UserId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(r => r.RoomType).WithMany(s => s.Reviews).HasForeignKey(r => r.RoomTypeId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(r => r.Booking).WithMany().HasForeignKey(r => r.BookingId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class WishlistItemConfiguration : IEntityTypeConfiguration<WishlistItem>
{
    public void Configure(EntityTypeBuilder<WishlistItem> b)
    {
        b.HasKey(w => w.Id);
        b.HasIndex(w => new { w.UserId, w.RoomTypeId }).IsUnique();
        b.HasOne(w => w.User).WithMany(u => u.Wishlist).HasForeignKey(w => w.UserId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(w => w.RoomType).WithMany(s => s.WishlistedBy).HasForeignKey(w => w.RoomTypeId).OnDelete(DeleteBehavior.Cascade);
    }
}
