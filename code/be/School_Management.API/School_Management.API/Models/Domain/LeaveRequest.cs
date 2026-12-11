using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace School_Management.API.Models.Domain
{
    // Trạng thái của đơn xin nghỉ phép
    public static class LeaveRequestStatus
    {
        public const string Pending = "Chờ duyệt";
        public const string Approved = "Đã duyệt";
        public const string Rejected = "Từ chối";
        public const string Cancelled = "Đã hủy";
    }

    public class LeaveRequest
    {
        [Key]
        public Guid Id { get; set; }

        //FK
        public Guid StudentId { get; set; }
        public Guid ParentId { get; set; }
        // Lớp của học sinh trong năm học của đơn, dùng để biết giáo viên chủ nhiệm nào được duyệt
        public Guid ClassYearId { get; set; }
        public Guid? ReviewedByTeacherId { get; set; }

        public DateOnly FromDate { get; set; }
        public DateOnly ToDate { get; set; }
        public string Reason { get; set; } = string.Empty;
        public string? ImageUrl { get; set; }
        public string? ImagePublicId { get; set; }
        public string Status { get; set; } = LeaveRequestStatus.Pending;
        public string? ReviewNote { get; set; }
        public DateTimeOffset? ReviewedAt { get; set; }
        public DateTimeOffset CreatedAt { get; set; }

        //Navigation properties
        [ForeignKey("StudentId")]
        public Student? Student { get; set; }

        [ForeignKey("ParentId")]
        public Parent? Parent { get; set; }

        [ForeignKey("ClassYearId")]
        public ClassYear? ClassYear { get; set; }

        [ForeignKey("ReviewedByTeacherId")]
        public Teacher? ReviewedByTeacher { get; set; }
    }
}
