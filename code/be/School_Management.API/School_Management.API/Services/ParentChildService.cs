using School_Management.API.Exceptions;
using School_Management.API.Models.DTO;
using School_Management.API.Repositories;
using System.Security.Claims;

namespace School_Management.API.Services
{
    public class ParentChildService : IParentChildService
    {
        private readonly IParentAccessService parentAccessService;
        private readonly IStudentRepository studentRepository;
        private readonly IFeeDetailService feeDetailService;
        private readonly IResultService resultService;
        private readonly IAttendanceService attendanceService;
        private readonly IScheduleService scheduleService;
        private readonly IExamScheduleService examScheduleService;
        private readonly IAssignmentService assignmentService;
        private readonly IClassYearService classYearService;
        private readonly IPaymentService paymentService;

        public ParentChildService(IParentAccessService parentAccessService, IStudentRepository studentRepository, IFeeDetailService feeDetailService, IResultService resultService, IAttendanceService attendanceService, IScheduleService scheduleService, IExamScheduleService examScheduleService, IAssignmentService assignmentService, IClassYearService classYearService, IPaymentService paymentService)
        {
            this.paymentService = paymentService;
            this.assignmentService = assignmentService;
            this.classYearService = classYearService;
            this.parentAccessService = parentAccessService;
            this.studentRepository = studentRepository;
            this.feeDetailService = feeDetailService;
            this.resultService = resultService;
            this.attendanceService = attendanceService;
            this.scheduleService = scheduleService;
            this.examScheduleService = examScheduleService;
        }

        public async Task<PagedResponse<FeeDetailResponse>> GetChildFees(Guid parentUserId, Guid studentId, MyFeeDetailFilterRequest request)
        {
            var studentUserId = await ResolveStudentUserId(parentUserId, studentId);
            return await feeDetailService.GetAllMyFeeForStudent(request, studentUserId);
        }

        public async Task<ResultForStudentResponse> GetChildResults(Guid parentUserId, Guid studentId, ResultOfStudentRequest request)
        {
            var studentUserId = await ResolveStudentUserId(parentUserId, studentId);
            return await resultService.GetMyResultForStudent(request, studentUserId);
        }

        public async Task<StudentAttendanceResponse> GetChildAttendance(Guid parentUserId, Guid studentId, StudentAttedanceRequest request)
        {
            var studentUserId = await ResolveStudentUserId(parentUserId, studentId);
            return await attendanceService.GetStudentAttendance(request, studentUserId);
        }

        public async Task<List<ScheduleDetailResponse>> GetChildSchedule(Guid parentUserId, Guid studentId, ScheduleDetailIsActiveRequest request)
        {
            var studentUserId = await ResolveStudentUserId(parentUserId, studentId);
            return await scheduleService.GetMyScheduleForStudent(request, studentUserId);
        }

        public async Task<List<MyExamScheduleDetailResponse>> GetChildExamSchedule(Guid parentUserId, Guid studentId, MyExamScheduleDetailRequest request)
        {
            var studentUserId = await ResolveStudentUserId(parentUserId, studentId);

            // GetMyExamSchedule đọc userId và role từ ClaimsPrincipal. Tạo principal chỉ mang userId
            // của học sinh (không có role Teacher) để nó đi vào nhánh dành cho học sinh.
            var identity = new ClaimsIdentity(new[] { new Claim(ClaimTypes.NameIdentifier, studentUserId.ToString()) });
            return await examScheduleService.GetMyExamSchedule(request, new ClaimsPrincipal(identity));
        }

        public async Task<PagedResponse<AssignmentResponseForStudent>> GetChildAssignments(Guid parentUserId, Guid studentId, ParentChildAssignmentRequest request)
        {
            var studentUserId = await ResolveStudentUserId(parentUserId, studentId);

            ClassYearResponse classYear;
            try
            {
                classYear = await classYearService.GetMyClassForStudent(new ClassOfStudentRequest { SchoolYear = request.SchoolYear }, studentUserId);
            }
            catch (NotFoundException)
            {
                // Con chưa có lớp trong năm học này: trả danh sách rỗng thay vì báo lỗi
                return new PagedResponse<AssignmentResponseForStudent>
                {
                    Items = new List<AssignmentResponseForStudent>(),
                    PageNumber = request.PageNumber,
                    PageSize = request.PageSize,
                    TotalCount = 0
                };
            }

            return await assignmentService.GetMyAssignmentsForStudent(new AssignmentForStudentRequest
            {
                ClassYearId = classYear.ClassYearId,
                PageNumber = request.PageNumber,
                PageSize = request.PageSize
            }, studentUserId);
        }

        public async Task<PaymentResponse> PayChildFee(Guid parentUserId, Guid studentId, Guid feeDetailId)
        {
            // Chỉ phụ huynh của học sinh này mới được tạo đơn thanh toán
            await parentAccessService.EnsureParentOwnsStudent(parentUserId, studentId);
            return await paymentService.PayFeeForChild(parentUserId, studentId, feeDetailId);
        }

        // Kiểm tra quyền sở hữu rồi trả về userId của học sinh để tái dùng các service của Student
        private async Task<Guid> ResolveStudentUserId(Guid parentUserId, Guid studentId)
        {
            await parentAccessService.EnsureParentOwnsStudent(parentUserId, studentId);

            var studentUserId = await studentRepository.GetUserIdByStudentId(studentId);
            if (studentUserId == Guid.Empty) throw new NotFoundException("Học sinh không tồn tại");
            return studentUserId;
        }
    }
}
