using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using School_Management.API.Exceptions;
using School_Management.API.Models.Domain;
using School_Management.API.Models.DTO;
using School_Management.API.Repositories;

namespace School_Management.API.Services
{
    public class LeaveRequestService : ILeaveRequestService
    {
        private const long MaxImageSize = 5 * 1024 * 1024; // 5MB

        private readonly ILeaveRequestRepository leaveRequestRepository;
        private readonly INotificationService notificationService;
        private readonly Cloudinary cloudinary;
        private readonly ILogger<LeaveRequestService> logger;

        private readonly IUploadService uploadService;

        public LeaveRequestService(ILeaveRequestRepository leaveRequestRepository, INotificationService notificationService, Cloudinary cloudinary, ILogger<LeaveRequestService> logger, IUploadService uploadService)
        {
            this.uploadService = uploadService;
            this.leaveRequestRepository = leaveRequestRepository;
            this.notificationService = notificationService;
            this.cloudinary = cloudinary;
            this.logger = logger;
        }

        public async Task<LeaveRequestResponse> CreateLeaveRequest(Guid parentUserId, CreateLeaveRequestRequest request)
        {
            string? imageUrl = null;
            string? imagePublicId = null;

            if (request.Image != null && request.Image.Length > 0)
            {
                if (request.Image.Length > MaxImageSize)
                    throw new BadRequestException("Ảnh không được quá 5MB");
                if (string.IsNullOrEmpty(request.Image.ContentType) || !request.Image.ContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase))
                    throw new BadRequestException("Chỉ chấp nhận file ảnh");

                using var stream = request.Image.OpenReadStream();
                var uploadParams = new ImageUploadParams
                {
                    File = new FileDescription(request.Image.FileName, stream),
                    Folder = "leave-requests",
                    PublicId = Guid.NewGuid().ToString(),
                    // Giữ ảnh giấy tờ đủ rõ nhưng không quá lớn
                    Transformation = new Transformation().Width(1600).Crop("limit")
                };

                var uploadResult = await cloudinary.UploadAsync(uploadParams);
                if (uploadResult.Error != null)
                    throw new Exception("Lỗi khi upload ảnh lên Cloudinary");

                imageUrl = uploadResult.SecureUrl.ToString();
                imagePublicId = uploadResult.PublicId;
            }

            if (!string.IsNullOrEmpty(request.UploadedPublicId))
            {
                var uploaded = await uploadService.TakeFile(UploadPurpose.Leave, parentUserId, request.UploadedPublicId);
                imageUrl = uploaded.Url;
                imagePublicId = uploaded.PublicId;
            }

            var (result, message) = await leaveRequestRepository.CreateLeaveRequest(parentUserId, request, imageUrl, imagePublicId);

            // Đơn không được tạo thì xóa ảnh vừa upload để không để rác trên Cloudinary
            if (message != "SUCCESS" && imagePublicId != null)
            {
                try
                {
                    await cloudinary.DestroyAsync(new DeletionParams(imagePublicId) { ResourceType = ResourceType.Image });
                }
                catch (Exception ex)
                {
                    logger.LogError(ex, "Không thể xóa ảnh đơn nghỉ phép bị hủy");
                }
            }

            var response = message switch
            {
                "NOT_FOUND_PARENT" => throw new NotFoundException("Bạn không phải là phụ huynh"),
                "FORBIDDEN_NOT_CHILD" => throw new ForbiddenException("Bạn không có quyền xin nghỉ cho học sinh này"),
                "INVALID_DATE_RANGE" => throw new BadRequestException("Ngày kết thúc phải sau hoặc bằng ngày bắt đầu"),
                "TOO_LONG" => throw new BadRequestException("Đơn nghỉ không được dài quá 30 ngày"),
                "PAST_DATE" => throw new BadRequestException("Không thể xin nghỉ cho ngày đã qua quá 7 ngày"),
                "NOT_FOUND_CLASS" => throw new NotFoundException("Học sinh chưa có lớp học nên chưa thể gửi đơn"),
                "NO_HOMEROOM_TEACHER" => throw new BadRequestException("Lớp của học sinh chưa có giáo viên chủ nhiệm để duyệt đơn"),
                "CONFLICT_OVERLAP" => throw new ConflictException("Đã có đơn xin nghỉ trùng với khoảng ngày này"),
                "SUCCESS" => result!,
                _ => throw new Exception("Lỗi không xác định")
            };

