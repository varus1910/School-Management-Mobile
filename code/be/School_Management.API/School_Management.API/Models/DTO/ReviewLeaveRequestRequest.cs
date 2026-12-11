using System.ComponentModel.DataAnnotations;

namespace School_Management.API.Models.DTO
{
    public class ReviewLeaveRequestRequest
    {
        [Required(ErrorMessage = "Cần chọn duyệt hoặc từ chối")]
        public bool? Approve { get; set; }

        [MaxLength(300, ErrorMessage = "Ghi chú không được quá 300 kí tự")]
        public string? Note { get; set; }
    }
}
