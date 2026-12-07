import * as React from "react";
import * as ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import "./index.css";
import Routes from "./components/Routes/Routes";
import Home from "./components/Home/Home";
import Login from "./components/pages/Login/Login";
import Register from "./components/pages/Register/Register";
import CompleteProfile from "./components/pages/Register/CompleteProfile";
import Departments from "./components/pages/Departments/Departments";
import ClubDetails from "./components/pages/Clubs/ClubDetails";
import Events from "./components/pages/Events/Events";
import BloodBank from "./components/pages/BloodBank/BloodBank";
import CrisisHub from "./components/pages/Crisis/CrisisHub";
import MessagesPage from "./components/pages/Messages/MessagesPage";
import DepartmentDashboard from "./components/pages/Departments/DepartmentDashboard";
import PersonalDashboard from "./components/pages/PersonalDashboard/PersonalDashboard";
import StudentDirectory from "./components/pages/PersonalDashboard/StudentDirectory";
import Navbar from "./components/shared/Navbar/Navbar";

const router = createBrowserRouter([
  // Public website routes wrapped with Navbar & Footer
  {
    path: "/",
    element: <Routes />,
    children: [
      {
        index: true,
        element: <Home />,
      },
      {
        path: "clubs/:clubId",
        element: <ClubDetails />,
      },
      {
        path: "events",
        element: <Events />,
      },
      {
        path: "blood",
        element: <BloodBank />,
      },
      {
        path: "blood-bank",
        element: <BloodBank />,
      },
      {
        path: "crisis",
        element: <CrisisHub initialTab="sos" />,
      },
      {
        path: "crisis-hub",
        element: <CrisisHub initialTab="sos" />,
      },
      {
        path: "ledger",
        element: <CrisisHub initialTab="ledger" />,
      },
      {
        path: "messages",
        element: <MessagesPage />,
      },
      {
        path: "login",
        element: <Login />,
      },
      {
        path: "register",
        element: <Register />,
      },
      { path: "complete-profile", element: <CompleteProfile /> },
    ],
  },
  // Dashboard routes share the main navigation.
  {
    path: "/departments",
    element: <><Navbar /><div className="bg-white"><Departments /></div></>,
  },
  {
    path: "/dashboard/admin",
    element: <><Navbar /><div className="bg-white"><Departments /></div></>,
  },
  { path: "/dashboard/department", element: <><Navbar /><div className="min-h-screen bg-white"><DepartmentDashboard /></div></> },
  { path: "/dashboard/student", element: <><Navbar /><PersonalDashboard accountType="Student" /></> },
  { path: "/dashboard/student/faculty", element: <><Navbar /><StudentDirectory type="faculty" /></> },
  { path: "/dashboard/student/forum", element: <><Navbar /><StudentDirectory type="forum" /></> },
  { path: "/dashboard/faculty", element: <><Navbar /><PersonalDashboard accountType="Faculty" /></> },
  { path: "/dashboard/faculty/directory", element: <><Navbar /><StudentDirectory type="faculty" accountType="Faculty" /></> },
  { path: "/dashboard/faculty/forum", element: <><Navbar /><StudentDirectory type="forum" accountType="Faculty" /></> },
]);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>,
);
