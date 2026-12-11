using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using School_Management.API.CustomActionFilter;
using School_Management.API.Models.DTO;
using School_Management.API.Services;
using System.Security.Claims;

namespace School_Management.API.Controllers
{
    [Route("api/leave-requests")]
    [ApiController]
    public class LeaveRequestsController : ControllerBase
    {
        private readonly ILeaveRequestService leaveRequestService;

        public LeaveRequestsController(ILeaveRequestService leaveRequestService)
        {
            this.leaveRequestService = leaveRequestService;
        }

        // ---------------- Phụ huynh ----------------

        [HttpPost]
        [ValidateModel]
        [Authorize(Roles = "Parent")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> CreateLeaveRequest([FromForm] CreateLeaveRequestRequest request)
        {
            if (!TryGetUserId(out var userId)) return InvalidSession();

            var result = await leaveRequestService.CreateLeaveRequest(userId, request);
            return StatusCode(201, new
            {
                success = true,
                message = "Đã gửi đơn xin nghỉ phép",
                data = result
            });
        }

        [HttpGet]
        [Route("my")]
        [ValidateModel]
        [Authorize(Roles = "Parent")]
        public async Task<IActionResult> GetMyLeaveRequests([FromQuery] LeaveRequestFilterRequest request)
        {
            if (!TryGetUserId(out var userId)) return InvalidSession();
            if (request.PageNumber <= 0) request.PageNumber = 1;
            if (request.PageSize <= 0) request.PageSize = 10;

            var result = await leaveRequestService.GetMyLeaveRequests(userId, request);
            return Ok(result);
        }

        [HttpPatch]
        [Route("{leaveRequestId:guid}/cancel")]
        [Authorize(Roles = "Parent")]
        public async Task<IActionResult> CancelLeaveRequest([FromRoute] Guid leaveRequestId)
        {
            if (!TryGetUserId(out var userId)) return InvalidSession();

            var result = await leaveRequestService.CancelLeaveRequest(userId, leaveRequestId);
            return Ok(result);
        }

        // ---------------- Giáo viên chủ nhiệm ----------------

        [HttpGet]
        [Route("homeroom")]
        [ValidateModel]
        [Authorize(Roles = "Teacher")]
        public async Task<IActionResult> GetHomeroomLeaveRequests([FromQuery] LeaveRequestFilterRequest request)
        {
            if (!TryGetUserId(out var userId)) return InvalidSession();
            if (request.PageNumber <= 0) request.PageNumber = 1;
            if (request.PageSize <= 0) request.PageSize = 10;

            var result = await leaveRequestService.GetHomeroomLeaveRequests(userId, request);
            return Ok(result);
        }

        [HttpPatch]
        [Route("{leaveRequestId:guid}/review")]
        [ValidateModel]
        [Authorize(Roles = "Teacher")]
        public async Task<IActionResult> ReviewLeaveRequest([FromRoute] Guid leaveRequestId, [FromBody] ReviewLeaveRequestRequest request)
        {
            if (!TryGetUserId(out var userId)) return InvalidSession();

            var result = await leaveRequestService.ReviewLeaveRequest(userId, leaveRequestId, request);
            return Ok(result);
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
