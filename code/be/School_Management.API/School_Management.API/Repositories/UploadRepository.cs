using Microsoft.EntityFrameworkCore;
using School_Management.API.Data;

namespace School_Management.API.Repositories
{
    public class UploadRepository : IUploadRepository
    {
        private readonly ApplicationDbContext context;

        public UploadRepository(ApplicationDbContext context)
        {
            this.context = context;
        }

        // Kiểm tra mọi bảng có lưu mã file, kể cả bản ghi đã xóa mềm
        public async Task<bool> IsFileUsed(string publicId)
        {
            return await context.Submission.IgnoreQueryFilters().AnyAsync(x => x.PublicId == publicId)
                || await context.Assignment.IgnoreQueryFilters().AnyAsync(x => x.PublicId == publicId)
                || await context.LessonAssignment.IgnoreQueryFilters().AnyAsync(x => x.PublicId == publicId)
                || await context.Users.IgnoreQueryFilters().AnyAsync(x => x.PublicId == publicId)
                || await context.Conversation.IgnoreQueryFilters().AnyAsync(x => x.PublicId == publicId)
                || await context.LeaveRequest.IgnoreQueryFilters().AnyAsync(x => x.ImagePublicId == publicId);
        }
    }
}
