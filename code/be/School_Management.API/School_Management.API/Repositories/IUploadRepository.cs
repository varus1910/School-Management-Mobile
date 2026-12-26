namespace School_Management.API.Repositories
{
    public interface IUploadRepository
    {
        public Task<bool> IsFileUsed(string publicId);
    }
}
