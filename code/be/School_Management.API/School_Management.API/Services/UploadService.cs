using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using School_Management.API.Exceptions;
using School_Management.API.Models.DTO;

namespace School_Management.API.Services
{
    // App tải file thẳng lên Cloudinary. Server chỉ ký cho phép, rồi kiểm tra lại file trước khi lưu.
    public class UploadService : IUploadService
    {
        private const long MaxSubmissionSize = 20 * 1024 * 1024; // 20MB

        private readonly Cloudinary cloudinary;

        public UploadService(Cloudinary cloudinary)
        {
            this.cloudinary = cloudinary;
        }

        // Mỗi người một thư mục riêng, nhờ đó kiểm tra được file có đúng của người gửi không
        private static string SubmissionPrefix(Guid userId) => $"submissions/{userId}/";

        public UploadSignatureResponse CreateSubmissionSignature(Guid userId, string fileName)
        {
            var publicId = SubmissionPrefix(userId) + Guid.NewGuid() + SafeExtension(fileName);
            var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds();

            // overwrite=false: chữ ký còn hạn cũng không ghi đè được file đã tải lên (tránh sửa bài sau khi nộp)
            var parameters = new SortedDictionary<string, object>
            {
                { "overwrite", "false" },
                { "public_id", publicId },
                { "timestamp", timestamp }
            };

            return new UploadSignatureResponse
            {
                UploadUrl = $"https://api.cloudinary.com/v1_1/{cloudinary.Api.Account.Cloud}/raw/upload",
                ApiKey = cloudinary.Api.Account.ApiKey,
                Timestamp = timestamp,
                Signature = cloudinary.Api.SignParameters(parameters),
                PublicId = publicId
            };
        }

        public async Task<UploadedFileInfo> GetSubmissionFile(Guid userId, string publicId)
        {
            EnsureOwnFile(userId, publicId);

            // Lấy URL và dung lượng từ Cloudinary, không tin dữ liệu app gửi lên
            var resource = await cloudinary.GetResourceAsync(new GetResourceParams(publicId) { ResourceType = ResourceType.Raw });
            if (resource.Error != null || string.IsNullOrEmpty(resource.SecureUrl))
                throw new BadRequestException("Không tìm thấy file đã tải lên, vui lòng tải lại");

            if (resource.Bytes > MaxSubmissionSize)
            {
                await DeleteSubmissionFile(userId, publicId);
                throw new BadRequestException("Dung lượng tối đa cho file chỉ được phép là 20MB");
            }

            return new UploadedFileInfo { Url = resource.SecureUrl, PublicId = publicId };
        }

        public async Task DeleteSubmissionFile(Guid userId, string publicId)
        {
            EnsureOwnFile(userId, publicId);
            await cloudinary.DestroyAsync(new DeletionParams(publicId) { ResourceType = ResourceType.Raw });
        }

        private static void EnsureOwnFile(Guid userId, string publicId)
        {
            if (!publicId.StartsWith(SubmissionPrefix(userId), StringComparison.Ordinal) || publicId.Contains(".."))
                throw new ForbiddenException("Bạn không có quyền dùng file này");
        }

        // Giữ phần mở rộng để mở file đúng loại, bỏ qua nếu có ký tự lạ
        private static string SafeExtension(string fileName)
        {
            var extension = Path.GetExtension(fileName).ToLowerInvariant();
            var isSafe = extension.Length is > 1 and <= 9 && extension.Skip(1).All(char.IsAsciiLetterOrDigit);
            return isSafe ? extension : string.Empty;
        }
    }
}
