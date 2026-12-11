import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState, useCallback, useMemo } from "react";
import { parentService } from "../../services/parent.service";
import { StudentAssignmentResponse } from "../../types/assignment";
import { useConfigStore } from "../../store/configStore";
import { useSelectedChild } from "../../store/parentStore";
import ChildSwitcher from "../../components/parent/ChildSwitcher";

type AssignmentState = "pending" | "overdue" | "submitted" | "late" | "graded";

const STATE_INFO: Record<
  AssignmentState,
  { label: string; text: string; bg: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  pending: { label: "CHƯA NỘP", text: "text-orange-600", bg: "bg-orange-50", icon: "time-outline" },
  overdue: { label: "QUÁ HẠN", text: "text-red-600", bg: "bg-red-50", icon: "alert-circle-outline" },
  submitted: { label: "ĐÃ NỘP", text: "text-green-600", bg: "bg-green-50", icon: "checkmark-circle-outline" },
  late: { label: "NỘP TRỄ", text: "text-amber-600", bg: "bg-amber-50", icon: "checkmark-circle-outline" },
  graded: { label: "ĐÃ CHẤM", text: "text-blue-600", bg: "bg-blue-50", icon: "ribbon-outline" },
};

// Trạng thái nộp bài từ hệ thống: null = chưa nộp, "Đã nộp", "Nộp trễ", "Đã chấm"
function getState(item: StudentAssignmentResponse): AssignmentState {
  if (item.status === "Đã chấm") return "graded";
  if (item.status === "Nộp trễ") return "late";
  if (item.status) return "submitted";
  return new Date(item.finishTime).getTime() < Date.now() ? "overdue" : "pending";
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function ParentAssignmentsScreen() {
  const { schoolYear } = useConfigStore();
  const child = useSelectedChild();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<StudentAssignmentResponse[]>([]);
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
      const res = await parentService.getChildAssignments(child.studentId, {
        schoolYear,
        pageNumber: 1,
        pageSize: 50,
      });
      setItems(res.items ?? []);
    } catch (err) {
      console.log("Error loading child assignments:", err);
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [child?.studentId, schoolYear]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const counts = useMemo(() => {
    const c = { todo: 0, done: 0, graded: 0 };
    items.forEach((i) => {
      const s = getState(i);
      if (s === "pending" || s === "overdue") c.todo += 1;
      else if (s === "graded") c.graded += 1;
      else c.done += 1;
    });
    return c;
  }, [items]);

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
            Bài tập của con
          </Text>
          <View className="w-10" />
        </View>
      </View>

      <ChildSwitcher />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: 40 }}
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
        {!loading && items.length > 0 && (
          <View className="rounded-[28px] p-5 mb-5 flex-row justify-around" style={{ backgroundColor: "#136ADA" }}>
            <Summary value={counts.todo} label="Cần làm" />
            <View className="w-px bg-white/25" />
            <Summary value={counts.done} label="Đã nộp" />
            <View className="w-px bg-white/25" />
            <Summary value={counts.graded} label="Đã chấm" />
          </View>
        )}

        {loading && !refreshing ? (
          <View className="items-center justify-center py-20">
            <ActivityIndicator size="large" color="#136ADA" />
          </View>
        ) : items.length === 0 ? (
          <View className="items-center justify-center py-20">
            <View className="w-20 h-20 bg-gray-50 rounded-full items-center justify-center mb-4">
              <Ionicons name="document-text-outline" size={32} color="#CBD5E1" />
            </View>
            <Text style={{ fontFamily: "Poppins-Bold" }} className="text-[#1E293B] text-lg">
              Chưa có bài tập nào
            </Text>
            <Text style={{ fontFamily: "Poppins-Medium" }} className="text-gray-400 text-center mt-2 px-10">
              Giáo viên chưa giao bài tập nào cho lớp của con trong năm học này.
            </Text>
          </View>
        ) : (
          items.map((item) => <AssignmentCard key={item.assignmentId} item={item} />)
        )}
      </ScrollView>
    </View>
  );
}

