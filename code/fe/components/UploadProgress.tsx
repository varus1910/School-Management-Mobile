import { Text, View } from "react-native";
import { UploadStatus } from "../hooks/useDirectUpload";

/** Thanh tiến trình và trạng thái tải file, dùng chung cho mọi màn có upload. */
export default function UploadProgress({
  upload,
}: {
  upload: { status: UploadStatus; progress: number; error: string };
}) {
  if (upload.status === "idle") return null;

  if (upload.status === "error") {
    return (
      <Text className="text-red-500 text-xs text-center mt-2" style={{ fontFamily: "Poppins-Medium" }}>
        {upload.error || "Tải file thất bại"}. Vui lòng chọn lại.
      </Text>
    );
  }

  const done = upload.status === "done";
  return (
    <View className="w-full mt-2">
      <View className="h-2 bg-gray-200 rounded-full overflow-hidden">
        <View
          className={`h-full ${done ? "bg-green-500" : "bg-blue-600"}`}
          style={{ width: `${upload.progress}%` }}
        />
      </View>
      <Text
        className={`text-[11px] text-center mt-1 ${done ? "text-green-600" : "text-gray-500"}`}
        style={{ fontFamily: "Poppins-Medium" }}
      >
        {done ? "✓ Đã tải lên" : `Đang tải lên... ${upload.progress}%`}
      </Text>
    </View>
  );
}
