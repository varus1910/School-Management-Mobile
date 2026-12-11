import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, RefreshControl, Alert, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useCallback } from "react";
import { leaveRequestService } from "../../services/leaveRequest.service";
import { LeaveRequestResponse, LeaveRequestStatus } from "../../types/leaveRequest";
import { useSelectedChild } from "../../store/parentStore";
import ChildSwitcher from "../../components/parent/ChildSwitcher";
import { getErrorMessage } from "../../utils/error";
import { LEAVE_STATUS_STYLE, formatLeaveDate, formatLeaveRange, leaveDayCount } from "../../utils/leaveRequest";

const FILTERS: { label: string; value?: LeaveRequestStatus }[] = [
  { label: "Tất cả" },
  { label: "Chờ duyệt", value: "Chờ duyệt" },
  { label: "Đã duyệt", value: "Đã duyệt" },
  { label: "Từ chối", value: "Từ chối" },
];

export default function ParentLeaveRequestsScreen() {
  const child = useSelectedChild();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<LeaveRequestResponse[]>([]);
  const [filter, setFilter] = useState<LeaveRequestStatus | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!child) {
      setItems([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      setLoading(true);
      const res = await leaveRequestService.getMyLeaveRequests({
        studentId: child.studentId,
        status: filter,
        pageNumber: 1,
        pageSize: 50,
      });
      setItems(res.items ?? []);
    } catch (err) {
      console.log("Error loading leave requests:", err);
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [child?.studentId, filter]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const confirmCancel = (item: LeaveRequestResponse) => {
    Alert.alert("Hủy đơn", `Bạn muốn hủy đơn nghỉ ${formatLeaveRange(item)}?`, [
      { text: "Không", style: "cancel" },
      {
        text: "Hủy đơn",
        style: "destructive",
        onPress: async () => {
          try {
            await leaveRequestService.cancelLeaveRequest(item.id);
            load();
          } catch (err) {
            Alert.alert("Lỗi", getErrorMessage(err));
            load();
          }
        },
      },
    ]);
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
            Đơn xin nghỉ phép
          </Text>
          <View className="w-10" />
        </View>
      </View>

      <ChildSwitcher />

      {/* Bộ lọc trạng thái */}
      <View className="bg-white px-6 pb-3 border-b border-gray-50">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {FILTERS.map((f) => {
            const active = filter === f.value;
            return (
              <TouchableOpacity
                key={f.label}
                onPress={() => setFilter(f.value)}
                className={`px-4 py-2 rounded-xl border ${active ? "bg-blue-50 border-blue-400" : "bg-gray-50 border-transparent"}`}
              >
                <Text
                  style={{ fontFamily: active ? "Poppins-Bold" : "Poppins-Medium" }}
                  className={`text-xs ${active ? "text-blue-600" : "text-gray-500"}`}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 20, paddingBottom: 110 }}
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
        {loading && !refreshing ? (
          <View className="items-center justify-center py-20">
            <ActivityIndicator size="large" color="#136ADA" />
          </View>
        ) : items.length === 0 ? (
          <View className="items-center justify-center py-20">
            <View className="w-20 h-20 bg-gray-50 rounded-full items-center justify-center mb-4">
              <Ionicons name="mail-outline" size={32} color="#CBD5E1" />
            </View>
            <Text style={{ fontFamily: "Poppins-Bold" }} className="text-[#1E293B] text-lg">
              Chưa có đơn nào
            </Text>
            <Text style={{ fontFamily: "Poppins-Medium" }} className="text-gray-400 text-center mt-2 px-10">
              Bấm nút bên dưới để gửi đơn xin nghỉ phép cho con.
            </Text>
          </View>
        ) : (
          items.map((item) => <RequestCard key={item.id} item={item} onCancel={() => confirmCancel(item)} />)
        )}
      </ScrollView>

      {/* Nút tạo đơn */}
      <View className="absolute left-6 right-6" style={{ bottom: insets.bottom + 16 }}>
        <TouchableOpacity
          disabled={!child}
          onPress={() => router.push("/parent/leave-request-create" as any)}
          className={`py-4 rounded-2xl items-center flex-row justify-center ${child ? "bg-blue-600" : "bg-gray-300"}`}
        >
          <Ionicons name="add-circle-outline" size={20} color="white" />
          <Text style={{ fontFamily: "Poppins-Bold" }} className="text-white text-sm ml-2">
            GỬI ĐƠN XIN NGHỈ
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function RequestCard({ item, onCancel }: { item: LeaveRequestResponse; onCancel: () => void }) {
  const style = LEAVE_STATUS_STYLE[item.status] ?? LEAVE_STATUS_STYLE["Chờ duyệt"];
  const days = leaveDayCount(item);

  return (
    <View className="bg-white rounded-[28px] p-5 mb-4 shadow-sm shadow-gray-100 border border-gray-100">
      <View className="flex-row justify-between items-start mb-3">
        <View className="flex-1 mr-3">
          <Text style={{ fontFamily: "Poppins-Bold" }} className="text-[#1E293B] text-base">
            {formatLeaveRange(item)}
          </Text>
          <Text style={{ fontFamily: "Poppins-Medium" }} className="text-gray-400 text-xs mt-0.5">
            {days} ngày • Gửi {formatLeaveDate(item.createdAt)}
          </Text>
        </View>
        <View className={`${style.bg} px-3 py-1.5 rounded-full flex-row items-center`}>
          <Ionicons name={style.icon as any} size={13} color={style.color} />
          <Text style={{ fontFamily: "Poppins-Bold", fontSize: 10 }} className={`${style.text} ml-1`}>
            {item.status.toUpperCase()}
          </Text>
        </View>
      </View>

      <Text style={{ fontFamily: "Poppins-Regular" }} className="text-gray-600 text-sm">
        {item.reason}
      </Text>

      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} className="w-full h-36 rounded-2xl mt-3 bg-gray-100" resizeMode="cover" />
      ) : null}

      {(item.status === "Đã duyệt" || item.status === "Từ chối") && (
        <View className={`${style.bg} rounded-2xl p-3 mt-3`}>
          <Text style={{ fontFamily: "Poppins-SemiBold", fontSize: 11 }} className={style.text}>
            {item.status === "Đã duyệt" ? "Đã được duyệt" : "Bị từ chối"}
            {item.reviewedByName ? ` bởi ${item.reviewedByName}` : ""}
          </Text>
          {item.reviewNote ? (
            <Text style={{ fontFamily: "Poppins-Regular", fontSize: 11 }} className="text-gray-600 mt-1">
              Ghi chú: {item.reviewNote}
            </Text>
          ) : null}
        </View>
      )}

      {item.status === "Chờ duyệt" && (
        <TouchableOpacity onPress={onCancel} className="mt-3 py-3 rounded-2xl items-center bg-gray-50 border border-gray-100">
          <Text style={{ fontFamily: "Poppins-Bold" }} className="text-gray-500 text-xs">
            HỦY ĐƠN
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
