using System.ComponentModel.DataAnnotations;

namespace School_Management.API.Models.DTO
{
    public class CreateLeaveRequestRequest
    {
        [Required(ErrorMessage = "Học sinh là bắt buộc")]
        public Guid? StudentId { get; set; }

        [Required(ErrorMessage = "Ngày bắt đầu nghỉ là bắt buộc")]
        public DateOnly? FromDate { get; set; }

        [Required(ErrorMessage = "Ngày kết thúc nghỉ là bắt buộc")]
        public DateOnly? ToDate { get; set; }

        [Required(ErrorMessage = "Lý do xin nghỉ là bắt buộc")]
        [MaxLength(500, ErrorMessage = "Lý do không được quá 500 kí tự")]
        [RegularExpression(@"^(?!\s*$).+", ErrorMessage = "Lý do không được để trống")]
        public string? Reason { get; set; }

        // Ảnh giấy khám bệnh hoặc giấy tờ liên quan (không bắt buộc)
        public IFormFile? Image { get; set; }
        // Mã file app đã tải thẳng lên Cloudinary (thay cho việc gửi file qua server)
        public string? UploadedPublicId { get; set; }
    }
}
