using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using School_Management.API.CustomActionFilter;
using School_Management.API.Exceptions;
using School_Management.API.Models.DTO;
using School_Management.API.Services;
using System.Security.Claims;

namespace School_Management.API.Controllers
{
    [Route("api/uploads")]
    [ApiController]
    [Authorize]
    public class UploadsController : ControllerBase
    {
        private readonly IUploadService uploadService;

        public UploadsController(IUploadService uploadService)
        {
            this.uploadService = uploadService;
        }

        [HttpPost]
        [Route("signature")]
        [ValidateModel]
        public IActionResult CreateSignature([FromBody] UploadSignatureRequest request)
        {
            if (!TryGetUserId(out var userId)) return InvalidSession();
            if (!Enum.TryParse<UploadPurpose>(request.Purpose, true, out var purpose) || !Enum.IsDefined(purpose))
                throw new BadRequestException("Loại file không hợp lệ");

            // Mỗi loại file chỉ dành cho đúng role dùng nó, ảnh đại diện thì ai cũng được
            var allowed = purpose switch
            {
                UploadPurpose.Submission => User.IsInRole("Student"),
                UploadPurpose.Assignment => User.IsInRole("Teacher"),
                UploadPurpose.Leave => User.IsInRole("Parent"),
                _ => true
            };
            if (!allowed) throw new ForbiddenException("Bạn không được tải loại file này");

            var result = uploadService.CreateSignature(purpose, userId, request.FileName!);
            return Ok(new { success = true, data = result });
        }

        [HttpDelete]
        public async Task<IActionResult> DiscardFile([FromQuery] string publicId)
        {
            if (!TryGetUserId(out var userId)) return InvalidSession();

            await uploadService.DiscardFile(userId, publicId);
            return Ok(new { success = true });
        }

        private bool TryGetUserId(out Guid userId)
        {
            return Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId);
        }

        private IActionResult InvalidSession()
        {
            return Unauthorized(new
            {
                success = false,
                message = "Phiên đăng nhập không hợp lệ hoặc đã hết hạn"
            });
        }
    }
}
