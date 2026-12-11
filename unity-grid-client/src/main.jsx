/* eslint-disable react-refresh/only-export-components */
import * as React from "react";
import { Suspense, lazy } from "react";
import * as ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import "./index.css";
import Routes from "./components/Routes/Routes";
import Home from "./components/Home/Home";
import Login from "./components/pages/Login/Login";
import Register from "./components/pages/Register/Register";
import Navbar from "./components/shared/Navbar/Navbar";
import PageLoader from "./components/shared/PageLoader";

const CompleteProfile = lazy(() => import("./components/pages/Register/CompleteProfile"));
const Departments = lazy(() => import("./components/pages/Departments/Departments"));
const ClubDetails = lazy(() => import("./components/pages/Clubs/ClubDetails"));
const Events = lazy(() => import("./components/pages/Events/Events"));
const BloodBank = lazy(() => import("./components/pages/BloodBank/BloodBank"));
const CrisisHub = lazy(() => import("./components/pages/Crisis/CrisisHub"));
const MessagesPage = lazy(() => import("./components/pages/Messages/MessagesPage"));
const DepartmentDashboard = lazy(() => import("./components/pages/Departments/DepartmentDashboard"));
const PersonalDashboard = lazy(() => import("./components/pages/PersonalDashboard/PersonalDashboard"));
const StudentDirectory = lazy(() => import("./components/pages/PersonalDashboard/StudentDirectory"));

const withLoader = (element) => <Suspense fallback={<PageLoader />}>{element}</Suspense>;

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
        element: withLoader(<ClubDetails />),
      },
      {
        path: "events",
        element: withLoader(<Events />),
      },
      {
        path: "blood",
        element: withLoader(<BloodBank />),
      },
      {
        path: "blood-bank",
        element: withLoader(<BloodBank />),
      },
      {
        path: "crisis",
        element: withLoader(<CrisisHub initialTab="sos" />),
      },
      {
        path: "crisis-hub",
        element: withLoader(<CrisisHub initialTab="sos" />),
      },
      {
        path: "ledger",
        element: withLoader(<CrisisHub initialTab="ledger" />),
      },
      {
        path: "messages",
        element: withLoader(<MessagesPage />),
      },
      {
        path: "login",
        element: <Login />,
      },
      {
        path: "register",
        element: <Register />,
      },
      {
        path: "complete-profile",
        element: withLoader(<CompleteProfile />),
      },
    ],
  },
  // Dashboard routes share the main navigation.
  {
    path: "/departments",
    element: <><Navbar /><div className="bg-white">{withLoader(<Departments />)}</div></>,
  },
  {
    path: "/dashboard/admin",
    element: <><Navbar /><div className="bg-white">{withLoader(<Departments />)}</div></>,
  },
  {
    path: "/dashboard/department",
    element: <><Navbar /><div className="min-h-screen bg-white">{withLoader(<DepartmentDashboard />)}</div></>,
  },
  {
    path: "/dashboard/student",
    element: <><Navbar />{withLoader(<PersonalDashboard accountType="Student" />)}</>,
  },
  {
    path: "/dashboard/student/faculty",
    element: <><Navbar />{withLoader(<StudentDirectory type="faculty" />)}</>,
  },
  {
    path: "/dashboard/student/forum",
    element: <><Navbar />{withLoader(<StudentDirectory type="forum" />)}</>,
  },
  {
    path: "/dashboard/faculty",
    element: <><Navbar />{withLoader(<PersonalDashboard accountType="Faculty" />)}</>,
  },
  {
    path: "/dashboard/faculty/directory",
    element: <><Navbar />{withLoader(<StudentDirectory type="faculty" accountType="Faculty" />)}</>,
  },
  {
    path: "/dashboard/faculty/forum",
    element: <><Navbar />{withLoader(<StudentDirectory type="forum" accountType="Faculty" />)}</>,
  },
]);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>,
);
