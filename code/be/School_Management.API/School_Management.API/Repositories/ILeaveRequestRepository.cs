using School_Management.API.Models.DTO;

namespace School_Management.API.Repositories
{
    public interface ILeaveRequestRepository
    {
        // Phụ huynh
        public Task<(LeaveRequestResponse? data, string message)> CreateLeaveRequest(Guid parentUserId, CreateLeaveRequestRequest request, string? imageUrl, string? imagePublicId);
        public Task<PagedResponse<LeaveRequestResponse>> GetMyLeaveRequests(Guid parentUserId, LeaveRequestFilterRequest request);
        public Task<(LeaveRequestResponse? data, string message)> CancelLeaveRequest(Guid parentUserId, Guid leaveRequestId);

        // Giáo viên chủ nhiệm
        public Task<(PagedResponse<LeaveRequestResponse>? data, string message)> GetHomeroomLeaveRequests(Guid teacherUserId, LeaveRequestFilterRequest request);
        public Task<(LeaveRequestResponse? data, string message)> ReviewLeaveRequest(Guid teacherUserId, Guid leaveRequestId, ReviewLeaveRequestRequest request);

        // Dùng để gửi thông báo cho giáo viên chủ nhiệm
        public Task<Guid?> GetHomeroomTeacherUserId(Guid leaveRequestId);
    }
}
