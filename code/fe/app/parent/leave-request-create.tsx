import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { leaveRequestService } from "../../services/leaveRequest.service";
import { useSelectedChild } from "../../store/parentStore";
import ChildSwitcher from "../../components/parent/ChildSwitcher";
import { getErrorMessage } from "../../utils/error";
import { toDateString } from "../../utils/leaveRequest";
import { uploadBlockMessage, useDirectUpload } from "../../hooks/useDirectUpload";
import UploadProgress from "../../components/UploadProgress";

const MAX_BACKDATE_DAYS = 7;

export default function ParentLeaveRequestCreateScreen() {
  const child = useSelectedChild();
  const insets = useSafeAreaInsets();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const earliest = new Date(today);
  earliest.setDate(earliest.getDate() - MAX_BACKDATE_DAYS);

  const [fromDate, setFromDate] = useState<Date>(today);
  const [toDate, setToDate] = useState<Date>(today);
  const [reason, setReason] = useState("");
  const [image, setImage] = useState<{ uri: string; type: string; name: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const imageUpload = useDirectUpload("leave");

  const handleFromChange = (date: Date) => {
    setFromDate(date);
    // Ngày kết thúc không được trước ngày bắt đầu
    if (toDate < date) setToDate(date);
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!result.canceled) {
      const asset = result.assets[0];
      imageUpload.start({
        uri: asset.uri,
        name: asset.fileName || "giay-to.jpg",
        mimeType: asset.mimeType || "image/jpeg",
      });
      setImage({
        uri: asset.uri,
        type: asset.mimeType || "image/jpeg",
        name: asset.fileName || "giay-to.jpg",
      });
    }
  };

  const handleSubmit = async () => {
    if (!child) {
      Alert.alert("Thiếu thông tin", "Chưa chọn học sinh.");
      return;
    }
    if (!reason.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập lý do xin nghỉ.");
      return;
    }

    const blocked = uploadBlockMessage(imageUpload.status);
    if (blocked) {
      Alert.alert("Chưa sẵn sàng", blocked);
      return;
    }

    try {
      setSubmitting(true);
      await leaveRequestService.createLeaveRequest({
        studentId: child.studentId,
        fromDate: toDateString(fromDate),
        toDate: toDateString(toDate),
        reason,
        uploadedPublicId: imageUpload.publicId ?? undefined,
      });
      imageUpload.consume();
      Alert.alert("Đã gửi đơn", "Giáo viên chủ nhiệm sẽ xem và phản hồi cho bạn.", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert("Không gửi được đơn", getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View className="flex-1 bg-[#F8FAFC]">
      <View className="bg-white px-6 pb-6 shadow-sm shadow-gray-200" style={{ paddingTop: insets.top + 10 }}>
        <View className="flex-row items-center justify-between">
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-10 h-10 rounded-full bg-gray-50 items-center justify-center border border-gray-100"
          >
            <Ionicons name="arrow-back" size={20} color="#1E293B" />
          </TouchableOpacity>
          <Text style={{ fontFamily: "Poppins-Bold" }} className="text-[#1E293B] text-lg">
            Xin nghỉ phép
          </Text>
          <View className="w-10" />
        </View>
      </View>

      <ChildSwitcher />

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 20, paddingBottom: 40 }}
        >
          <View className="flex-row gap-3">
            <View className="flex-1">
              <DateField label="Từ ngày" value={fromDate} minimumDate={earliest} onChange={handleFromChange} />
            </View>
            <View className="flex-1">
              <DateField label="Đến ngày" value={toDate} minimumDate={fromDate} onChange={setToDate} />
            </View>
          </View>

          <Text
            style={{ fontFamily: "Poppins-SemiBold" }}
            className="text-gray-500 text-xs mt-6 mb-2 uppercase tracking-widest"
          >
            Lý do xin nghỉ *
          </Text>
          <TextInput
            value={reason}
            onChangeText={setReason}
            placeholder="Ví dụ: Con bị sốt, cần nghỉ ở nhà để theo dõi"
            placeholderTextColor="#9CA3AF"
            multiline
            maxLength={500}
            textAlignVertical="top"
            className="bg-white border border-gray-100 rounded-2xl p-4 text-black text-sm"
            style={{ fontFamily: "Poppins-Regular", minHeight: 110 }}
          />
          <Text style={{ fontFamily: "Poppins-Regular" }} className="text-gray-400 text-[10px] text-right mt-1">
            {reason.length}/500
          </Text>

          <Text
            style={{ fontFamily: "Poppins-SemiBold" }}
            className="text-gray-500 text-xs mt-4 mb-2 uppercase tracking-widest"
          >
            Ảnh giấy khám bệnh / giấy tờ (không bắt buộc)
          </Text>
          {image ? (
            <View>
              <Image source={{ uri: image.uri }} className="w-full h-48 rounded-2xl bg-gray-100" resizeMode="cover" />
              <TouchableOpacity
                onPress={() => {
                  setImage(null);
                  imageUpload.reset();
                }}
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 items-center justify-center"
              >
                <Ionicons name="close" size={20} color="white" />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              onPress={pickImage}
              className="bg-white border border-dashed border-gray-300 rounded-2xl py-8 items-center"
            >
              <Ionicons name="image-outline" size={28} color="#9CA3AF" />
              <Text style={{ fontFamily: "Poppins-Medium" }} className="text-gray-400 text-xs mt-2">
                Chọn ảnh từ thư viện
              </Text>
            </TouchableOpacity>
          )}

          <UploadProgress upload={imageUpload} />

          <View className="bg-blue-50 rounded-2xl p-4 mt-6 flex-row">
            <Ionicons name="information-circle-outline" size={18} color="#136ADA" />
            <Text style={{ fontFamily: "Poppins-Regular" }} className="text-[#136ADA] text-xs flex-1 ml-2">
              Đơn được gửi tới giáo viên chủ nhiệm của lớp. Có thể xin nghỉ tối đa 30 ngày mỗi đơn và cho cả các ngày trong
              {" "}{MAX_BACKDATE_DAYS} ngày gần đây.
            </Text>
          </View>

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={submitting || !child}
            className={`mt-6 py-4 rounded-2xl items-center ${submitting || !child ? "bg-gray-300" : "bg-blue-600"}`}
          >
            {submitting ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={{ fontFamily: "Poppins-Bold" }} className="text-white text-sm">
                GỬI ĐƠN
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function DateField({
  label,
  value,
  minimumDate,
  onChange,
}: {
  label: string;
  value: Date;
  minimumDate: Date;
  onChange: (date: Date) => void;
}) {
  const [show, setShow] = useState(false);

  const handleChange = (event: any, selected?: Date) => {
    if (Platform.OS === "android") setShow(false);
    if (event?.type !== "dismissed" && selected) {
      // Chỉ quan tâm ngày, đưa giờ về 0h để so sánh "từ ngày / đến ngày" không bị lệch
      const day = new Date(selected);
      day.setHours(0, 0, 0, 0);
      onChange(day);
    }
  };

  const text = value.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });

  return (
    <View>
      <Text
        style={{ fontFamily: "Poppins-SemiBold" }}
        className="text-gray-500 text-xs mb-2 uppercase tracking-widest"
      >
        {label}
      </Text>
      <TouchableOpacity
        onPress={() => setShow(true)}
        className="bg-white border border-gray-100 rounded-2xl p-4 flex-row items-center justify-between"
      >
        <Text style={{ fontFamily: "Poppins-SemiBold" }} className="text-[#1E293B] text-sm">
          {text}
        </Text>
        <Ionicons name="calendar-outline" size={18} color="#136ADA" />
      </TouchableOpacity>

      {Platform.OS === "ios" ? (
        <Modal visible={show} transparent animationType="slide" onRequestClose={() => setShow(false)}>
          <View className="flex-1 justify-end bg-black/40">
            <View className="bg-white rounded-t-[32px] p-6">
              <View className="flex-row justify-between items-center mb-2">
                <Text style={{ fontFamily: "Poppins-Bold" }} className="text-lg text-black">
                  {label}
                </Text>
                <TouchableOpacity onPress={() => setShow(false)}>
                  <Text style={{ fontFamily: "Poppins-Bold" }} className="text-blue-600 text-base">
                    Xong
                  </Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={value}
                mode="date"
                display="spinner"
                onChange={handleChange}
                minimumDate={minimumDate}
                locale="vi-VN"
                style={{ width: "100%", backgroundColor: "white" }}
              />
            </View>
          </View>
        </Modal>
      ) : (
        show && (
          <DateTimePicker value={value} mode="date" display="default" onChange={handleChange} minimumDate={minimumDate} />
        )
      )}
    </View>
  );
}
