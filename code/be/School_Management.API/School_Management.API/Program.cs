using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using School_Management.API.Data;
using School_Management.API.Models.Domain;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using Serilog;
using Serilog.Enrichers.Span;
using School_Management.API.Middlewares;
using School_Management.API.Mappings;
using School_Management.API.Services;
using School_Management.API.Repositories;
using School_Management.API.Logging;
using Microsoft.OpenApi.Models;
using School_Management.API.ErrorMessageConfiguration;
using CloudinaryDotNet;
using Microsoft.AspNetCore.SignalR;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Server.Kestrel.Core;
using Microsoft.SemanticKernel;
using Microsoft.SemanticKernel.Connectors.Google;
using FirebaseAdmin;
using Google.Apis.Auth.OAuth2;
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;
using Npgsql;
var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

//Add auto mapper
builder.Services.AddAutoMapper(typeof(AutoMapperProfiles).Assembly);

//Save token in swagger
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo { Title = "School Management API", Version = "v1" });

    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "Bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Nhập Token vào ô dưới đây: {AccessToken}"
    });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

//Clean Expired Payment Automatically
builder.Services.AddHostedService<PaymentCleanUpService>();

builder.Services.Configure<KestrelServerOptions>(options =>
{
    options.Limits.MaxRequestBodySize = 100 * 1024 * 1024; // 100MB
});

builder.Services.Configure<FormOptions>(options =>
{
    options.MultipartBodyLengthLimit = 100 * 1024 * 1024; // 100MB
});

//Cloudinary
var cloudinaryConfig = builder.Configuration.GetSection("Cloudinary");

if (!string.IsNullOrEmpty(cloudinaryConfig["CloudName"]) &&
    !string.IsNullOrEmpty(cloudinaryConfig["ApiKey"]) &&
    !string.IsNullOrEmpty(cloudinaryConfig["ApiSecret"]))
{
    var account = new Account(
        cloudinaryConfig["CloudName"],
        cloudinaryConfig["ApiKey"],
        cloudinaryConfig["ApiSecret"]
    );

    Cloudinary cloudinary = new Cloudinary(account);
    builder.Services.AddSingleton(cloudinary);
}
else
{
    Console.WriteLine("Warning: Cloudinary configuration is missing or incomplete.");
    // Vẫn đăng ký để API khởi động được, chỉ các chức năng upload ảnh báo lỗi
    builder.Services.AddSingleton(new Cloudinary(new Account("not-configured", "not-configured", "not-configured")));
}


//SignIR
builder.Services.AddSignalR();
builder.Services.AddSingleton<IUserIdProvider, CustomUserIdProvider>();

