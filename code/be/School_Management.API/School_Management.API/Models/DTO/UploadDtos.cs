using System.ComponentModel.DataAnnotations;

namespace School_Management.API.Models.DTO
{
    public class UploadSignatureRequest
    {
        // submission | assignment | avatar | leave
        [Required(ErrorMessage = "Loại file là bắt buộc")]
        public string? Purpose { get; set; }

        [Required(ErrorMessage = "Tên file là bắt buộc")]
        [MaxLength(255, ErrorMessage = "Tên file quá dài")]
        public string? FileName { get; set; }
    }

    // Thông tin để app tải file thẳng lên Cloudinary. Không chứa ApiSecret.
    public class UploadSignatureResponse
    {
        public string UploadUrl { get; set; } = string.Empty;
        public string PublicId { get; set; } = string.Empty;

        // Các trường app phải gửi kèm file, giữ nguyên tên
        public Dictionary<string, string> Fields { get; set; } = new();
    }

    // File đã nằm trên Cloudinary, do server tự tra lại
    public class UploadedFileInfo
    {
        public string Url { get; set; } = string.Empty;
        public string PublicId { get; set; } = string.Empty;
    }

    public class SubmissionUploadedRequest
    {
        [Required(ErrorMessage = "Mã bài tập là bắt buộc")]
        public Guid AssignmentId { get; set; }

        [Required(ErrorMessage = "Tiêu đề file bài nộp là bắt buộc")]
        [MaxLength(255, ErrorMessage = "Tiêu đề quá dài")]
        public string FileTitle { get; set; } = string.Empty;

        [Required(ErrorMessage = "Chưa tải file lên")]
        public string PublicId { get; set; } = string.Empty;
    }
}
