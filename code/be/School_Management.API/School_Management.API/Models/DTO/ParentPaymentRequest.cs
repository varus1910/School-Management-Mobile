using System.ComponentModel.DataAnnotations;

namespace School_Management.API.Models.DTO
{
    public class ParentPaymentRequest
    {
        [Required(ErrorMessage = "Khoản học phí là bắt buộc")]
        public Guid? FeeDetailId { get; set; }
    }
}