//Dependency Injection
builder.Services.AddScoped<ITokenService, TokenService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IAuthRepository, AuthRepository>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IRoleService, RoleService>();
builder.Services.AddScoped<IStudentRepository, StudentRepository>();
builder.Services.AddScoped<IStudentService, StudentService>();
builder.Services.AddScoped<ITeacherRepository, TeacherRepository>();
builder.Services.AddScoped<ITeacherService, TeacherService>();
builder.Services.AddScoped<IScheduleService, ScheduleService>();
builder.Services.AddScoped<IScheduleRepository, ScheduleRepository>();
builder.Services.AddScoped<IAttendanceService, AttendanceService>();
builder.Services.AddScoped<IAttendanceRepository, AttendanceRepository>();
builder.Services.AddScoped<ISubjectService, SubjectService>();
builder.Services.AddScoped<ISubjectRepository, SubjectRepository>();
builder.Services.AddScoped<IClassYearRepository, ClassYearRepository>();
builder.Services.AddScoped<IClassYearService, ClassYearService>();
builder.Services.AddScoped<IEventRepository, EventRepository>();
builder.Services.AddScoped<IEventService, EventService>();
builder.Services.AddScoped<ITeacherSubjectRepository, TeacherSubjectRepository>();
builder.Services.AddScoped<ITeacherSubjectService, TeacherSubjectService>();
builder.Services.AddScoped<IAssignmentService, AssignmentService>();
builder.Services.AddScoped<IAssignmentRepository, AssignmentRepository>();
builder.Services.AddScoped<ISubmissionRepository, SubmissionRepository>();
builder.Services.AddScoped<ISubmissionService, SubmissionService>();
builder.Services.AddScoped<IUploadRepository, UploadRepository>();
builder.Services.AddScoped<IUploadService, UploadService>();
builder.Services.AddScoped<IResultService, ResultService>();
builder.Services.AddScoped<IResultRepository, ResultRepository>();
builder.Services.AddScoped<IExamScheduleService, ExamScheduleService>();
builder.Services.AddScoped<IExamScheduleRepository, ExamScheduleRepository>();
builder.Services.AddScoped<ICourseRepository, CourseRepository>();
builder.Services.AddScoped<ICourseService, CourseService>();
builder.Services.AddScoped<ILessonRepository, LessonRepository>();
builder.Services.AddScoped<ILessonService, LessonService>();
builder.Services.AddScoped<ILessonVideoService, LessonVideoService>();
builder.Services.AddScoped<ILessonVideoRepository, LessonVideoRepository>();
builder.Services.AddScoped<ILessonAssignmentRepository, LessonAssignmentRepository>();
builder.Services.AddScoped<ILessonAssignmentService, LessonAssignmentService>();
builder.Services.AddScoped<IFeeService, FeeService>();
builder.Services.AddScoped<IFeeRepository, FeeRepository>();
builder.Services.AddScoped<IFeeDetailRepository, FeeDetailRepository>();
builder.Services.AddScoped<IFeeDetailService, FeeDetailService>();
builder.Services.AddScoped<ISchoolYearInfoService, SchoolYearInfoService>();
builder.Services.AddScoped<ISchoolYearInfoRepository, SchoolYearInfoRepository>();
builder.Services.AddScoped<IPaymentRepository, PaymentRepository>();
builder.Services.AddScoped<IPaymentService, PaymentService>();
builder.Services.AddScoped<IAIChatbotService, AIChatbotService>();
builder.Services.AddScoped<IAIChatbotRepository, AIChatbotRepository>();
builder.Services.AddScoped<IDashboardService, DashboardService>();
builder.Services.AddScoped<IConversationRepository, ConversationRepository>();
builder.Services.AddScoped<IConversationService, ConversationService>();
builder.Services.AddScoped<INotificationRepository, NotificationRepository>();
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<IParentRepository, ParentRepository>();
builder.Services.AddScoped<IParentAccessService, ParentAccessService>();
builder.Services.AddScoped<IParentService, ParentService>();
builder.Services.AddScoped<IParentChildService, ParentChildService>();
builder.Services.AddScoped<ILeaveRequestRepository, LeaveRequestRepository>();
builder.Services.AddScoped<ILeaveRequestService, LeaveRequestService>();

// Add logger into our project
var logger = new LoggerConfiguration()
    .Enrich.FromLogContext()
    .Enrich.WithSpan()
    .WriteTo.Console()
    .WriteTo.File("Logs/School_Management.txt", rollingInterval: RollingInterval.Day)
    .WriteTo.Sink(new S0larMonitoringSink(
        builder.Configuration["SolarMonitor:ApiUrl"] ?? "http://localhost:3000/api/v1/logs", 
        builder.Configuration["SolarMonitor:ApiKey"] ?? "d04378c282342c3fd408978c6a4897ef533b541cbe3d0e306799f0f975024a7f"
    ))
    .MinimumLevel.Debug()
    .CreateLogger();

builder.Logging.ClearProviders();
builder.Logging.AddSerilog(logger);

// Configure IdentityDbContext
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("NeonConnectionString"), x => x.UseVector()));

// Configure identity services
builder.Services.AddIdentityCore<AppUser>()
    .AddErrorDescriber<VietnameseIdentityErrorDescriber>()
    .AddRoles<IdentityRole<Guid>>()
    .AddTokenProvider<DataProtectorTokenProvider<AppUser>>("SchoolManager")
    .AddEntityFrameworkStores<ApplicationDbContext>()
    .AddDefaultTokenProviders();

// Configure JWT authentication
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"]))
        };

        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var accessToken = context.Request.Query["access_token"];

                var path = context.HttpContext.Request.Path;
                if (!string.IsNullOrEmpty(accessToken) && (path.StartsWithSegments("/paymentHub")))
                {
                    context.Token = accessToken;
                }
                return Task.CompletedTask;
            }
        };
    });

builder.Services.AddCors(options => {
    options.AddPolicy("MobileSignalRPolicy", policy => {
        policy.SetIsOriginAllowed(_ => true) // Chấp nhận mọi nguồn từ App Mobile
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials(); // Bắt buộc cho SignalR
    });
});

try
{
    string firebaseConfigJson = builder.Configuration["Firebase:Config"];
    if (!string.IsNullOrEmpty(firebaseConfigJson) && FirebaseApp.DefaultInstance == null)
    {
        FirebaseApp.Create(new AppOptions()
        {
            Credential = GoogleCredential.FromJson(firebaseConfigJson)
        });
        Console.WriteLine("[FIREBASE] DefaultInstance created successfully.");
    }
}
catch (Exception ex)
{
    Console.WriteLine($"[FIREBASE WARNING] DefaultInstance init failed: {ex.Message}");
}

