using School_Management.API.Models.DTO;

namespace School_Management.API.Services
{
    public enum UploadPurpose
    {
        Submission,
        Assignment,
        Avatar,
        Leave
    }

    public interface IUploadService
    {
        public UploadSignatureResponse CreateSignature(UploadPurpose purpose, Guid userId, string fileName);

        // Kiểm tra file đúng của người gửi, chưa dùng ở đâu, rồi trả URL thật từ Cloudinary
        public Task<UploadedFileInfo> TakeFile(UploadPurpose purpose, Guid userId, string publicId);

        // Người dùng bỏ file đã tải lên mà chưa dùng
        public Task DiscardFile(Guid userId, string publicId);

        // Server xóa file cũ sau khi đã được thay bằng file mới
        public Task DeleteReplacedImage(string? publicId);
    }
}
