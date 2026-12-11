import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Image,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useCallback } from "react";
import { leaveRequestService } from "../../services/leaveRequest.service";
import { LeaveRequestResponse, LeaveRequestStatus } from "../../types/leaveRequest";
import { getErrorMessage } from "../../utils/error";
import { LEAVE_STATUS_STYLE, formatLeaveDate, formatLeaveRange, leaveDayCount } from "../../utils/leaveRequest";

const TABS: LeaveRequestStatus[] = ["Chờ duyệt", "Đã duyệt", "Từ chối"];

export default function TeacherLeaveRequestsScreen() {
  const [tab, setTab] = useState<LeaveRequestStatus>("Chờ duyệt");
  const [items, setItems] = useState<LeaveRequestResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Đơn đang xem chi tiết / xử lý
  const [selected, setSelected] = useState<LeaveRequestResponse | null>(null);
  const [note, setNote] = useState("");
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await leaveRequestService.getHomeroomLeaveRequests({
        status: tab,
        pageNumber: 1,
        pageSize: 50,
      });
      setItems(res.items ?? []);
    } catch (err) {
      console.log("Error loading homeroom leave requests:", err);
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [tab]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const open = (item: LeaveRequestResponse) => {
    setNote("");
    setSelected(item);
  };

  const review = async (approve: boolean) => {
    if (!selected) return;
    try {
      setWorking(true);
      await leaveRequestService.reviewLeaveRequest(selected.id, { approve, note: note.trim() || undefined });
      setSelected(null);
      load();
      Alert.alert("Thành công", approve ? "Đã duyệt đơn xin nghỉ." : "Đã từ chối đơn xin nghỉ.");
    } catch (err) {
      Alert.alert("Lỗi", getErrorMessage(err));
      // Đơn có thể đã được xử lý ở nơi khác, tải lại danh sách cho đúng
      setSelected(null);
      load();
    } finally {
      setWorking(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-row items-center px-6 py-4 border-b border-gray-100">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Ionicons name="arrow-back" size={24} color="black" />
        </TouchableOpacity>
        <Text className="text-black text-lg" style={{ fontFamily: "Poppins-Bold" }}>
          Đơn xin nghỉ phép
        </Text>
      </View>

      {/* Tab trạng thái */}
      <View className="flex-row px-6 py-3 gap-3 border-b border-gray-50">
        {TABS.map((t) => {
          const active = tab === t;
          return (
            <TouchableOpacity
              key={t}
              onPress={() => setTab(t)}
              className={`flex-1 py-2 rounded-xl items-center border ${active ? "bg-blue-50 border-blue-400" : "bg-gray-50 border-transparent"}`}
            >
              <Text
                className={`text-xs ${active ? "text-blue-600" : "text-gray-500"}`}
                style={{ fontFamily: active ? "Poppins-Bold" : "Poppins-Medium" }}
              >
                {t}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        className="flex-1 bg-[#F8FAFC]"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 20, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            colors={["#136ADA"]}
          />
        }
      >
        <View className="bg-blue-50 rounded-2xl p-4 mb-4 flex-row">
          <Ionicons name="information-circle-outline" size={18} color="#136ADA" />
          <Text style={{ fontFamily: "Poppins-Regular" }} className="text-[#136ADA] text-xs flex-1 ml-2">
            Chỉ hiện đơn của lớp bạn chủ nhiệm. Duyệt đơn không tự đổi điểm danh, khi điểm danh bạn vẫn chọn "Vắng mặt"
            cho các ngày đã duyệt.
          </Text>
        </View>

        {loading && !refreshing ? (
          <View className="items-center justify-center py-20">
            <ActivityIndicator size="large" color="#136ADA" />
          </View>
        ) : items.length === 0 ? (
          <View className="items-center justify-center py-20">
            <Ionicons name="mail-open-outline" size={48} color="#E5E7EB" />
            <Text className="text-gray-400 mt-2" style={{ fontFamily: "Poppins-Regular" }}>
              Không có đơn {tab.toLowerCase()}
            </Text>
          </View>
        ) : (
          items.map((item) => {
            const style = LEAVE_STATUS_STYLE[item.status] ?? LEAVE_STATUS_STYLE["Chờ duyệt"];
            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.85}
                onPress={() => open(item)}
                className="bg-white rounded-[24px] p-5 mb-4 border border-gray-100 shadow-sm shadow-gray-100"
              >
                <View className="flex-row justify-between items-start">
                  <View className="flex-1 mr-3">
                    <Text style={{ fontFamily: "Poppins-Bold" }} className="text-[#1E293B] text-base">
                      {item.studentName}
                    </Text>
                    <Text style={{ fontFamily: "Poppins-Medium" }} className="text-gray-400 text-xs">
                      Lớp {item.className} • PH: {item.parentName}
                    </Text>
                  </View>
                  <View className={`${style.bg} px-3 py-1.5 rounded-full`}>
                    <Text style={{ fontFamily: "Poppins-Bold", fontSize: 10 }} className={style.text}>
                      {item.status.toUpperCase()}
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center mt-3">
                  <Ionicons name="calendar-outline" size={14} color="#6B7280" />
                  <Text style={{ fontFamily: "Poppins-SemiBold" }} className="text-gray-700 text-xs ml-1.5">
                    {formatLeaveRange(item)} ({leaveDayCount(item)} ngày)
                  </Text>
                  {item.imageUrl ? (
                    <View className="flex-row items-center ml-3">
                      <Ionicons name="image-outline" size={14} color="#6B7280" />
                      <Text style={{ fontFamily: "Poppins-Medium" }} className="text-gray-500 text-xs ml-1">
                        Có ảnh
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text
                  numberOfLines={2}
                  style={{ fontFamily: "Poppins-Regular" }}
                  className="text-gray-500 text-xs mt-2"
                >
                  {item.reason}
                </Text>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Chi tiết + duyệt / từ chối */}
      <Modal visible={!!selected} animationType="slide" transparent onRequestClose={() => setSelected(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
          <View className="flex-1 justify-end bg-black/40">
            <View className="bg-white rounded-t-[36px] px-6 pt-6 pb-8" style={{ maxHeight: "92%" }}>
              <View className="flex-row justify-between items-center mb-4">
                <Text style={{ fontFamily: "Poppins-Bold" }} className="text-xl text-black">
                  Chi tiết đơn
                </Text>
                <TouchableOpacity onPress={() => setSelected(null)} className="bg-gray-100 p-2 rounded-full">
                  <Ionicons name="close" size={22} color="#9CA3AF" />
                </TouchableOpacity>
              </View>

              {selected && (
                <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                  <Text style={{ fontFamily: "Poppins-Bold" }} className="text-[#1E293B] text-lg">
                    {selected.studentName}
                  </Text>
                  <Text style={{ fontFamily: "Poppins-Medium" }} className="text-gray-400 text-xs mb-4">
                    Lớp {selected.className} • Phụ huynh: {selected.parentName} • Gửi {formatLeaveDate(selected.createdAt)}
                  </Text>

                  <Info label="Thời gian nghỉ" value={`${formatLeaveRange(selected)} (${leaveDayCount(selected)} ngày)`} />
                  <Info label="Lý do" value={selected.reason} />

                  {selected.imageUrl ? (
                    <Image
                      source={{ uri: selected.imageUrl }}
                      className="w-full h-60 rounded-2xl bg-gray-100 mt-1"
                      resizeMode="contain"
                    />
                  ) : null}

                  {selected.status === "Chờ duyệt" ? (
                    <View className="mt-5">
                      <Text
                        style={{ fontFamily: "Poppins-SemiBold" }}
                        className="text-gray-500 text-xs mb-2 uppercase tracking-widest"
                      >
                        Ghi chú cho phụ huynh (không bắt buộc)
                      </Text>
                      <TextInput
                        value={note}
                        onChangeText={setNote}
                        placeholder="Ví dụ: Em nhớ xin bài các buổi nghỉ"
                        placeholderTextColor="#9CA3AF"
                        multiline
                        maxLength={300}
                        textAlignVertical="top"
                        className="bg-gray-50 border border-gray-100 rounded-2xl p-4 text-black text-sm"
                        style={{ fontFamily: "Poppins-Regular", minHeight: 80 }}
                      />
                      <View className="flex-row gap-3 mt-4">
                        <TouchableOpacity
                          disabled={working}
                          onPress={() => review(false)}
                          className="flex-1 py-4 rounded-2xl items-center bg-red-50 border border-red-100"
                        >
                          <Text style={{ fontFamily: "Poppins-Bold" }} className="text-red-600 text-sm">
                            TỪ CHỐI
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          disabled={working}
                          onPress={() => review(true)}
                          className="flex-1 py-4 rounded-2xl items-center bg-blue-600"
                        >
                          {working ? (
                            <ActivityIndicator color="white" />
                          ) : (
                            <Text style={{ fontFamily: "Poppins-Bold" }} className="text-white text-sm">
                              DUYỆT
                            </Text>
                          )}
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <View className="mt-4">
                      <Info
                        label="Kết quả"
                        value={`${selected.status}${selected.reviewedByName ? ` bởi ${selected.reviewedByName}` : ""}${selected.reviewedAt ? ` • ${formatLeaveDate(selected.reviewedAt)}` : ""}`}
                      />
                      {selected.reviewNote ? <Info label="Ghi chú" value={selected.reviewNote} /> : null}
                    </View>
                  )}
                </ScrollView>
              )}
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <View className="mb-3">
      <Text style={{ fontFamily: "Poppins-Medium" }} className="text-gray-400 text-[10px] uppercase tracking-widest">
        {label}
      </Text>
      <Text style={{ fontFamily: "Poppins-Medium" }} className="text-[#1E293B] text-sm mt-0.5">
        {value}
      </Text>
    </View>
  );
}
