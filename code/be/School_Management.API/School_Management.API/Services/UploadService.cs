using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using School_Management.API.Exceptions;
using School_Management.API.Models.DTO;
using School_Management.API.Repositories;

namespace School_Management.API.Services
{
    // App tải file thẳng lên Cloudinary. Server chỉ ký cho phép, rồi kiểm tra lại file trước khi lưu.
    public class UploadService : IUploadService
    {
        private const string ImageFormats = "jpg,jpeg,png,webp,heic,heif";

        private record Rule(string Folder, bool IsImage, long MaxBytes, string? Transformation);

        private static readonly Dictionary<UploadPurpose, Rule> Rules = new()
        {
            { UploadPurpose.Submission, new Rule("submissions", false, 20 * 1024 * 1024, null) },
            { UploadPurpose.Assignment, new Rule("assignments", false, 20 * 1024 * 1024, null) },
            // Ảnh được Cloudinary thu nhỏ ngay khi tải lên, dung lượng kiểm tra là sau khi thu nhỏ
            { UploadPurpose.Avatar, new Rule("avatars", true, 2 * 1024 * 1024, "c_fill,g_face,h_500,w_500") },
            { UploadPurpose.Leave, new Rule("leave-requests", true, 5 * 1024 * 1024, "c_limit,w_1600") }
        };

        private readonly Cloudinary cloudinary;
        private readonly IUploadRepository uploadRepository;

        public UploadService(Cloudinary cloudinary, IUploadRepository uploadRepository)
        {
            this.cloudinary = cloudinary;
            this.uploadRepository = uploadRepository;
        }

        // Mỗi người một thư mục riêng, nhờ đó kiểm tra được file có đúng của người gửi không
        private static string Prefix(Rule rule, Guid userId) => $"{rule.Folder}/{userId}/";

        public UploadSignatureResponse CreateSignature(UploadPurpose purpose, Guid userId, string fileName)
        {
            var rule = Rules[purpose];
            // File thường giữ phần mở rộng trong mã file, ảnh thì Cloudinary tự thêm vào URL
            var publicId = Prefix(rule, userId) + Guid.NewGuid() + (rule.IsImage ? string.Empty : SafeExtension(fileName));
            var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds();

            // overwrite=false: chữ ký còn hạn cũng không ghi đè được file đã tải lên (tránh sửa file sau khi nộp)
            var parameters = new SortedDictionary<string, object>
            {
                { "overwrite", "false" },
                { "public_id", publicId },
                { "timestamp", timestamp.ToString() }
            };
            if (rule.IsImage) parameters.Add("allowed_formats", ImageFormats);
            if (rule.Transformation != null) parameters.Add("transformation", rule.Transformation);

            var fields = parameters.ToDictionary(x => x.Key, x => x.Value.ToString()!);
            fields.Add("signature", cloudinary.Api.SignParameters(parameters));
            fields.Add("api_key", cloudinary.Api.Account.ApiKey);

            var resourceType = rule.IsImage ? "image" : "raw";
            return new UploadSignatureResponse
            {
                UploadUrl = $"https://api.cloudinary.com/v1_1/{cloudinary.Api.Account.Cloud}/{resourceType}/upload",
                PublicId = publicId,
                Fields = fields
            };
        }

        public async Task<UploadedFileInfo> TakeFile(UploadPurpose purpose, Guid userId, string publicId)
        {
            var rule = Rules[purpose];
            if (!IsInFolder(publicId, Prefix(rule, userId)))
                throw new ForbiddenException("Bạn không có quyền dùng file này");

            // Một file chỉ gắn vào một chỗ, để xóa chỗ này không làm hỏng chỗ khác
            if (await uploadRepository.IsFileUsed(publicId))
                throw new ConflictException("File này đã được sử dụng, vui lòng tải lại");

            // Lấy URL và dung lượng từ Cloudinary, không tin dữ liệu app gửi lên
            var resource = await cloudinary.GetResourceAsync(new GetResourceParams(publicId) { ResourceType = TypeOf(rule) });
            if (resource.Error != null || string.IsNullOrEmpty(resource.SecureUrl))
                throw new BadRequestException("Không tìm thấy file đã tải lên, vui lòng tải lại");

            if (resource.Bytes > rule.MaxBytes)
            {
                await cloudinary.DestroyAsync(new DeletionParams(publicId) { ResourceType = TypeOf(rule) });
                throw new BadRequestException($"Dung lượng tối đa cho file chỉ được phép là {rule.MaxBytes / 1024 / 1024}MB");
            }

            return new UploadedFileInfo { Url = resource.SecureUrl, PublicId = publicId };
        }

        public async Task DiscardFile(Guid userId, string publicId)
        {
            var rule = Rules.Values.FirstOrDefault(r => IsInFolder(publicId, Prefix(r, userId)));
            if (rule == null) throw new ForbiddenException("Bạn không có quyền xóa file này");
            if (await uploadRepository.IsFileUsed(publicId)) throw new ConflictException("File này đang được sử dụng");

            await cloudinary.DestroyAsync(new DeletionParams(publicId) { ResourceType = TypeOf(rule) });
        }

        public async Task DeleteReplacedImage(string? publicId)
        {
            if (string.IsNullOrEmpty(publicId)) return;
            try
            {
                await cloudinary.DestroyAsync(new DeletionParams(publicId) { ResourceType = ResourceType.Image });
            }
            catch (Exception)
            {
                // Không xóa được ảnh cũ thì bỏ qua, ảnh mới đã được lưu
            }
        }

        private static ResourceType TypeOf(Rule rule) => rule.IsImage ? ResourceType.Image : ResourceType.Raw;

        private static bool IsInFolder(string publicId, string prefix) =>
            publicId.StartsWith(prefix, StringComparison.Ordinal) && !publicId.Contains("..");

        // Giữ phần mở rộng để mở file đúng loại, bỏ qua nếu có ký tự lạ
        private static string SafeExtension(string fileName)
        {
            var extension = Path.GetExtension(fileName).ToLowerInvariant();
            var isSafe = extension.Length is > 1 and <= 9 && extension.Skip(1).All(char.IsAsciiLetterOrDigit);
            return isSafe ? extension : string.Empty;
        }
    }
}
