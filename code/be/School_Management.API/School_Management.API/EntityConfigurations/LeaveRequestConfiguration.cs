using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using School_Management.API.Models.Domain;

namespace School_Management.API.EntityConfigurations
{
    public class LeaveRequestConfiguration : IEntityTypeConfiguration<LeaveRequest>
    {
        public void Configure(EntityTypeBuilder<LeaveRequest> builder)
        {
            builder.Property(x => x.Reason).IsRequired().HasMaxLength(500);
            builder.Property(x => x.Status).IsRequired().HasMaxLength(30);
            builder.Property(x => x.ReviewNote).HasMaxLength(300);
            builder.Property(x => x.ImageUrl).HasMaxLength(500);
            builder.Property(x => x.ImagePublicId).HasMaxLength(200);
            builder.Property(x => x.FromDate).IsRequired();
            builder.Property(x => x.ToDate).IsRequired();
            builder.Property(x => x.CreatedAt).IsRequired();

            // Giáo viên xem danh sách theo lớp + trạng thái, phụ huynh xem theo học sinh
            builder.HasIndex(x => new { x.ClassYearId, x.Status });
            builder.HasIndex(x => new { x.StudentId, x.FromDate });

            builder.ToTable(x =>
            {
                x.HasCheckConstraint("CK_LeaveRequest_Dates", "\"ToDate\" >= \"FromDate\"");
                x.HasCheckConstraint("CK_LeaveRequest_Status", "\"Status\" IN ('Chờ duyệt', 'Đã duyệt', 'Từ chối', 'Đã hủy')");
            });
        }
    }
}
