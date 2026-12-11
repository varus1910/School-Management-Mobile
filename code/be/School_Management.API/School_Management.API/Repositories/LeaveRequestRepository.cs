using Microsoft.EntityFrameworkCore;
using School_Management.API.Data;
using School_Management.API.Models.Domain;
using School_Management.API.Models.DTO;
using System.Linq.Expressions;

namespace School_Management.API.Repositories
{
    public class LeaveRequestRepository : ILeaveRequestRepository
    {
        // Giới hạn hợp lý cho một đơn nghỉ phép
        private const int MaxLeaveDays = 30;
        private const int MaxBackdateDays = 7;

        private readonly ApplicationDbContext context;

        public LeaveRequestRepository(ApplicationDbContext context)
        {
            this.context = context;
        }

        private static readonly Expression<Func<LeaveRequest, LeaveRequestResponse>> ToResponse = x => new LeaveRequestResponse
        {
            Id = x.Id,
            StudentId = x.StudentId,
            StudentName = x.Student!.User!.FullName,
            ClassName = x.ClassYear!.ClassName,
            ParentUserId = x.Parent!.UserId,
            ParentName = x.Parent.User!.FullName,
            FromDate = x.FromDate,
            ToDate = x.ToDate,
            Reason = x.Reason,
            ImageUrl = x.ImageUrl,
            Status = x.Status,
            ReviewNote = x.ReviewNote,
            ReviewedByName = x.ReviewedByTeacher != null ? x.ReviewedByTeacher.User!.FullName : null,
            ReviewedAt = x.ReviewedAt,
            CreatedAt = x.CreatedAt
        };

        private async Task<LeaveRequestResponse> GetResponseById(Guid id)
        {
            return await context.LeaveRequest.AsNoTracking()
                                .Where(x => x.Id == id)
                                .Select(ToResponse)
                                .FirstAsync();
        }

        public async Task<(LeaveRequestResponse? data, string message)> CreateLeaveRequest(Guid parentUserId, CreateLeaveRequestRequest request, string? imageUrl, string? imagePublicId)
        {
            var parentId = await context.Parent.AsNoTracking()
                                        .Where(x => x.UserId == parentUserId)
                                        .Select(x => (Guid?)x.Id)
                                        .FirstOrDefaultAsync();
            if (parentId == null) return (null, "NOT_FOUND_PARENT");

            var studentId = request.StudentId!.Value;
            var fromDate = request.FromDate!.Value;
            var toDate = request.ToDate!.Value;

            // Chỉ phụ huynh của học sinh mới được làm đơn cho học sinh đó
            var isChild = await context.ParentStudent.AsNoTracking()
                                       .AnyAsync(x => x.ParentId == parentId && x.StudentId == studentId);
            if (!isChild) return (null, "FORBIDDEN_NOT_CHILD");

            if (toDate < fromDate) return (null, "INVALID_DATE_RANGE");
            if (toDate.DayNumber - fromDate.DayNumber + 1 > MaxLeaveDays) return (null, "TOO_LONG");

            var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(7)); // giờ Việt Nam
            if (fromDate < today.AddDays(-MaxBackdateDays)) return (null, "PAST_DATE");

            // Lớp gần nhất của học sinh quyết định giáo viên chủ nhiệm nhận đơn
            var classInfo = await context.StudentClassYear.AsNoTracking()
                                         .Where(x => x.StudentId == studentId)
                                         .OrderByDescending(x => x.SchoolYear)
                                         .Select(x => new { x.ClassYearId, x.ClassYear!.HomeRoomId })
                                         .FirstOrDefaultAsync();
            if (classInfo == null) return (null, "NOT_FOUND_CLASS");
            if (classInfo.HomeRoomId == null) return (null, "NO_HOMEROOM_TEACHER");

            // Không cho gửi đơn trùng ngày với đơn đang chờ hoặc đã duyệt
            var isOverlapped = await context.LeaveRequest.AsNoTracking()
                                            .AnyAsync(x => x.StudentId == studentId
                                                        && (x.Status == LeaveRequestStatus.Pending || x.Status == LeaveRequestStatus.Approved)
                                                        && x.FromDate <= toDate
                                                        && x.ToDate >= fromDate);
            if (isOverlapped) return (null, "CONFLICT_OVERLAP");

            var entity = new LeaveRequest
            {
                Id = Guid.NewGuid(),
                StudentId = studentId,
                ParentId = parentId.Value,
                ClassYearId = classInfo.ClassYearId,
                FromDate = fromDate,
                ToDate = toDate,
                Reason = request.Reason!.Trim(),
                ImageUrl = imageUrl,
                ImagePublicId = imagePublicId,
                Status = LeaveRequestStatus.Pending,
                CreatedAt = DateTimeOffset.UtcNow
            };

            context.LeaveRequest.Add(entity);
            await context.SaveChangesAsync();

            return (await GetResponseById(entity.Id), "SUCCESS");
        }

        public async Task<PagedResponse<LeaveRequestResponse>> GetMyLeaveRequests(Guid parentUserId, LeaveRequestFilterRequest request)
        {
            var query = context.LeaveRequest.AsNoTracking()
                               .Where(x => x.Parent!.UserId == parentUserId);

            if (request.StudentId.HasValue)
                query = query.Where(x => x.StudentId == request.StudentId.Value);

            if (!string.IsNullOrWhiteSpace(request.Status))
            {
                var status = request.Status.Trim();
                query = query.Where(x => x.Status == status);
            }

            var totalCount = await query.CountAsync();
            var items = await query.OrderByDescending(x => x.CreatedAt)
                                   .Skip((request.PageNumber - 1) * request.PageSize)
                                   .Take(request.PageSize)
                                   .Select(ToResponse)
                                   .ToListAsync();

            return new PagedResponse<LeaveRequestResponse>
            {
                Items = items,
                PageNumber = request.PageNumber,
                PageSize = request.PageSize,
                TotalCount = totalCount
            };
        }

        public async Task<(LeaveRequestResponse? data, string message)> CancelLeaveRequest(Guid parentUserId, Guid leaveRequestId)
        {
            var entity = await context.LeaveRequest
                                      .FirstOrDefaultAsync(x => x.Id == leaveRequestId && x.Parent!.UserId == parentUserId);
            if (entity == null) return (null, "NOT_FOUND_REQUEST");
            if (entity.Status != LeaveRequestStatus.Pending) return (null, "INVALID_STATUS");

            entity.Status = LeaveRequestStatus.Cancelled;
            await context.SaveChangesAsync();

            return (await GetResponseById(entity.Id), "SUCCESS");
        }

        public async Task<Guid?> GetHomeroomTeacherUserId(Guid leaveRequestId)
        {
            return await context.LeaveRequest.AsNoTracking()
                                .Where(x => x.Id == leaveRequestId)
                                .Select(x => x.ClassYear!.Teacher != null ? (Guid?)x.ClassYear.Teacher.UserId : null)
                                .FirstOrDefaultAsync();
        }
    }
}
