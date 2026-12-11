using School_Management.API.Models.DTO;

namespace School_Management.API.Services
{
    public interface ILeaveRequestService
    {
        // Phụ huynh
        public Task<LeaveRequestResponse> CreateLeaveRequest(Guid parentUserId, CreateLeaveRequestRequest request);
        public Task<PagedResponse<LeaveRequestResponse>> GetMyLeaveRequests(Guid parentUserId, LeaveRequestFilterRequest request);
        public Task<LeaveRequestResponse> CancelLeaveRequest(Guid parentUserId, Guid leaveRequestId);

        // Giáo viên chủ nhiệm
        public Task<PagedResponse<LeaveRequestResponse>> GetHomeroomLeaveRequests(Guid teacherUserId, LeaveRequestFilterRequest request);
        public Task<LeaveRequestResponse> ReviewLeaveRequest(Guid teacherUserId, Guid leaveRequestId, ReviewLeaveRequestRequest request);
    }
}
