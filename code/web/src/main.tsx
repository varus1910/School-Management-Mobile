import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import { StrictMode, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Overlays } from "./components/kit";
import Layout from "./components/Layout";
import { navigation } from "./components/nav";
import QuickLinks from "./components/QuickLinks";
import "./index.css";
import AdminHome from "./pages/AdminHome";
import Login from "./pages/Login";
import ParentHome from "./pages/ParentHome";
import StudentHome from "./pages/StudentHome";
import TeacherHome from "./pages/TeacherHome";
import { pages } from "./routes";
import { type Role, useAuth } from "./store/auth";

const homes: Record<Role, ComponentType> = {
  admin: AdminHome,
  teacher: TeacherHome,
  student: StudentHome,
  parent: ParentHome,
};

function App() {
  const user = useAuth((s) => s.user);
  const Home = user && homes[user.role];

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      {user && Home && (
        // Chỉ đăng ký route của đúng vai trò, vai trò khác rơi xuống trang mặc định
        <Route path={`/${user.role}`} element={<Layout />}>
          <Route
            index
            element={
              <>
                {user.role !== "admin" && <QuickLinks />}
                <Home />
              </>
            }
          />
          {navigation[user.role]
            .flatMap((g) => g.items)
            .filter((i) => i.path)
            .map((i) => {
              const Page = pages[user.role][i.path];
              // key theo vai trò và trang để chuyển trang không giữ state cũ
              return <Route key={i.path} path={i.path} element={<Page key={`${user.role}/${i.path}`} />} />;
            })}
        </Route>
      )}
      <Route path="*" element={<Navigate to={user ? `/${user.role}` : "/login"} replace />} />
    </Routes>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      <Overlays />
    </BrowserRouter>
  </StrictMode>,
);