builder.Services.AddScoped<IFirebaseService, FirebaseService>();


// Configure AI Chatbot (Semantic Kernel)
builder.Services.AddScoped(sp =>
{
    var kernelBuilder = Kernel.CreateBuilder();

    var httpClient = new HttpClient(new GeminiRequestCompatibilityHandler()) { BaseAddress = new Uri("https://generativelanguage.googleapis.com/") };

    kernelBuilder.AddGoogleAIGeminiChatCompletion(
        modelId: "gemini-2.5-flash", 
        apiKey: builder.Configuration["Gemini:ApiKey"],
        httpClient: httpClient 
    );

    kernelBuilder.AddGoogleAIEmbeddingGeneration(
        modelId: "gemini-embedding-001",
        apiKey: builder.Configuration["Gemini:ApiKey"],
        httpClient: httpClient
    );
    
    return kernelBuilder.Build();
}); 


// Configure Identity options (password and lockout policy)
builder.Services.Configure<IdentityOptions>(options =>
{
    // Password policy
    options.Password.RequireDigit = false;
    options.Password.RequiredLength = 8;
    options.Password.RequiredUniqueChars = 1;
    options.Password.RequireNonAlphanumeric = false;
    options.Password.RequireUppercase = true;
    options.Password.RequireLowercase = true;

    // Lockout policy
    options.Lockout.MaxFailedAccessAttempts = 5;
    options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(2);
    options.Lockout.AllowedForNewUsers = true;

    //Email configuration
    options.User.RequireUniqueEmail = true;
});

// Health Checks
builder.Services.AddHealthChecks()
    .AddNpgSql(builder.Configuration.GetConnectionString("NeonConnectionString") ?? string.Empty);

// OpenTelemetry Setup
builder.Services.AddOpenTelemetry()
    .ConfigureResource(resource => resource.AddService("School_Management.API"))
    .WithTracing(tracing =>
    {
        tracing
            .AddAspNetCoreInstrumentation()
            .AddHttpClientInstrumentation()
            .AddNpgsql()
            .AddOtlpExporter();
    })
    .WithMetrics(metrics =>
    {
        metrics
            .AddMeter("Microsoft.AspNetCore.Hosting")
            .AddMeter("Microsoft.AspNetCore.Server.Kestrel")
            .AddMeter("School_Management.API")
            .AddRuntimeInstrumentation()
            .AddAspNetCoreInstrumentation()
            .AddHttpClientInstrumentation()
            .AddOtlpExporter();
    });

var app = builder.Build();

// Tự động chạy Migration khi khởi chạy ứng dụng để đồng bộ database
using (var scope = app.Services.CreateScope())
{
    try
    {
        var dbContext = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        await dbContext.Database.MigrateAsync();
        Console.WriteLine("[DATABASE] Migrations applied successfully.");

        // Database mới chưa có tài khoản nào: tạo admin đầu tiên nếu có khai báo SeedAdmin
        var seedUsername = builder.Configuration["SeedAdmin:Username"];
        var seedPassword = builder.Configuration["SeedAdmin:Password"];
        if (!string.IsNullOrWhiteSpace(seedUsername) && !string.IsNullOrWhiteSpace(seedPassword))
        {
            var userManager = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
            if ((await userManager.GetUsersInRoleAsync("Admin")).Count == 0)
            {
                var admin = new AppUser
                {
                    UserName = seedUsername,
                    FullName = "Administrator",
                    Address = "",
                    PhoneNumber = "",
                    Email = $"{seedUsername}@school.local",
                    EmailConfirmed = true
                };
                var result = await userManager.CreateAsync(admin, seedPassword);
                if (result.Succeeded) result = await userManager.AddToRoleAsync(admin, "Admin");
                Console.WriteLine(result.Succeeded
                    ? $"[SEED] Admin '{seedUsername}' created."
                    : $"[SEED ERROR] {string.Join("; ", result.Errors.Select(e => e.Description))}");
            }
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"[DATABASE ERROR] Failed to apply migrations: {ex.Message}");
    }
}
app.UseSwagger();
app.UseSwaggerUI();

app.UseMiddleware<ResponseWrapperMiddleware>();
app.UseMiddleware<ExceptionHandlerMiddlewares>();

app.UseHttpsRedirection();

app.UseCors("MobileSignalRPolicy");

app.UseAuthentication();

app.UseAuthorization();


app.MapHub<PaymentHub>("/paymentHub");

app.MapControllers();
app.MapHealthChecks("/health");

app.Run();

public class CustomUserIdProvider : IUserIdProvider
{
    public string GetUserId(HubConnectionContext connection)
    {
        return connection.User?.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
    }
}
