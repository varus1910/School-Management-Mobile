using School_Management.API.Models.DTO;

namespace School_Management.API.Services
{
    public interface IUploadService
    {
        public UploadSignatureResponse CreateSubmissionSignature(Guid userId, string fileName);
        public Task<UploadedFileInfo> GetSubmissionFile(Guid userId, string publicId);
        public Task DeleteSubmissionFile(Guid userId, string publicId);
    }
}
