using System.ComponentModel.DataAnnotations;

namespace School_Management.API.Models.DTO
{
    public class UpdateGroupRequest
    {
        public string? ConversationName { get; set; }
        public IFormFile? Avatar { get; set; }
        // Mã file app đã tải thẳng lên Cloudinary (thay cho việc gửi file qua server)
        public string? UploadedPublicId { get; set; }
    }
}