function Summary({ value, label }: { value: number; label: string }) {
  return (
    <View className="items-center flex-1">
      <Text style={{ fontFamily: "Poppins-Bold" }} className="text-white text-3xl">
        {value}
      </Text>
      <Text style={{ fontFamily: "Poppins-Medium" }} className="text-white/80 text-xs">
        {label}
      </Text>
    </View>
  );
}

function AssignmentCard({ item }: { item: StudentAssignmentResponse }) {
  const state = getState(item);
  const info = STATE_INFO[state];
  const hasScore = state === "graded" && item.score !== null && item.score !== undefined;

  return (
    <View className="bg-white rounded-[28px] p-5 mb-4 shadow-sm shadow-gray-100 border border-gray-100">
      <View className="flex-row justify-between items-start mb-3">
        <View className="flex-1 mr-3">
          <View className="flex-row items-center mb-1 flex-wrap">
            <View className="px-2 py-0.5 bg-blue-100 rounded-md mr-2">
              <Text style={{ fontFamily: "Poppins-Bold" }} className="text-[#136ADA] text-[10px]">
                {item.subjectName}
              </Text>
            </View>
            <Text style={{ fontFamily: "Poppins-Medium" }} className="text-gray-400 text-[10px]">
              {item.teacherName}
            </Text>
          </View>
          <Text style={{ fontFamily: "Poppins-Bold" }} className="text-[#1E293B] text-base leading-tight">
            {item.title}
          </Text>
          {item.description ? (
            <Text
              style={{ fontFamily: "Poppins-Regular" }}
              className="text-gray-400 text-[11px] mt-1"
              numberOfLines={2}
            >
              {item.description}
            </Text>
          ) : null}
        </View>
        <View className={`${info.bg} px-3 py-1.5 rounded-full flex-row items-center`}>
          <Ionicons name={info.icon} size={13} color="#6B7280" />
          <Text style={{ fontFamily: "Poppins-Bold", fontSize: 10 }} className={`${info.text} ml-1`}>
            {info.label}
          </Text>
        </View>
      </View>

      <View className="flex-row justify-between items-center pt-3 border-t border-gray-50">
        <View>
          <Text style={{ fontFamily: "Poppins-Medium" }} className="text-gray-400 text-[10px] uppercase tracking-widest">
            Hạn nộp
          </Text>
          <Text
            style={{ fontFamily: "Poppins-SemiBold" }}
            className={`text-sm ${state === "overdue" ? "text-red-600" : "text-[#1E293B]"}`}
          >
            {formatDate(item.finishTime)}
          </Text>
        </View>
        {hasScore ? (
          <View className="items-end">
            <Text style={{ fontFamily: "Poppins-Medium" }} className="text-gray-400 text-[10px] uppercase tracking-widest">
              Điểm
            </Text>
            <Text style={{ fontFamily: "Poppins-Bold" }} className="text-[#136ADA] text-xl">
              {item.score}
            </Text>
          </View>
        ) : item.timeSubmit ? (
          <View className="items-end">
            <Text style={{ fontFamily: "Poppins-Medium" }} className="text-gray-400 text-[10px] uppercase tracking-widest">
              Đã nộp lúc
            </Text>
            <Text style={{ fontFamily: "Poppins-SemiBold" }} className="text-[#1E293B] text-sm">
              {formatDate(item.timeSubmit)}
            </Text>
          </View>
        ) : null}
      </View>

      {state === "overdue" && (
        <View className="bg-red-50 rounded-2xl p-3 mt-3">
          <Text style={{ fontFamily: "Poppins-Medium", fontSize: 11 }} className="text-red-600">
            Bài tập đã quá hạn mà con chưa nộp. Bạn có thể nhắc con hoặc nhắn tin cho giáo viên.
          </Text>
        </View>
      )}
    </View>
  );
}
