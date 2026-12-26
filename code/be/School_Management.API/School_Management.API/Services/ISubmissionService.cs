using School_Management.API.Models.DTO;

namespace School_Management.API.Services
{
    public interface ISubmissionService
    {
        public Task<SubmissionResponse> CreateSubmission(SubmissionRequest request, Guid userId);
        public UploadSignatureResponse CreateUploadSignature(string fileName, Guid userId);
        public Task<SubmissionResponse> CreateSubmissionFromUpload(SubmissionUploadedRequest request, Guid userId);
        public Task DiscardUploadedFile(string publicId, Guid userId);
        public Task<PagedResponse<SubmissionResponse>> GetAllSubmissionOfAssignmentForTeacher(SubmissionFilterRequest request, Guid userId);
        public Task<SubmissionResponse> GetSubmissionById(Guid submissionId);
        public Task<SubmissionResponse> GetSubmissionOfAssignmentForStudent(SubmissionStudentRequest request, Guid userId);
        public Task<SubmissionResponse> ScoreSubmission(ScoreSubmissionRequest request, Guid submissionId, Guid userId);
        public Task<SubmissionResponse> UpdateSubmission(SubmissionUpdateRequest request, Guid submissionId, Guid userId);
        public Task<bool> DeleteSubmissionById(Guid submissionId, Guid userId);
    }
}
