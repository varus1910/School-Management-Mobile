namespace School_Management.API.Models.DTO
{
    public class LeaveRequestFilterRequest : BaseRequestSecond
    {
        // Chờ duyệt / Đã duyệt / Từ chối / Đã hủy. Bỏ trống để lấy tất cả
        public string? Status { get; set; }

        // Phụ huynh lọc theo một người con
        public Guid? StudentId { get; set; }
    }
}
