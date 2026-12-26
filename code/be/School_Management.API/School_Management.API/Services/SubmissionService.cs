using School_Management.API.Exceptions;
using School_Management.API.Models.DTO;
using School_Management.API.Repositories;

namespace School_Management.API.Services
{
    public class SubmissionService : ISubmissionService
    {
        private readonly ISubmissionRepository submissionRepository;

        private readonly IUploadService uploadService;

        public SubmissionService(ISubmissionRepository submissionRepository, IUploadService uploadService)
        {
            this.submissionRepository = submissionRepository;
            this.uploadService = uploadService;
        }

        public UploadSignatureResponse CreateUploadSignature(string fileName, Guid userId)
        {
            return uploadService.CreateSubmissionSignature(userId, fileName);
        }

        public async Task<SubmissionResponse> CreateSubmissionFromUpload(SubmissionUploadedRequest request, Guid userId)
        {
            await EnsureFileNotUsed(request.PublicId);
            var file = await uploadService.GetSubmissionFile(userId, request.PublicId);

            var (result, message) = await submissionRepository.CreateSubmissionFromUpload(request.AssignmentId, request.FileTitle, file, userId);
            return message switch
            {
                "NOT_FOUND_STUDENT" => throw new NotFoundException("Bạn không phải là học sinh"),
                "NOT_FOUND_ASSIGNMENT" => throw new NotFoundException("Không thể nộp bài cho bài tập này"),
                "TOO_FAST_REQUEST" => throw new ConflictException("Bạn đã nộp bài rồi"),
                "SUCCESS" => result!,
                _ => throw new Exception("Lỗi không xác định")
            };
        }

        public async Task DiscardUploadedFile(string publicId, Guid userId)
        {
            // Không cho xóa file đang thuộc về một bài đã nộp
            await EnsureFileNotUsed(publicId);
            await uploadService.DeleteSubmissionFile(userId, publicId);
        }

        private async Task EnsureFileNotUsed(string publicId)
        {
            if (await submissionRepository.IsSubmissionFileUsed(publicId))
                throw new ConflictException("File này đã được dùng cho một bài nộp");
        }
        public async Task<SubmissionResponse> CreateSubmission(SubmissionRequest request, Guid userId)
        {
            var (result, message) = await submissionRepository.CreateSubmission(request, userId);
            return message switch
            {
                "NOT_FOUND_STUDENT" => throw new NotFoundException("Bạn không phải là học sinh"),
                "NOT_FOUND_ASSIGNMENT" => throw new NotFoundException("Không thể nộp bài cho bài tập này"),
                "TOO_FAST_REQUEST" => throw new ConflictException("Bạn đã nộp bài rồi"),
                "SUCCESS" => result!,
                "BIGGER_THAN_MAXSIZE" => throw new BadRequestException("Dung lượng tối đa cho file chỉ được phép là 20MB"),
                "UPLOAD_FILE_FAILED" => throw new BadRequestException("Upload file thất bại"),
                _ => throw new Exception("Lỗi không xác định")
            };
        }

        public async Task<bool> DeleteSubmissionById(Guid submissionId, Guid userId)
        {
            var (result, message) = await submissionRepository.DeleteSubmissionById(submissionId, userId);
            return message switch
            {
                "NOT_FOUND_SUBMISSION" => throw new NotFoundException("Không tìm thấy bài nộp để xóa"),
                "FORBIDDEN_SUBMISSION" => throw new ForbiddenException("Bạn không có quyền xóa bài nộp này"),
                "CAN_NOT_DELETE_SUBMISSION" => throw new BadRequestException("Bài nộp này đã được chấm điểm, không thể xóa"),
                "SUCCESS" => true,
                _ => throw new Exception("Lỗi không xác định")
            };
        }

        public async Task<PagedResponse<SubmissionResponse>> GetAllSubmissionOfAssignmentForTeacher(SubmissionFilterRequest request, Guid userId)
        {
            var (result, message) = await submissionRepository.GetAllSubmissionOfAssignmentForTeacher(request, userId);
            return message switch
            {
                "NOT_FOUND_TEACHER" => throw new NotFoundException("Bạn không phải là giáo viên"),
                "NOT_FOUND_ASSIGNMENT" => throw new NotFoundException("Bài tập không tồn tại, không thể tìm thấy danh sách bài nộp"),
                "NOT_A_TEACHER_OF_ASSIGNMENT" => throw new ForbiddenException("Bạn không là giáo viên ra bài tập này"),
                "SUCCESS" => result!,
                _ => throw new Exception("Lỗi không xác định")
            };
        }

        public async Task<SubmissionResponse> GetSubmissionById(Guid submissionId)
        {
            var (result, message) = await submissionRepository.GetSubmissionById(submissionId);
            return message switch
            {
                "NOT_FOUND_SUBMISSION" => throw new NotFoundException("Bài nộp này không tồn tại"),
                "SUCCESS" => result!,
                _ => throw new Exception("Lỗi không xác định")
            };
        }

        public async Task<SubmissionResponse> GetSubmissionOfAssignmentForStudent(SubmissionStudentRequest request, Guid userId)
        {
            var (result, message) = await submissionRepository.GetSubmissionOfAssignmentForStudent(request, userId);
            return message switch
            {
                "NOT_FOUND_STUDENT" => throw new NotFoundException("Bạn không phải là học sinh"),
                "NOT_FOUND_ASSIGNMENT" => throw new NotFoundException("Bài tập không tồn tại, không thể tìm thấy bài nộp"),
                "SUCCESS" => result,
                _ => throw new Exception("Lỗi không xác định")
            };
        }

        public async Task<SubmissionResponse> ScoreSubmission(ScoreSubmissionRequest request, Guid submissionId, Guid userId)
        {
            var (result, message) = await submissionRepository.ScoreSubmission(request, submissionId, userId);
            return message switch
            {
                "NOT_FOUND_SUBMISSION" => throw new NotFoundException("Không tìm thấy bài nộp"),
                "NOT_FOUND_TEACHER" => throw new NotFoundException("Bạn không phải là giáo viên"),
                "NOT_A_TEACHER_OF_ASSIGNMENT" => throw new ForbiddenException("Bạn không là giáo viên ra bài tập này"),
                "SUCCESS" => result!,
                _ => throw new Exception("Lỗi không xác định")
            };
        }

        public async Task<SubmissionResponse> UpdateSubmission(SubmissionUpdateRequest request, Guid submissionId, Guid userId)
        {
            var (result, message) = await submissionRepository.UpdateSubmission(request, submissionId, userId);
            return message switch
            {
                "NOT_FOUND_SUBMISSION" => throw new NotFoundException("Không tìm thấy bài nộp ban đầu"),
                "FORBIDDEN_SUBMISSION" => throw new ForbiddenException("Bạn không có quyền sửa bài nộp này"),
                "SUBMISSION_HAS_SCORE" => throw new ForbiddenException("Bài nộp đã được chấm, không thể cập nhật"),
                "BIGGER_THAN_MAXSIZE" => throw new BadRequestException("Dung lượng tối đa của file là 20MB"),
                "UPLOAD_FAILED" => throw new BadRequestException("Upload file thất bại"),
                "NOT_FOUND_ASSIGNMENT" => throw new NotFoundException("Không tìm thấy bài tập cho bài nộp"),
                "SUCCESS" => result!,
                _ => throw new Exception("Lỗi không xác định")
            };
        }
    }
}