            // Báo cho giáo viên chủ nhiệm (không ảnh hưởng việc tạo đơn nếu thông báo lỗi)
            try
            {
                var teacherUserId = await leaveRequestRepository.GetHomeroomTeacherUserId(response.Id);
                if (teacherUserId.HasValue)
                {
                    await notificationService.CreateNotification(new CreateNotificationRequest
                    {
                        Title = "Đơn xin nghỉ phép mới",
                        Content = $"Phụ huynh {response.ParentName} xin cho {response.StudentName} nghỉ {FormatRange(response)}",
                        Type = "Đơn nghỉ phép",
                        UserId = new List<Guid> { teacherUserId.Value }
                    });
                }
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Push notification for leave request failed");
            }

            return response;
        }

        public async Task<PagedResponse<LeaveRequestResponse>> GetMyLeaveRequests(Guid parentUserId, LeaveRequestFilterRequest request)
        {
            return await leaveRequestRepository.GetMyLeaveRequests(parentUserId, request);
        }

        public async Task<LeaveRequestResponse> CancelLeaveRequest(Guid parentUserId, Guid leaveRequestId)
        {
            var (result, message) = await leaveRequestRepository.CancelLeaveRequest(parentUserId, leaveRequestId);
            return message switch
            {
                "NOT_FOUND_REQUEST" => throw new NotFoundException("Không tìm thấy đơn xin nghỉ này"),
                "INVALID_STATUS" => throw new ConflictException("Chỉ có thể hủy đơn đang chờ duyệt"),
                "SUCCESS" => result!,
                _ => throw new Exception("Lỗi không xác định")
            };
        }

        public async Task<PagedResponse<LeaveRequestResponse>> GetHomeroomLeaveRequests(Guid teacherUserId, LeaveRequestFilterRequest request)
        {
            var (result, message) = await leaveRequestRepository.GetHomeroomLeaveRequests(teacherUserId, request);
            return message switch
            {
                "NOT_FOUND_TEACHER" => throw new NotFoundException("Bạn không phải là giáo viên"),
                "SUCCESS" => result!,
                _ => throw new Exception("Lỗi không xác định")
            };
        }

        public async Task<LeaveRequestResponse> ReviewLeaveRequest(Guid teacherUserId, Guid leaveRequestId, ReviewLeaveRequestRequest request)
        {
            var (result, message) = await leaveRequestRepository.ReviewLeaveRequest(teacherUserId, leaveRequestId, request);
            var response = message switch
            {
                "NOT_FOUND_TEACHER" => throw new NotFoundException("Bạn không phải là giáo viên"),
                "NOT_FOUND_REQUEST" => throw new NotFoundException("Không tìm thấy đơn xin nghỉ này"),
                "FORBIDDEN_NOT_HOMEROOM" => throw new ForbiddenException("Chỉ giáo viên chủ nhiệm của lớp mới được duyệt đơn này"),
                "INVALID_STATUS" => throw new ConflictException("Đơn này đã được xử lý hoặc đã bị hủy"),
                "SUCCESS" => result!,
                _ => throw new Exception("Lỗi không xác định")
            };

            // Báo kết quả cho phụ huynh đã gửi đơn
            try
            {
                var approved = response.Status == LeaveRequestStatus.Approved;
                var note = string.IsNullOrWhiteSpace(response.ReviewNote) ? "" : $". Ghi chú: {response.ReviewNote}";
                await notificationService.CreateNotification(new CreateNotificationRequest
                {
                    Title = approved ? "Đơn nghỉ phép đã được duyệt" : "Đơn nghỉ phép bị từ chối",
                    Content = $"Đơn xin nghỉ của {response.StudentName} ({FormatRange(response)}) {(approved ? "đã được duyệt" : "bị từ chối")}{note}",
                    Type = "Đơn nghỉ phép",
                    UserId = new List<Guid> { response.ParentUserId }
                });
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Push notification for leave request review failed");
            }

            return response;
        }

        private static string FormatRange(LeaveRequestResponse r)
        {
            return r.FromDate == r.ToDate
                ? $"ngày {r.FromDate:dd/MM/yyyy}"
                : $"từ {r.FromDate:dd/MM/yyyy} đến {r.ToDate:dd/MM/yyyy}";
        }
    }
}
