using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace School_Management.API.Migrations
{
    /// <inheritdoc />
    public partial class ForceRenameToLessonAssignment : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Database mới đã có sẵn bảng LessonAssignment nên chỉ đổi tên khi bảng cũ còn tồn tại
            migrationBuilder.Sql("ALTER TABLE IF EXISTS \"CourseAssignment\" RENAME TO \"LessonAssignment\";");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameTable(
                name: "LessonAssignment",
                newName: "CourseAssignment");
        }
    }
}
