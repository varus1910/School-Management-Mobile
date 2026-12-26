using System.Text;
using System.Text.Json.Nodes;

namespace School_Management.API.Services
{
    // Chỉnh request gửi tới Gemini để function calling chạy được với connector của Semantic Kernel hiện tại:
    //  1. Connector gửi kết quả hàm với role "function", API chỉ còn nhận "user" hoặc "model".
    //  2. Gemini 2.5 trở lên yêu cầu "thoughtSignature" đi kèm functionCall, connector không gửi lại.
    // Khi connector đã hỗ trợ đúng thì có thể xóa class này.
    public class GeminiRequestCompatibilityHandler : DelegatingHandler
    {
        // Giá trị Google cho phép dùng khi không còn giữ được chữ ký gốc
        private const string PlaceholderSignature = "skip_thought_signature_validator";

        public GeminiRequestCompatibilityHandler() : base(new HttpClientHandler())
        {
        }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            if (request.Content != null && request.RequestUri != null && request.RequestUri.AbsolutePath.Contains("generateContent", StringComparison.OrdinalIgnoreCase))
            {
                var body = await request.Content.ReadAsStringAsync(cancellationToken);
                var fixedBody = FixRequestBody(body);
                if (fixedBody != null)
                {
                    request.Content = new StringContent(fixedBody, Encoding.UTF8, "application/json");
                }
            }

            return await base.SendAsync(request, cancellationToken);
        }

        // Trả về null nếu không cần sửa gì
        private static string? FixRequestBody(string body)
        {
            var root = JsonNode.Parse(body);
            if (root?["contents"] is not JsonArray contents) return null;

            var changed = false;
            foreach (var content in contents.OfType<JsonObject>())
            {
                if (content["role"]?.GetValue<string>() == "function")
                {
                    content["role"] = "user";
                    changed = true;
                }

                if (content["parts"] is not JsonArray parts) continue;

                foreach (var part in parts.OfType<JsonObject>())
                {
                    if (part.ContainsKey("functionCall") && !part.ContainsKey("thoughtSignature"))
                    {
                        part["thoughtSignature"] = PlaceholderSignature;
                        changed = true;
                    }
                }
            }

            return changed ? root.ToJsonString() : null;
        }
    }
}
